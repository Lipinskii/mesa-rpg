/** As regras do que se cadastra no catálogo. A tela e o servidor usam as mesmas. */
import type { Conteudo, HabilidadeEscrita, TipoDeConteudo } from "../dados/conteudo";
import type { Efeito, Escolha, Nivel } from "../dados/tipos";
import type { Catalogo } from "./ficha";

// ---------- Chaves

/** O que o mestre cria e o que entra pela tela para todas as campanhas. */
const PROPRIA = /(?:mestre|catalogo)-[\da-z;_]+/g;
export const chavesProprias = (algo: unknown): string[] => [
  ...new Set(JSON.stringify(algo ?? null).match(PROPRIA) ?? []),
];

/**
 * O que é preciso ler junto para mostrar esta linha. As magias que só entram em uma lista
 * ficam de fora: se o mestre escondeu uma delas, a lista não pode entregar o segredo.
 */
export function chavesCitadas(linha: object): string[] {
  const { conjuracao, ...resto } = linha as { conjuracao?: { lista?: string } };
  const sem = JSON.stringify([resto, conjuracao?.lista], (_, x) =>
    x && typeof x === "object" && x.tipo === "magiaNaLista" ? null : x,
  );
  return chavesProprias(JSON.parse(sem));
}

/** Enquanto não salva, o que é novo tem uma chave provisória. */
const PROVISORIA = /^nova-[\da-z]+$/;
/** O próprio cadastro, para uma classe nova citar a lista de magias dela. */
export const ESTA = "nova-esta";
export const ehProvisoria = (chave: string) => PROVISORIA.test(chave);

/** Troca as chaves provisórias em todos os textos e nomes de campo. */
export function trocarChaves<T>(algo: T, trocar: (chave: string) => string): T {
  if (typeof algo === "string") return (ehProvisoria(algo) ? trocar(algo) : algo) as T;
  if (Array.isArray(algo)) return algo.map((x) => trocarChaves(x, trocar)) as T;
  if (algo === null || typeof algo !== "object") return algo;
  return Object.fromEntries(
    Object.entries(algo).map(([c, x]) => [ehProvisoria(c) ? trocar(c) : c, trocarChaves(x, trocar)]),
  ) as T;
}

// ---------- Juntar o catálogo

const TABELAS = [
  "racas", "classes", "subclasses", "habilidades", "antecedentes", "categorias", "itens", "magias", "talentos",
] as const;

export const catalogoVazio = (): Catalogo => ({
  racas: [], classes: [], subclasses: [], habilidades: [], antecedentes: [], categorias: [], itens: [],
  magias: [], talentos: [],
});

/** Soma o que a ficha já usa e não está mais nas listas, e põe as magias nas listas novas. */
export function juntarCatalogo(base: Catalogo, emUso: Partial<Catalogo> = {}): Catalogo {
  const junto = { ...base };
  for (const tabela of TABELAS) {
    const mais = emUso[tabela] ?? [];
    if (mais.length === 0) continue;
    const tem = new Set<string>(base[tabela].map((l) => l._id));
    (junto[tabela] as unknown[]) = [...base[tabela], ...mais.filter((l) => !tem.has(l._id))];
  }
  const listas = new Map<string, string[]>();
  for (const dona of [...junto.classes, ...junto.subclasses]) {
    for (const magia of dona.conjuracao?.magias ?? []) {
      listas.set(magia, [...(listas.get(magia) ?? []), dona.chave]);
    }
  }
  if (listas.size > 0) {
    junto.magias = junto.magias.map((m) => {
      const mais = listas.get(m.chave)?.filter((c) => !m.classes.includes(c)) ?? [];
      return mais.length > 0 ? { ...m, classes: [...m.classes, ...mais] } : m;
    });
  }
  return junto;
}

// ---------- Conferir antes de salvar

export const NOMES_DOS_TIPOS: Record<TipoDeConteudo, { um: string; varios: string; novo: string }> = {
  itens: { um: "item", varios: "Itens", novo: "Criar item" },
  magias: { um: "magia", varios: "Magias", novo: "Criar magia" },
  talentos: { um: "talento", varios: "Talentos", novo: "Criar talento" },
  antecedentes: { um: "antecedente", varios: "Antecedentes", novo: "Criar antecedente" },
  racas: { um: "raça", varios: "Raças", novo: "Criar raça" },
  subclasses: { um: "subclasse", varios: "Subclasses", novo: "Criar subclasse" },
  classes: { um: "classe", varios: "Classes", novo: "Criar classe" },
};

const DADO = /^\d{1,2}d\d{1,3}$/;
/** "1d8", "2d6 + 2" ou "3". */
const DANO = /^\d{1,2}(d\d{1,3})?( ?[+-] ?\d{1,3})?$/;
/** Também "2 raios de 1d10", como a Rajada mística. */
const DANO_DO_TRUQUE = /^(\d \p{L}{2,12} de )?\d{1,2}d\d{1,3}$/u;
const inteiro = (n: number, de: number, ate: number) => Number.isInteger(n) && n >= de && n <= ate;
const entre = (n: number, de: number, ate: number) => Number.isFinite(n) && n >= de && n <= ate;

function problemaNoEfeito(e: Efeito): string {
  switch (e.tipo) {
    case "atributo":
      return inteiro(e.bonus, -10, 10) ? "" : "O aumento de atributo vai de −10 a 10.";
    case "deslocamentoExtra":
      return entre(e.metros, 0.5, 100) ? "" : "O deslocamento a mais vai de 0,5 a 100 metros.";
    case "deslocamento":
      return entre(e.metros, 0, 100) ? "" : "O deslocamento vai de 0 a 100 metros.";
    case "iniciativa":
      return inteiro(e.bonus ?? (e.atributo ? 0 : NaN), -20, 20) ? "" : "Diga quanto soma na iniciativa, de −20 a 20.";
    case "percepcaoPassiva":
      return inteiro(e.bonus, -20, 20) ? "" : "Diga quanto soma na Percepção passiva.";
    case "desarmado":
    case "artesMarciais":
      return DADO.test(e.dado) ? "" : "Escreva o dado do soco como 1d4.";
    case "maisUsos":
      if (!e.habilidade) return "Escolha qual habilidade ganha mais usos.";
      return inteiro(e.quantos, 1, 99) ? "" : "Os usos a mais vão de 1 a 99.";
    case "pvPorNivel":
      return inteiro(e.bonus, -10, 20) ? "" : "A vida a mais por nível vai de −10 a 20.";
    case "ca":
      return inteiro(e.base, 1, 30) ? "" : "A CA sem armadura começa de 1 a 30.";
    case "magia":
      return inteiro(e.nivel ?? 1, 1, 20) ? "" : "O nível da magia vai de 1 a 20.";
    case "texto":
      if (!e.nome.trim()) return "Um dos traços está sem nome.";
      return "";
    default:
      return "";
  }
}

/** As escolhas em que a lista de opções é escrita no cadastro. */
function problemaNaEscolha(e: Escolha): string {
  if (!e.titulo.trim()) return "Uma das escolhas está sem título.";
  if (e.titulo.length > 120) return "O título de uma escolha passou de 120 letras.";
  if (!inteiro(e.quantas, 1, 20)) return `${e.titulo}: a quantidade vai de 1 a 20.`;
  const opcoes = e.opcoes?.length ?? 0;
  if (e.tipo === "opcao" || (e.tipo === "pericia" && !e.categorias)) {
    if (opcoes < e.quantas) return `${e.titulo}: coloque pelo menos ${e.quantas === 1 ? "uma opção" : `${e.quantas} opções`}.`;
  }
  if (e.tipo === "ferramenta" && opcoes === 0 && !e.categorias?.length) return `${e.titulo}: diga de quais itens.`;
  if (e.circulo !== undefined && !inteiro(e.circulo, 1, 9)) return `${e.titulo}: o círculo vai de 1 a 9.`;
  for (const efeitos of Object.values(e.efeitosPorOpcao ?? {})) {
    for (const efeito of efeitos) {
      const problema = problemaNoEfeito(efeito);
      if (problema) return problema;
    }
  }
  return "";
}

function problemaNoQueDa({ efeitos, escolhas }: { efeitos: Efeito[]; escolhas: Escolha[] }): string {
  if (efeitos.length > 200 || escolhas.length > 40) return "São coisas demais em um cadastro só.";
  for (const e of efeitos) {
    const problema = problemaNoEfeito(e);
    if (problema) return problema;
  }
  for (const e of escolhas) {
    const problema = problemaNaEscolha(e);
    if (problema) return problema;
  }
  return "";
}

function problemaNosNiveis(niveis: Nivel[], todos: boolean): string {
  const numeros = niveis.map((n) => n.nivel);
  if (numeros.some((n) => !inteiro(n, 1, 20))) return "Os níveis vão de 1 a 20.";
  if (new Set(numeros).size !== numeros.length) return "Há um nível repetido.";
  if (todos && numeros.some((n, i) => n !== i + 1)) return "Os níveis precisam estar em ordem, a partir do 1.";
  if (todos && niveis.length !== 20) return "A classe precisa dos 20 níveis.";
  for (const n of niveis) {
    const problema = problemaNoQueDa(n);
    if (problema) return `Nível ${n.nivel}. ${problema}`;
    if (n.espacos && (n.espacos.length > 9 || n.espacos.some((e) => !inteiro(e, 0, 20)))) {
      return `Nível ${n.nivel}. Os espaços de magia vão de 0 a 20, em até 9 círculos.`;
    }
  }
  return "";
}

const quantias = (itens: { item: string; quantidade: number }[]) =>
  itens.every((i) => i.item !== "" && inteiro(i.quantidade, 1, 9999));
const SEM_QUANTIA = "Cada item do equipamento precisa de uma quantidade de 1 a 9999.";

function problemaNoEquipamento(grupos: { nome?: string; opcoes: { itens: { item: string; quantidade: number }[]; escolher?: { quantidade: number } }[] }[]): string {
  for (const g of grupos) {
    const nome = g.nome ? `Equipamento, ${g.nome}` : "Equipamento";
    for (const o of g.opcoes) {
      if (!quantias(o.itens)) return SEM_QUANTIA;
      if (o.itens.length === 0 && !o.escolher) return `${nome}: há uma opção vazia. Ponha um item nela ou tire.`;
      if (o.escolher && !inteiro(o.escolher.quantidade, 1, 10)) return `${nome}: dá para escolher de 1 a 10 itens por opção.`;
    }
    if (g.opcoes.length === 0) return `${nome}: o grupo está vazio.`;
  }
  return "";
}

function problemaNoTipo({ tipo, dados: d }: Conteudo): string {
  switch (tipo) {
    case "itens": {
      if (!d.categoria) return "Escolha a categoria.";
      if (!entre(d.preco, 0, 1e9)) return "O preço é um número, em peças de ouro, a partir de 0.";
      if (!entre(d.peso, 0, 1e5)) return "O peso é um número, como 1,5.";
      if (d.dano && !DANO.test(d.dano.dados)) return "Escreva o dano como 1d8.";
      if (d.dano?.versatil !== undefined && !DANO.test(d.dano.versatil)) return "Escreva o dano com as duas mãos, como 1d10.";
      if (d.dano && !d.dano.tipo) return "Escolha o tipo de dano.";
      if (d.categoria.startsWith("armas-") && !d.dano && !d.propriedades?.includes("especial")) return "Diga o dano da arma, como 1d8.";
      if (d.ca && !("bonus" in d.ca ? inteiro(d.ca.bonus, 1, 20) : inteiro(d.ca.base, 1, 40))) {
        return "bonus" in d.ca ? "O que o escudo soma na CA vai de 1 a 20, sem vírgula." : "A CA da armadura vai de 1 a 40, sem vírgula.";
      }
      if ((d.categoria.startsWith("armaduras-") || d.categoria === "escudos") && !d.ca) return "Diga a CA, com um número inteiro.";
      if (d.alcance && !(entre(d.alcance.normal, 0.5, 5000) && entre(d.alcance.longo, d.alcance.normal, 5000))) {
        return "Escreva os dois alcances em metros, como 24 e 96.";
      }
      if (d.forcaMinima !== undefined && !inteiro(d.forcaMinima, 1, 30)) return "A Força mínima vai de 1 a 30.";
      if (d.magico !== undefined && !inteiro(d.magico, 1, 5)) return "O bônus mágico vai de 1 a 5.";
      if (d.cargas && !inteiro(d.cargas.total, 1, 100)) return "As cargas vão de 1 a 100.";
      if (Object.values(d.custos ?? {}).some((c) => !inteiro(c.cargas, 1, 50) || !inteiro(c.sobeAte ?? 1, 1, 9))) return "O custo de cada magia vai de 1 a 50 cargas.";
      if (Object.values(d.atributos ?? {}).some((n) => !inteiro(n, 1, 30))) return "O valor do atributo vai de 1 a 30.";
      if (d.conteudo && !quantias(d.conteudo)) return SEM_QUANTIA;
      const { ca = 0, resistencias = 0 } = d.bonus ?? {};
      return inteiro(ca, -10, 10) && inteiro(resistencias, -10, 10) ? "" : "O bônus do item vai de −10 a 10.";
    }
    case "magias": {
      if (!inteiro(d.circulo, 0, 9)) return "O círculo vai de 0 a 9.";
      if (!d.tempo.trim()) return "Diga o tempo de conjuração, como 1 ação.";
      if (!d.alcance.trim()) return "Diga o alcance, como 18 m.";
      if (!d.duracao.trim()) return "Diga a duração, como Instantânea.";
      if (d.classes.length === 0) return "Marque pelo menos uma classe que aprende a magia.";
      if (d.ataque) {
        if (d.ataque.dano.length === 0 || d.ataque.dano.some((x) => !DANO_DO_TRUQUE.test(x.dados) || !inteiro(x.nivel, 1, 20))) {
          return "Escreva o dano do truque como 1d8.";
        }
        if (!d.ataque.tipo) return "Escolha o tipo de dano.";
      }
      const preco = d.componentes.precoDoMaterial;
      return preco === undefined || entre(preco, 0, 1e9) ? "" : "O preço do material é um número, em peças de ouro.";
    }
    case "talentos": {
      const minimo = d.requisito?.minimo;
      if (minimo !== undefined && !inteiro(minimo, 1, 30)) return "O mínimo do atributo vai de 1 a 30.";
      return problemaNoQueDa(d);
    }
    case "antecedentes":
      if (d.ouro !== undefined && !inteiro(d.ouro, 0, 100000)) return "O ouro é um número inteiro.";
      if (!quantias(d.itens)) return SEM_QUANTIA;
      return problemaNoEquipamento(d.equipamento ?? []) || problemaNoQueDa(d);
    case "racas":
      if (!d.racaMae && !d.efeitos.some((e) => e.tipo === "deslocamento")) return "Diga o deslocamento, em metros.";
      return problemaNoQueDa(d);
    case "subclasses":
      if (!d.classe) return "Escolha de qual classe ela é.";
      if (d.niveis.length === 0) return "Coloque o que ela dá em pelo menos um nível.";
      return problemaNosNiveis(d.niveis, false);
    case "classes": {
      if (![4, 6, 8, 10, 12, 20].includes(d.dadoDeVida)) return "Escolha o dado de vida.";
      if (new Set(d.resistencias).size !== 2 || d.resistencias.length !== 2) {
        return `São sempre duas resistências, e há ${d.resistencias.length === 0 ? "nenhuma" : d.resistencias.length} ${d.resistencias.length > 1 ? "marcadas" : "marcada"}.`;
      }
      const { dados, faces, vezes } = d.ouroInicial;
      if (!inteiro(dados, 1, 20) || !inteiro(faces, 2, 100) || !inteiro(vezes, 1, 1000)) return "Confira o ouro inicial, como 5d4 vezes 10.";
      if (d.conjuracao?.magias?.length === 0) return "A lista de magias desta classe está vazia. Copie a de outra classe ou procure uma a uma.";
      return problemaNoEquipamento(d.equipamento) || problemaNosNiveis(d.niveis, true);
    }
  }
}

export const MAIOR_TEXTO = 4000;

function problemaNaHabilidade(h: HabilidadeEscrita): string {
  const nome = h.nome.trim();
  if (!nome) return "Uma das habilidades está sem nome.";
  if (nome.length > 80) return "O nome de uma habilidade passou de 80 letras.";
  if (!h.resumo.trim()) return `${nome}: escreva o que a habilidade faz.`;
  if ((h.usos ?? []).some((u) => !inteiro(u.nivel, 1, 20) || !(u.quantos === -1 || inteiro(u.quantos, 1, 99)))) {
    return `${nome}: os usos vão de 1 a 99.`;
  }
  if ((h.porNivel ?? []).some((p) => !inteiro(p.nivel, 1, 20) || !p.valor.trim() || p.valor.length > 60)) {
    return `${nome}: confira o que cresce com o nível.`;
  }
  return "";
}

/** Acha um texto maior do que cabe, em qualquer campo. */
function temTextoLongo(algo: unknown): boolean {
  if (typeof algo === "string") return algo.length > MAIOR_TEXTO;
  if (algo === null || typeof algo !== "object") return false;
  return Object.values(algo).some(temTextoLongo);
}

/** Vazio quando está tudo certo. */
export function problemaDoConteudo(
  nome: string, resumo: string, conteudo: Conteudo, habilidades: HabilidadeEscrita[],
): string {
  if (nome.trim() === "" || nome.trim().length > 60) return "Dê um nome de até 60 letras.";
  if (!resumo.trim() && conteudo.tipo === "magias") return "Escreva o que a magia faz.";
  if (!resumo.trim() && conteudo.tipo !== "itens") return "Escreva uma frase de apresentação.";
  const problema = problemaNoTipo(conteudo);
  if (problema) return problema;
  if (habilidades.length > 100) return "São habilidades demais em um cadastro só.";
  for (const h of habilidades) {
    const daHabilidade = problemaNaHabilidade(h);
    if (daHabilidade) return daHabilidade;
  }
  if (temTextoLongo([resumo, conteudo, habilidades])) return "Um dos textos passou de 4.000 letras.";
  // O banco guarda até 1 MB por linha.
  return JSON.stringify(conteudo).length > 400_000 ? "Este cadastro ficou grande demais." : "";
}
