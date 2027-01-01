/**
 * Tudo o que se calcula a partir das escolhas do jogador.
 * A tela usa para mostrar, e o servidor usa para conferir antes de concluir.
 */
import type { Doc } from "../_generated/dataModel";
import { idiomas } from "../dados/idiomas";
import { pericias } from "../dados/pericias";
import type { camposDaCriacao } from "../dados/personagem";
import type { Efeito, Escolha } from "../dados/tipos";
import { somarAjustes } from "./ajustes";
import { modificador, problemaNosAtributos } from "./atributos";
import type { Atributos } from "./atributos";
import { pvComExaustao } from "./exaustao";
import { LIMITE_COMUM, aumentar, avisoDoTalento, lerMelhoria } from "./melhorias";
import type { Aumento } from "./melhorias";
import { mediaDoDado, pvMaximo } from "./pv";
import { ATRIBUTOS, juntar, nomeDaOpcao, nomeDe, nomeDoGrupo } from "./textos";
import { aplicarTrocas } from "./trocas";

export type Catalogo = {
  racas: Doc<"racas">[];
  classes: Doc<"classes">[];
  subclasses: Doc<"subclasses">[];
  habilidades: Doc<"habilidades">[];
  antecedentes: Doc<"antecedentes">[];
  categorias: Doc<"categorias">[];
  itens: Doc<"itens">[];
  magias: Doc<"magias">[];
  talentos: Doc<"talentos">[];
};

export type Escolhas = Pick<Doc<"personagens">, keyof typeof camposDaCriacao> &
  Partial<Pick<Doc<"personagens">, "habilidadesRemovidas" | "ajustes" | "exaustao" | "pvFixosAte" | "atributosDeItens">>;

export const ETAPAS = [
  "nome",
  "raca",
  "classe",
  "atributos",
  "pericias",
  "equipamento",
  "magias",
  "revisao",
] as const;
export type Etapa = (typeof ETAPAS)[number];

export type Pendencia = { etapa: Etapa; situacao: "falta" | "rever"; motivo: string };

export type OpcaoPronta = {
  chave: string;
  nome: string;
  resumo: string;
  jaTem?: string;
  /** Só nos talentos: o que falta para cumprir o que ele pede. */
  aviso?: string;
  /** Só nas magias, para separar a lista. */
  circulo?: number;
  /** Saiu das listas: só aparece para quem já tinha escolhido. */
  fora?: boolean;
};
export type EscolhaPronta = {
  chave: string;
  titulo: string;
  tipo: Escolha["tipo"];
  quantas: number;
  /** De qual lista vem o truque. */
  classe?: string;
  /** Em que nível se ganha. Zero no que vem da raça ou do antecedente. */
  nivel: number;
  etapa: Etapa;
  /** A etapa da raça, da classe ou do antecedente que dá a escolha. */
  etapaDeOrigem: Etapa;
  origem: string;
  opcoes: OpcaoPronta[];
  /** As respostas que ainda valem. */
  validas: string[];
  /** Quantas respostas ainda faltam. */
  faltam: number;
  /** Só nas melhorias: o que está errado, e os atributos antes dela. */
  problema?: string;
  antes?: Atributos | null;
  /** Só nas trocas: o que dá para tirar. As "opcoes" são o que pode entrar. */
  saem?: OpcaoPronta[];
  /** Escolhas do mesmo grupo aparecem juntas na criação. */
  grupo?: string;
  /** Só nas magias: a habilidade que conta os usos. */
  recurso?: string;
  /** As opções são habilidades, que já aparecem sozinhas na ficha. */
  daHabilidade?: boolean;
  /** A opção que fez esta escolha aparecer. */
  seOpcao?: string;
  soRituais?: boolean;
  /** Só destas escolas. */
  escolas?: Escolha["escolas"];
  doGrimorio?: boolean;
  semprePronta?: boolean;
  dobro?: boolean;
  soTalento?: boolean;
  /** As que deixaram de valer, guardadas para o caso de o jogador voltar atrás. */
  invalidas: string[];
};

/** O atributo de quem conjura por cada lista de classe. */
export const ATRIBUTO_DA_LISTA: Record<string, keyof Atributos> = {
  artifice: "inteligencia",
  bardo: "carisma",
  bruxo: "carisma",
  clerigo: "sabedoria",
  druida: "sabedoria",
  feiticeiro: "carisma",
  patrulheiro: "sabedoria",
  mago: "inteligencia",
  paladino: "carisma",
};

export type Parte = {
  origem: string;
  etapa: Etapa;
  efeitos: Efeito[];
  escolhas: Escolha[];
  /** Em que nível se ganha. Só no que vem da classe. */
  nivel?: number;
  /** Veio de uma opção que o jogador marcou. */
  escolhida?: boolean;
};

/** Uma magia que a ficha dá, e como ela entra na aba Magias. */
export type MagiaDaFicha = {
  magia: string;
  fonte: string;
  /** "nao" para o que entra no grimório: ainda precisa ser preparada. */
  preparada: "sempre" | "nao";
  /** A habilidade que conta os usos, quando ela não gasta espaço. */
  recurso?: string;
  /** Quantos usos ela gasta. Sem valor, 1. */
  custo?: number;
  /** Cada círculo a mais que dá para pagar neste nível, com o total. */
  custosMaiores?: { circulo: number; custo: number }[];
  atributo?: keyof Atributos;
  /** Não gasta espaço: só dá para conjurar como ritual. */
  soRitual?: boolean;
  semMaterial?: boolean;
};
type Quantidade = { item: string; quantidade: number };

/** A categoria pedida e todas as que ficam dentro dela. */
export function categoriasDentroDe(chave: string, catalogo: Catalogo): string[] {
  const filhas = catalogo.categorias.filter((c) => c.mae === chave);
  return [chave, ...filhas.flatMap((filha) => categoriasDentroDe(filha.chave, catalogo))];
}

export function itensDaCategoria(chave: string, catalogo: Catalogo): Doc<"itens">[] {
  const aceitas = categoriasDentroDe(chave, catalogo);
  return catalogo.itens.filter((item) => aceitas.includes(item.categoria));
}

export function nivelMaximo(catalogo: Catalogo): number {
  return Math.max(1, ...catalogo.classes.map((c) => c.niveis.length));
}

/** O equipamento é guardado por classe, para não se perder em uma troca. */
export const chaveDoGrupo = (classe: string, grupo: string) => `${classe}:${grupo}`;

function etapaDaEscolha(tipo: Escolha["tipo"], origem: Etapa): Etapa {
  if (tipo === "pericia" || tipo === "especializacao") return "pericias";
  if (tipo === "truque" || tipo === "magia" || tipo === "troca") return "magias";
  if (tipo === "melhoria") return "atributos";
  return origem;
}

export function montarFicha(p: Escolhas, catalogo: Catalogo) {
  const removidas = p.habilidadesRemovidas ?? [];
  const { ajustes = [], exaustao = 0 } = p;
  const raca = catalogo.racas.find((r) => r.chave === p.raca);
  const racaMae = raca && catalogo.racas.find((r) => r.chave === raca.racaMae);
  const temSubRacas = !!raca && catalogo.racas.some((r) => r.racaMae === raca.chave);
  const classe = catalogo.classes.find((c) => c.chave === p.classe);
  const antecedente = catalogo.antecedentes.find((a) => a.chave === p.antecedente);

  const niveisDaClasse = classe?.niveis.filter((n) => n.nivel <= p.nivel) ?? [];
  const pedeSubclasse = niveisDaClasse.some((n) => n.escolhas.some((e) => e.tipo === "subclasse"));
  const subclasse = pedeSubclasse
    ? catalogo.subclasses.find(
        (s) => s.classe === classe?.chave && p.respostas.subclasse?.includes(s.chave),
      )
    : undefined;

  // 1. De onde vem cada coisa. A ordem importa: quem vem antes fica com a perícia repetida.
  const partes: Parte[] = [];
  if (racaMae) partes.push({ origem: racaMae.nome, etapa: "raca", ...soEfeitos(racaMae) });
  if (raca) partes.push({ origem: raca.nome, etapa: "raca", ...soEfeitos(raca) });
  if (antecedente) {
    partes.push({ origem: antecedente.nome, etapa: "pericias", ...soEfeitos(antecedente) });
  }
  for (const nivel of niveisDaClasse) {
    partes.push({ origem: classe!.nome, etapa: "classe", nivel: nivel.nivel, ...soEfeitos(nivel) });
  }
  for (const nivel of subclasse?.niveis ?? []) {
    if (nivel.nivel <= p.nivel) {
      partes.push({
        origem: subclasse!.nome,
        etapa: "classe",
        nivel: nivel.nivel,
        ...soEfeitos(nivel),
      });
    }
  }
  marcarRepetidas(partes, catalogo);
  const { respostas, trocas } = aplicarTrocas(p.respostas, partes);
  // Algumas escolhas só existem para quem marcou certa opção, como o Pacto do Tomo.
  const marcadas = new Set(
    partes.flatMap((parte) =>
      parte.escolhas.flatMap((e) => (e.tipo === "opcao" ? (respostas[e.chave] ?? []) : [])),
    ),
  );
  // As respostas das que se esconderam ficam guardadas, para o caso de a opção voltar.
  const escondidas: string[] = [];
  const esconder = (parte: Parte) => {
    // Em um talento, a opção é a dele mesmo; na classe, pode ser de outro nível.
    const daqui = parte.escolhas.flatMap((e) => (e.tipo === "opcao" ? (e.opcoes ?? []) : []));
    const respondidas = parte.escolhas.flatMap((e) => respostas[e.chave] ?? []);
    parte.escolhas = parte.escolhas.filter((e) => {
      const existe =
        !e.seOpcao ||
        (daqui.includes(e.seOpcao) ? respondidas.includes(e.seOpcao) : marcadas.has(e.seOpcao));
      if (!existe) escondidas.push(e.chave);
      return existe;
    });
  };
  partes.forEach(esconder);
  const atende = (escolha: Escolha, opcao: string) => {
    const pedido = escolha.requisitos?.[opcao];
    return (pedido?.nivel ?? 1) <= p.nivel && (!pedido?.opcao || marcadas.has(pedido.opcao));
  };
  // Opções que dão algo, como o terreno do druida e as invocações do bruxo.
  const abrirOpcoes = (parte: Parte) => {
    const novas: Parte[] = [];
    for (const escolha of parte.escolhas) {
      if (escolha.tipo !== "opcao") continue;
      const marcadasAqui = [...new Set(respostas[escolha.chave] ?? [])]
        .filter((opcao) => escolha.opcoes?.includes(opcao) && atende(escolha, opcao))
        .slice(0, escolha.quantas);
      const efeitos = marcadasAqui.flatMap((opcao): Efeito[] => [
        ...(escolha.daHabilidade ? [{ tipo: "habilidade" as const, habilidade: opcao }] : []),
        ...(escolha.efeitosPorOpcao?.[opcao] ?? []),
      ]);
      if (efeitos.length === 0) continue;
      const { origem, etapa, nivel } = parte;
      novas.push({ origem, etapa, nivel, efeitos, escolhas: [], escolhida: true });
    }
    partes.push(...novas);
    return novas;
  };
  [...partes].forEach(abrirOpcoes);

  // Os atributos vão subindo nível a nível, porque cada melhoria respeita o limite de 20.
  const bonusDaRaca = (atributo: string) =>
    partes
      .filter((parte) => parte.etapa === "raca")
      .flatMap((parte) => parte.efeitos)
      .reduce((n, e) => (e.tipo === "atributo" && e.atributo === atributo ? n + e.bonus : n), 0);
  const naturais = {} as Atributos;
  for (const { chave } of ATRIBUTOS) naturais[chave] = (p.atributos?.[chave] ?? 0) + bonusDaRaca(chave);
  const comMelhorias = { ...naturais };
  const subir = (aumento: Aumento) => {
    comMelhorias[aumento.atributo] = aumentar(comMelhorias[aumento.atributo], aumento);
  };
  const melhorias = new Map<string, ReturnType<typeof lerMelhoria> & { antes: Atributos | null; talentos: OpcaoPronta[] }>();
  const talentos: Doc<"talentos">[] = [];
  for (const parte of [...partes].sort((a, b) => (a.nivel ?? 0) - (b.nivel ?? 0))) {
    const dosEfeitos = (efeitosDela: Efeito[]) => {
      for (const e of efeitosDela) {
        if (e.tipo === "atributo") subir({ ...e, maximo: e.maximo ?? LIMITE_COMUM });
      }
    };
    // Os da raça já entraram nos naturais.
    if (parte.etapa !== "raca") dosEfeitos(parte.efeitos);
    for (const escolha of parte.escolhas) {
      if (escolha.tipo !== "melhoria") continue;
      const antes = p.atributos ? { ...comMelhorias } : null;
      const lida = lerMelhoria(
        p.respostas[escolha.chave],
        antes,
        talentos.map((t) => t.chave),
        catalogo,
        escolha.soTalento,
      );
      melhorias.set(escolha.chave, {
        ...lida,
        antes,
        talentos: catalogo.talentos.filter((t) => !t.arquivado || t === lida.talento).map(({ chave, nome, resumo, repete }) => ({
          chave,
          nome,
          resumo,
          jaTem: !repete && talentos.some((t) => t.chave === chave) ? "um nível anterior" : undefined,
        })),
      });
      if (lida.talento) {
        const { talento } = lida;
        const vez = talentos.filter((t) => t.chave === talento.chave).length;
        talentos.push(talento);
        const doTalento: Parte = {
          origem: talento.nome,
          etapa: "atributos",
          nivel: parte.nivel,
          efeitos: talento.efeitos,
          // Pego de novo, as respostas da outra vez não podem se misturar.
          escolhas: talento.escolhas.map((e) => (vez ? { ...e, chave: `${e.chave}#${vez + 1}` } : e)),
        };
        partes.push(doTalento);
        for (const e of doTalento.escolhas) {
          if (e.tipo === "opcao") for (const r of respostas[e.chave] ?? []) marcadas.add(r);
        }
        esconder(doTalento);
        dosEfeitos(doTalento.efeitos);
        for (const nova of abrirOpcoes(doTalento)) dosEfeitos(nova.efeitos);
      } else {
        for (const atributo of lida.validas as (keyof Atributos)[]) {
          subir({ atributo, bonus: 1, maximo: LIMITE_COMUM });
        }
      }
    }
  }
  // Mais usos do que ainda não se tem: a habilidade entra só com eles.
  const usosExtras: Record<string, number> = {};
  const soComExtras = new Set<string>();
  for (const parte of partes) {
    for (const e of parte.efeitos) {
      if (e.tipo !== "maisUsos") continue;
      usosExtras[e.habilidade] = (usosExtras[e.habilidade] ?? 0) + e.quantos;
      const tem = partes.some((x) =>
        x.efeitos.some((y) => y.tipo === "habilidade" && y.habilidade === e.habilidade),
      );
      if (tem) continue;
      soComExtras.add(e.habilidade);
      parte.efeitos = [...parte.efeitos, { tipo: "habilidade", habilidade: e.habilidade }];
    }
  }
  // Algumas magias só chegam em níveis mais altos, como as do terreno e as do tiefling.
  for (const parte of partes) {
    parte.efeitos = parte.efeitos.filter((e) => e.tipo !== "magia" || (e.nivel ?? 1) <= p.nivel);
  }
  const efeitos = partes.flatMap((parte) => parte.efeitos);
  // Quem não conjura pela classe pode conjurar pela subclasse, como o Cavaleiro Arcano.
  const conjurador = classe?.conjuracao ? classe : subclasse?.conjuracao ? subclasse : undefined;
  const niveisQueConjuram = [
    ...(conjurador === subclasse ? (subclasse?.niveis ?? []) : niveisDaClasse),
  ].filter((n) => n.nivel <= p.nivel);
  const espacos = niveisQueConjuram.reverse().find((n) => n.espacos)?.espacos ?? [];
  const listaExtra = efeitos.flatMap((e) => (e.tipo === "magiaNaLista" ? [e.magia] : []));

  // 2. O que a pessoa já tem sem escolher.
  const jaTem = new Map<string, string>();
  for (const parte of partes) {
    for (const efeito of parte.efeitos) {
      // A perícia que veio de uma opção não desfaz a que já tinha sido escolhida.
      if (parte.escolhida && efeito.tipo === "proficiencia") continue;
      const chave =
        efeito.tipo === "proficiencia"
          ? efeito.em
          : efeito.tipo === "idioma"
            ? efeito.idioma
            : efeito.tipo === "magia" && !efeito.recurso && !efeito.noGrimorio
              ? efeito.magia
              : null;
      if (chave && !jaTem.has(chave)) jaTem.set(chave, parte.origem);
    }
  }

  // 3. As escolhas, com as opções prontas para a tela. A especialização depende das perícias.
  const escolhas: EscolhaPronta[] = [];
  const comOrigem = partes.flatMap((parte) =>
    parte.escolhas.map((escolha) => ({ escolha, parte })),
  );
  // Nível a nível, contando a subclasse: quem escolheu antes fica com a opção.
  // As trocas ficam por último, porque dependem de tudo o que já se tem.
  comOrigem.sort(
    (a, b) =>
      Number(a.escolha.tipo === "troca") - Number(b.escolha.tipo === "troca") ||
      Number(a.escolha.tipo === "especializacao") - Number(b.escolha.tipo === "especializacao") ||
      Number(!!a.escolha.dobro) - Number(!!b.escolha.dobro) ||
      (a.parte.nivel ?? 0) - (b.parte.nivel ?? 0),
  );
  const especializadas = new Map<string, string>();
  const doGrupo = new Map<string, Set<string>>();
  for (const { escolha, parte } of comOrigem) {
    const comum = {
      chave: escolha.chave,
      titulo: escolha.titulo,
      tipo: escolha.tipo,
      quantas: escolha.quantas,
      nivel: parte.nivel ?? 0,
      classe: escolha.classe,
      etapa: etapaDaEscolha(escolha.tipo, parte.etapa),
      etapaDeOrigem: parte.etapa,
      origem: parte.origem,
      grupo: escolha.grupo,
      recurso: escolha.recurso,
      daHabilidade: escolha.daHabilidade,
      seOpcao: escolha.seOpcao,
      soRituais: escolha.soRituais,
      escolas: escolha.escolas,
      doGrimorio: escolha.doGrimorio,
      semprePronta: escolha.semprePronta,
      dobro: escolha.dobro,
      soTalento: escolha.soTalento,
    };
    const melhoria = melhorias.get(escolha.chave);
    if (escolha.tipo === "melhoria" && melhoria) {
      const { validas, faltam, problema, antes } = melhoria;
      escolhas.push({ ...comum, opcoes: melhoria.talentos, validas, faltam, problema, antes, invalidas: [] });
      continue;
    }
    const contexto = { classe: classe?.chave, maiorCirculo: espacos.length, listaExtra };
    if (escolha.tipo === "troca") {
      escolhas.push(
        montarTroca(
          comum,
          escolha,
          trocas.get(escolha.chave),
          comOrigem,
          (de) => opcoesDe(de, contexto, jaTem, catalogo).filter((o) => !o.fora && atende(de, o.chave)),
          (chave) => jaTem.has(chave) || !!doGrupo.get(escolha.grupo ?? "")?.has(chave),
        ),
      );
      continue;
    }
    const cumulativa =
      !["especializacao", "subclasse", "opcao"].includes(escolha.tipo) &&
      !escolha.doGrimorio &&
      !escolha.dobro;
    const doMesmoGrupo = escolha.tipo === "opcao" && escolha.grupo;
    const opcoes = opcoesDe(escolha, contexto, jaTem, catalogo)
      .filter((opcao) => !opcao.fora || (respostas[escolha.chave] ?? []).includes(opcao.chave))
      .filter((opcao) => atende(escolha, opcao.chave))
      .map((opcao) => {
      const origem = doMesmoGrupo && doGrupo.get(doMesmoGrupo)?.has(opcao.chave)
        ? "outro nível"
        : cumulativa
        ? jaTem.get(opcao.chave)
        : escolha.tipo === "especializacao" || escolha.dobro
          ? especializadas.get(opcao.chave)
          : undefined;
      return origem ? { ...opcao, jaTem: origem } : opcao;
    });
    // Uma classe nova pode ainda não ter subclasses.
    if (escolha.tipo === "subclasse" && opcoes.length === 0) continue;
    const livres = new Set(opcoes.filter((o) => !o.jaTem).map((o) => o.chave));
    // Uma lista nova pode ter menos magias do que a classe pede: não dá para travar a ficha nisso.
    const possiveis = ["truque", "magia"].includes(escolha.tipo)
      ? Math.min(escolha.quantas, livres.size)
      : escolha.quantas;
    const resposta = [...new Set(respostas[escolha.chave] ?? [])];
    const validas = resposta.filter((r) => livres.has(r));
    escolhas.push({
      ...comum,
      opcoes,
      validas,
      faltam: Math.max(0, possiveis - validas.length),
      invalidas: resposta.filter((r) => !livres.has(r)),
    });
    if (cumulativa) for (const valida of validas) jaTem.set(valida, parte.origem);
    // Dobrar também vale para a perícia que já se tinha.
    for (const valida of escolha.dobro ? validas : []) {
      especializadas.set(valida, parte.origem);
      if (!jaTem.has(valida)) jaTem.set(valida, parte.origem);
    }
    if (doMesmoGrupo) {
      doGrupo.set(doMesmoGrupo, new Set([...(doGrupo.get(doMesmoGrupo) ?? []), ...validas]));
    }
    if (escolha.tipo === "especializacao") {
      for (const valida of validas) especializadas.set(valida, parte.origem);
    }
  }

  // O que foi marcado em outra etapa também não é oferecido de novo, venha antes ou depois.
  // Um grupo só não repete dentro dele; perícias, idiomas e magias não repetem na ficha toda.
  const ambito = (e: EscolhaPronta) =>
    ["especializacao", "subclasse", "melhoria", "troca"].includes(e.tipo) || e.dobro
      ? null
      : e.doGrimorio
      ? "grimorio"
      : e.tipo === "opcao"
        ? (e.grupo ?? null)
        : "ficha";
  for (const escolha of escolhas) {
    const meu = ambito(escolha);
    if (!meu) continue;
    const deOpcoes = partes.flatMap((x) =>
      x.escolhida && meu === "ficha"
        ? x.efeitos.flatMap((e) => (e.tipo === "proficiencia" ? [[e.em, x.origem] as const] : []))
        : [],
    );
    const paraOGrimorio = partes.flatMap((x) =>
      x.efeitos.flatMap((e) =>
        e.tipo === "magia" && e.noGrimorio ? [[e.magia, x.origem] as const] : [],
      ),
    );
    const deOutras = new Map([
      ...(meu === "ficha" ? paraOGrimorio : []),
      ...deOpcoes,
      ...escolhas
        .filter(
          (outra) =>
            outra !== escolha && (ambito(outra) === meu || (meu === "ficha" && !!outra.dobro)),
        )
        .flatMap((outra) => outra.validas.map((v) => [v, outra.origem] as const)),
    ]);
    escolha.opcoes = escolha.opcoes.map((o) =>
      !o.jaTem && deOutras.has(o.chave) && !escolha.validas.includes(o.chave)
        ? { ...o, jaTem: deOutras.get(o.chave) }
        : o,
    );
  }

  for (const { escolhida, efeitos: dela, origem } of partes) {
    for (const e of escolhida ? dela : []) {
      if (e.tipo === "proficiencia" && !jaTem.has(e.em)) jaTem.set(e.em, origem);
    }
  }

  // 4. Números.
  const aumentoDosNiveis = (chave: keyof Atributos) => comMelhorias[chave] - naturais[chave];
  const problemaAtributos =
    p.metodoAtributos && p.atributos
      ? problemaNosAtributos(p.metodoAtributos, p.atributos)
      : "Escolha como definir os atributos.";
  const finais = {} as Atributos;
  for (const { chave } of ATRIBUTOS) {
    const natural = comMelhorias[chave];
    const ajuste = somarAjustes(ajustes, `atributo:${chave}`, "valor");
    const proprio = ajuste ? Math.min(30, Math.max(1, natural + ajuste)) : natural;
    finais[chave] = Math.max(proprio, p.atributosDeItens?.[chave] ?? 0);
  }
  const atributos = p.atributos ? finais : null;
  const mod = (chave: keyof Atributos) => (atributos ? modificador(atributos[chave]) : 0);
  const proficiencia = 2 + Math.floor((p.nivel - 1) / 4);

  const rolagens = Array.from({ length: p.nivel - 1 }, (_, i) => p.pvPorNivel[i] ?? 0);
  // Os níveis ganhos antes de o mestre trocar o método continuam com o que já tinham.
  const pelaMedia = (i: number) => p.metodoPv === "media" && i + 2 > (p.pvFixosAte ?? 0);
  const pvDefinido =
    p.nivel === 1 ||
    (!!p.metodoPv &&
      !!classe &&
      rolagens.every(
        (r, i) => pelaMedia(i) || (Number.isInteger(r) && r >= 1 && r <= classe.dadoDeVida),
      ));
  let pv: number | null = null;
  const pvExtraPorNivel = removidas.includes("pv-por-nivel")
    ? 0
    : efeitos.reduce((n, e) => (e.tipo === "pvPorNivel" ? n + e.bonus : n), 0);
  if (classe && atributos && !problemaAtributos && pvDefinido) {
    const porNivel = rolagens.map((r, i) => (pelaMedia(i) ? mediaDoDado(classe.dadoDeVida) : r));
    pv = pvMaximo(classe.dadoDeVida, mod("constituicao"), porNivel) + pvExtraPorNivel * p.nivel;
    pv = pvComExaustao(Math.max(1, pv + somarAjustes(ajustes, "pv")), exaustao);
  }

  const especialistas = new Set(
    escolhas
      .filter((e) => (e.tipo === "especializacao" || e.dobro) && !removidas.includes(e.chave))
      .flatMap((e) => e.validas),
  );
  const periciasConhecidas = Object.entries(pericias)
    .filter(([chave]) => jaTem.has(chave))
    .map(([chave, { nome, atributo }]) => ({
      chave,
      nome,
      especialista: especialistas.has(chave),
      bonus: mod(atributo) + proficiencia * (especialistas.has(chave) ? 2 : 1),
    }));

  const vale = (habilidade: string | undefined) => !habilidade || !removidas.includes(habilidade);
  /** Quanto entra nos testes de atributo sem a proficiência inteira. */
  const semTreino = (atributo: keyof Atributos) =>
    Math.max(
      0,
      ...efeitos.map((e) =>
        e.tipo === "meiaProficiencia" &&
        vale(e.habilidade) &&
        (e.atributos?.includes(atributo) ?? true)
          ? e.paraCima
            ? Math.ceil(proficiencia / 2)
            : Math.floor(proficiencia / 2)
          : 0,
      ),
    );
  const somaNasResistencias = efeitos.reduce(
    (n, e) =>
      e.tipo === "somaNasResistencias" && vale(e.habilidade)
        ? n + Math.max(1, mod(e.atributo))
        : n,
    0,
  );
  const estilos = new Set(
    efeitos.flatMap((e) => (e.tipo === "estilo" && vale(e.habilidade) ? [e.estilo] : [])),
  );
  /** O dado do soco, para quem não é monge. */
  const desarmado = efeitos
    .flatMap((e) => (e.tipo === "desarmado" && vale(e.habilidade) ? [e.dado] : []))
    .at(-1);
  const percepcaoPassiva = efeitos.reduce(
    (n, e) => (e.tipo === "percepcaoPassiva" && vale(e.habilidade) ? n + e.bonus : n),
    0,
  );
  /** O que soma na iniciativa além da Destreza, com a origem. */
  const naIniciativa = partes.flatMap((parte) =>
    parte.efeitos.flatMap((e) =>
      e.tipo === "iniciativa" && vale(e.habilidade)
        ? [{ valor: (e.bonus ?? 0) + (e.atributo ? mod(e.atributo) : 0), origem: parte.origem }]
        : [],
    ),
  );
  const artesMarciais = efeitos
    .flatMap((e) => (e.tipo === "artesMarciais" && vale(e.habilidade) ? [e.dado] : []))
    .at(-1);
  /** O melhor jeito de calcular a CA sem armadura. */
  const caSemArmadura = (comEscudo: boolean) => {
    let melhor = { valor: 10 + mod("destreza"), base: 10, somar: ["destreza"] as (keyof Atributos)[], origem: "" };
    for (const parte of partes) {
      for (const e of parte.efeitos) {
        if (e.tipo !== "ca" || !vale(e.habilidade) || (e.semEscudo && comEscudo)) continue;
        const valor = e.somar.reduce((soma, a) => soma + mod(a), e.base);
        if (valor > melhor.valor) {
          melhor = { valor, base: e.base, somar: e.somar, origem: parte.origem };
        }
      }
    }
    return melhor;
  };

  // 5. Equipamento e ouro.
  const doDono = (dono: typeof classe | typeof antecedente) =>
    (dono?.equipamento ?? []).map((grupo) => ({ grupo, dono: dono!.chave }));
  const grupos = [...doDono(classe), ...doDono(antecedente)].map(({ grupo, dono }) => {
    const salvo = p.equipamento[chaveDoGrupo(dono, grupo.chave)];
    const opcao = grupo.opcoes.length === 1 ? 0 : (salvo?.opcao ?? -1);
    const escolhida = grupo.opcoes[opcao];
    const escolher = escolhida?.escolher;
    const possiveis = escolher ? itensDaCategoria(escolher.categoria, catalogo) : [];
    const escolhidos = (salvo?.escolhidos ?? [])
      .filter((chave) => possiveis.some((item) => item.chave === chave))
      .slice(0, escolher?.quantidade ?? 0);
    const pede = (opcaoDoGrupo: (typeof grupo.opcoes)[number]) =>
      !!opcaoDoGrupo.pede &&
      ![opcaoDoGrupo.pede, ...opcaoDoGrupo.itens.map((i) => i.item)].some((x) => jaTem.has(x));
    const pronto =
      !!escolhida && !pede(escolhida) && escolhidos.length === (escolher?.quantidade ?? 0);
    return { semProficiencia: grupo.opcoes.map(pede), dono, nome: grupo.nome, chave: grupo.chave, opcoes: grupo.opcoes, opcao, escolher, possiveis, escolhidos, pronto };
  });

  const dadosDeOuro = classe?.ouroInicial;
  const ouroRoladoValido =
    !!dadosDeOuro &&
    p.ouroRolado !== undefined &&
    Number.isInteger(p.ouroRolado) &&
    p.ouroRolado >= dadosDeOuro.dados &&
    p.ouroRolado <= dadosDeOuro.dados * dadosDeOuro.faces;
  const ouroDoAntecedente = antecedente?.ouro ?? p.ouroDoAntecedente ?? null;
  const ouro = p.trocaPorOuro
    ? ouroRoladoValido
      ? p.ouroRolado! * dadosDeOuro.vezes
      : null
    : antecedente
      ? ouroDoAntecedente
      : null;

  const itens: Quantidade[] = [];
  if (!p.trocaPorOuro) {
    for (const grupo of grupos) {
      itens.push(...(grupo.opcoes[grupo.opcao]?.itens ?? []));
      itens.push(...grupo.escolhidos.map((item) => ({ item, quantidade: 1 })));
    }
    itens.push(...(antecedente?.itens ?? []));
  }

  // 6. Classe de armadura com o que se ganha no começo.
  const doCatalogo = itens.map((i) => catalogo.itens.find((x) => x.chave === i.item));
  let escudo = 0;
  let comArmadura: number | null = null;
  let pesada = false;
  for (const item of doCatalogo) {
    if (!item?.ca) continue;
    if ("bonus" in item.ca) escudo = Math.max(escudo, item.ca.bonus);
    else {
      pesada = item.categoria === "armaduras-pesadas";
      comArmadura =
        item.ca.base +
        Math.min(mod("destreza"), maximoDaDestreza(item, estilos)) +
        (estilos.has("defesa") ? 1 : 0);
    }
  }
  let ca = comArmadura ?? caSemArmadura(escudo > 0).valor;
  ca += escudo;

  // 7. Magias.
  const espacosComAjuste = espacos.map((n, i) =>
    Math.max(0, n + somarAjustes(ajustes, `espaco:${i + 1}`)),
  );
  const custosMaiores = ({ magia, custo = 1, maisForte }: Extract<Efeito, { tipo: "magia" }>) => {
    const maximo = maisForte?.ate.filter((a) => a.nivel <= p.nivel).at(-1)?.total ?? 0;
    const circulo = catalogo.magias.find((m) => m.chave === magia)?.circulo ?? 9;
    if (!maisForte || maisForte.porCirculo < 1) return [];
    return Array.from({ length: 9 - circulo }, (_, i) => ({
      circulo: circulo + i + 1,
      custo: custo + (i + 1) * maisForte.porCirculo,
    })).filter((x) => x.custo <= maximo);
  };
  const escolhidas = escolhas.flatMap((e) =>
    e.tipo === "magia" && !e.recurso && !e.doGrimorio ? e.validas : [],
  );
  const magias: MagiaDaFicha[] = [
    ...escolhas.flatMap((e): MagiaDaFicha[] =>
      (e.tipo !== "truque" && e.tipo !== "magia") || e.doGrimorio
        ? []
        : e.validas.map((magia) => ({
            magia,
            fonte: e.origem,
            recurso: e.recurso,
            soRitual: e.soRituais,
            preparada:
              e.tipo === "magia" && classe?.conjuracao?.grimorio && e.grupo === GRUPO_DE_MAGIAS
                ? "nao"
                : "sempre",
          })),
    ),
    ...partes.flatMap((parte) =>
      parte.efeitos.flatMap((e): MagiaDaFicha[] =>
        // A que já estava no grimório não entra de novo.
        e.tipo === "magia" && !(e.noGrimorio && escolhidas.includes(e.magia))
          ? [
              {
                magia: e.magia,
                fonte:
                  parte.etapa === "classe" && !e.recurso && !e.noGrimorio
                    ? (subclasse?.nome ?? parte.origem)
                    : parte.origem,
                preparada: e.noGrimorio ? "nao" : "sempre",
                recurso: e.recurso,
                custo: e.custo,
                custosMaiores: custosMaiores(e),
                atributo: e.atributo,
                soRitual: e.soRitual,
                semMaterial: e.semMaterial,
              },
            ]
          : [],
      ),
    ),
  ];
  /** As do grimório que também saem sem gastar espaço, como as da Assinatura mágica. */
  const semGastar = escolhas.flatMap((e) =>
    e.doGrimorio && e.recurso
      ? e.validas.map((magia) => ({ magia, recurso: e.recurso!, semprePronta: !!e.semprePronta }))
      : [],
  );
  const sempre = [
    ...partes.flatMap((parte) =>
      parte.etapa === "classe"
        ? parte.efeitos.flatMap((e) =>
            e.tipo === "magia" && !e.recurso && !e.noGrimorio && !e.soRitual ? [e.magia] : [],
          )
        : [],
    ),
    ...semGastar.filter((s) => s.semprePronta).map((s) => s.magia),
  ];
  // O paladino e o patrulheiro só conjuram a partir do 2º nível.
  const conjuracao = conjurador?.conjuracao && espacos.length > 0
    ? montarConjuracao(
        conjurador.conjuracao.lista ?? conjurador.chave,
        conjurador.conjuracao,
        espacosComAjuste,
        sempre,
      )
    : null;

  function montarConjuracao(
    chaveDaClasse: string,
    dados: NonNullable<Doc<"classes">["conjuracao"]>,
    espacosDoNivel: number[],
    sempreProntas: string[],
  ) {
    const lista = catalogo.magias.filter(
      (m) =>
        m.circulo >= 1 &&
        m.circulo <= espacosDoNivel.length &&
        (m.classes.includes(chaveDaClasse) || listaExtra.includes(m.chave)) &&
        !sempreProntas.includes(m.chave),
    );
    const conhecidas = escolhas.filter(
      (e) => e.tipo === "magia" && !e.recurso && e.grupo === GRUPO_DE_MAGIAS,
    );
    const noGrimorio = [
      ...new Set([
        ...conhecidas.flatMap((e) => e.validas),
        ...efeitos.flatMap((e) => (e.tipo === "magia" && e.noGrimorio ? [e.magia] : [])),
      ]),
    ];
    const nivelQueConta = dados.metade ? Math.floor(p.nivel / 2) : p.nivel;
    return {
      /** De qual classe é a lista. A do Cavaleiro Arcano é a de mago. */
      daLista: chaveDaClasse,
      /** O nome da classe ou da subclasse que dá a conjuração. */
      fonte: conjurador!.nome,
      atributo: dados.atributo,
      prepara: dados.prepara,
      metade: !!dados.metade,
      grimorio: !!dados.grimorio,
      pacto: !!dados.pacto,
      ritual: !!dados.ritual,
      foco: dados.foco,
      listaExtra,
      /** Quantas magias a classe conhece neste nível, para quem não prepara. */
      totalConhecidas: conhecidas.reduce((n, e) => n + e.quantas, 0),
      /** O que está no grimório, na criação. */
      noGrimorio,
      cd: 8 + proficiencia + mod(dados.atributo),
      limite: dados.prepara
        ? Math.max(
            0,
            Math.max(1, nivelQueConta + mod(dados.atributo)) + somarAjustes(ajustes, "limite-de-preparadas"),
          )
        : 0,
      espacos: espacosDoNivel,
      lista,
      sempre: sempreProntas,
      preparadas: (p.magiasPreparadas ?? []).filter(
        (c) => lista.some((m) => m.chave === c) && (!dados.grimorio || noGrimorio.includes(c)),
      ),
    };
  }

  // Cada lista de magias tem o seu atributo: o truque de mago do alto elfo usa Inteligência.
  const atributosDeMagia = new Set<keyof Atributos>();
  if (conjuracao) atributosDeMagia.add(conjuracao.atributo);
  /** O das classes cadastradas pela tela sai delas mesmas. */
  const atributoDaLista = (lista: string): keyof Atributos =>
    ATRIBUTO_DA_LISTA[lista] ??
    catalogo.classes.find((c) => c.chave === lista)?.conjuracao?.atributo ??
    "inteligencia";
  for (const { tipo, classe: lista, validas, etapaDeOrigem } of escolhas) {
    if ((tipo === "truque" || tipo === "magia") && lista && validas.length > 0 && etapaDeOrigem !== "classe") {
      atributosDeMagia.add(atributoDaLista(lista));
    }
  }
  for (const { atributo } of magias) if (atributo) atributosDeMagia.add(atributo);
  const cds = [...atributosDeMagia].map((atributo) => ({
    atributo,
    cd: 8 + proficiencia + mod(atributo) + somarAjustes(ajustes, `cd:${atributo}`, "cd"),
    ataque: proficiencia + mod(atributo) + somarAjustes(ajustes, `cd:${atributo}`, "acerto"),
  }));

  // 8. O que falta e o que rever.
  const pendencias: Pendencia[] = [];
  const falta = (etapa: Etapa, motivo: string) =>
    pendencias.push({ etapa, situacao: "falta", motivo });
  const rever = (etapa: Etapa, motivo: string) =>
    pendencias.push({ etapa, situacao: "rever", motivo });

  if (!p.nome.trim()) falta("nome", "Dê um nome ao personagem.");
  if (classe && p.nivel > classe.niveis.length) {
    rever("nome", `Por enquanto, ${classe.nome} vai até o nível ${classe.niveis.length}.`);
  }
  if (!raca) (p.raca ? rever : falta)("raca", "Escolha uma raça.");
  else if (temSubRacas) falta("raca", "Escolha a sub-raça.");
  if (!classe) (p.classe ? rever : falta)("classe", "Escolha uma classe.");
  else if (p.nivel > 1 && !p.metodoPv) falta("classe", "Escolha como calcular os pontos de vida.");
  else if (!pvDefinido) {
    const alto = rolagens.findIndex((r) => r > classe.dadoDeVida);
    if (alto >= 0) rever("classe", `No nível ${alto + 2}, o d${classe.dadoDeVida} vai só até ${classe.dadoDeVida}.`);
    else falta("classe", "Digite o dado de vida de cada nível.");
  }
  if (problemaAtributos) {
    const incompleto = p.metodoAtributos === "rolagem" && Object.values(p.atributos ?? {}).includes(0);
    falta("atributos", incompleto ? "Digite os seis resultados, de 3 a 18." : problemaAtributos);
  }
  if (!antecedente) (p.antecedente ? rever : falta)("pericias", "Escolha um antecedente.");
  else if (antecedente.ouro === undefined && !p.nomeDoAntecedente?.trim()) {
    falta("pericias", "Dê um nome ao antecedente.");
  }

  // As magias conhecidas aparecem em uma lista só, então o aviso também é um só.
  const conhecidas = escolhas.filter((e) => e.grupo === GRUPO_DE_MAGIAS && e.tipo === "magia" && e.classe);
  const faltamConhecidas = conhecidas.reduce((n, e) => n + e.faltam, 0);
  if (faltamConhecidas > 0) {
    falta(
      "magias",
      `${classe?.conjuracao?.grimorio ? "Grimório" : `Magias de ${conjurador?.nome.toLowerCase()}`}: ${faltamConhecidas === 1 ? "falta 1" : `faltam ${faltamConhecidas}`}.`,
    );
  }

  for (const escolha of escolhas) {
    if (conhecidas.includes(escolha)) continue;
    const diferenca = escolha.faltam;
    if (escolha.tipo === "troca") {
      if (escolha.problema) rever(escolha.etapa, escolha.problema);
      continue;
    }
    if (escolha.problema) {
      rever(escolha.etapa, `${escolha.nivel ? `Nível ${escolha.nivel}` : escolha.titulo}: ${escolha.problema}`);
      continue;
    }
    if (diferenca === 0) continue;
    if (escolha.tipo === "melhoria") {
      falta(
        escolha.etapa,
        escolha.soTalento
          ? `${escolha.titulo}: escolha o talento.`
          : `Nível ${escolha.nivel}: escolha o atributo ou o talento.`,
      );
      continue;
    }
    if (diferenca < 0) {
      rever(escolha.etapa, `${escolha.titulo}: desmarque ${-diferenca}.`);
    } else if (escolha.invalidas.length > 0 && escolha.tipo !== "subclasse") {
      const nomes = escolha.invalidas.map((c) => nomeDaResposta(c, escolha, catalogo));
      const origem = escolha.opcoes.find((o) => escolha.invalidas.includes(o.chave))?.jaTem;
      const motivo =
        nomes.length === 1 && origem
          ? `${nomes[0]} agora já vem de ${origem}. Escolha outra.`
          : `${juntar(nomes)} ${nomes.length > 1 ? "não valem" : "não vale"} mais. Escolha de novo.`;
      rever(escolha.etapa, `${escolha.titulo}: ${motivo}`);
    } else {
      falta(escolha.etapa, `${escolha.titulo}: ${diferenca === 1 ? "falta 1" : `faltam ${diferenca}`}.`);
    }
  }

  if (!classe) falta("equipamento", "Escolha a classe primeiro.");
  else if (p.trocaPorOuro) {
    if (!ouroRoladoValido) {
      const { dados, faces } = dadosDeOuro!;
      const texto = `Digite a soma de ${dados}d${faces}, de ${dados} a ${dados * faces}.`;
      (p.ouroRolado ? rever : falta)("equipamento", texto);
    }
  } else {
    const semEscolher = grupos.find((g) => !g.pronto);
    if (semEscolher) {
      const dono = semEscolher.dono === classe.chave ? classe : antecedente!;
      const qual = semEscolher.nome ?? nomeDoGrupo(semEscolher.chave);
      falta("equipamento", `Escolha o equipamento de ${dono.nome}: ${qual.toLowerCase()}.`);
    }
    if (!antecedente) falta("equipamento", "Escolha o antecedente para saber o ouro.");
    else if (ouro === null) falta("equipamento", "Digite o ouro do antecedente.");
    else if (!Number.isInteger(ouro) || ouro < 0 || ouro > 100000) {
      rever("equipamento", "O ouro precisa ser um número inteiro, de 0 a 100.000.");
    }
  }

  if (!classe) falta("magias", "Escolha a classe primeiro.");
  if (conjuracao && atributos && conjuracao.preparadas.length > conjuracao.limite) {
    rever(
      "magias",
      `Você preparou ${conjuracao.preparadas.length} magias, e o limite é ${conjuracao.limite}.`,
    );
  }

  pendencias.sort((a, b) => ETAPAS.indexOf(a.etapa) - ETAPAS.indexOf(b.etapa));

  const deslocamento = efeitos.reduce((d, e) => (e.tipo === "deslocamento" ? e.metros : d), 0);
  const maisRapido = efeitos.reduce((n, e) => {
    if (e.tipo !== "deslocamentoExtra" || !vale(e.habilidade)) return n;
    const atrapalha = e.semArmadura
      ? comArmadura !== null || escudo > 0
      : pesada && !e.comPesada;
    return atrapalha ? n : n + e.metros;
  }, 0);

  // O que cada talento pede, sem contar o que ele mesmo dá.
  const foraDasRegras = (talento: Doc<"talentos">) => {
    const semEle = partes.filter((parte) => parte.origem !== talento.nome);
    return avisoDoTalento(talento, atributos, {
      proficiencias: [
        ...semEle.flatMap((x) => x.efeitos.flatMap((e) => (e.tipo === "proficiencia" ? [e.em] : []))),
      ],
      conjura: !!conjuracao || magias.some((m) => m.fonte !== talento.nome),
      nomeDe: (chave) => nomeDe(chave, catalogo),
    });
  };
  for (const e of escolhas) {
    if (e.tipo !== "melhoria") continue;
    e.opcoes = e.opcoes.map((o) => ({
      ...o,
      aviso: foraDasRegras(catalogo.talentos.find((t) => t.chave === o.chave)!) || undefined,
    }));
  }

  return {
    nivel: p.nivel,
    removidas,
    ajustes,
    exaustao,
    raca,
    racaMae,
    classe,
    subclasse,
    antecedente,
    partes,
    escolhas,
    escondidas,
    atributos,
    atributoDaLista,
    bonusDaRaca,
    aumentoDosNiveis,
    /** Talentos que o personagem pegou sem cumprir o que pedem. */
    talentosForaDasRegras: talentos.flatMap((t) => {
      const motivo = foraDasRegras(t);
      return motivo ? [{ origem: t.nome, motivo }] : [];
    }),
    /** Magias da classe, da raça e das escolhas, prontas para ir para a aba Magias. */
    magias,
    semGastar,
    usosExtras,
    soComExtras,
    percepcaoPassiva,
    naIniciativa,
    desarmado,
    semTreino,
    somaNasResistencias,
    estilos,
    artesMarciais,
    caSemArmadura,
    resistencias: [
      ...(classe?.resistencias ?? []),
      ...efeitos.flatMap((e) =>
        e.tipo === "resistencia" && !removidas.includes(e.habilidade) ? [e.atributo] : [],
      ),
    ] as string[],
    mod,
    proficiencia,
    pv,
    pvExtraPorNivel,
    /** De onde vem o PV a mais, como "Anão da colina". */
    origemDoPvExtra: juntar(
      partes.filter((x) => x.efeitos.some((e) => e.tipo === "pvPorNivel")).map((x) => x.origem),
    ),
    ca,
    iniciativa:
      mod("destreza") +
      semTreino("destreza") +
      naIniciativa.reduce((n, i) => n + i.valor, 0),
    deslocamento: deslocamento || null,
    /** Com o que se ganha no começo, para a revisão. */
    deslocamentoInicial: deslocamento ? deslocamento + maisRapido : null,
    pericias: periciasConhecidas,
    especialistas,
    proficiencias: [...jaTem.keys()].filter(
      (chave) =>
        !(chave in pericias) &&
        !idiomas.includes(chave) &&
        !catalogo.magias.some((m) => m.chave === chave),
    ),
    cds,
    idiomas: [...jaTem.keys()].filter((chave) => idiomas.includes(chave)),
    grupos,
    itens,
    ouro,
    conjuracao,
    pendencias,
  };
}

export type FichaMontada = ReturnType<typeof montarFicha>;

/** Quanto de Destreza a armadura deixa somar. */
export const maximoDaDestreza = (
  { ca, categoria }: Pick<Doc<"itens">, "ca" | "categoria">,
  estilos: Set<string>,
) => {
  const maximo = (ca && "base" in ca ? ca.maximoDestreza : undefined) ?? Infinity;
  const treinou = categoria === "armaduras-medias" && estilos.has("armadura-media");
  return treinou ? Math.max(3, maximo) : maximo;
};

/**
 * Quem ganharia a mesma perícia ou ferramenta do antecedente e de outro lugar
 * escolhe outra do mesmo tipo.
 */
function marcarRepetidas(partes: Parte[], catalogo: Catalogo) {
  const antecedente = partes.find((parte) => parte.etapa === "pericias");
  if (!antecedente) return;
  const dadas = (parte: Parte) =>
    parte.efeitos.flatMap((e) => (e.tipo === "proficiencia" ? [e.em] : []));
  const deOutros = new Set(partes.flatMap((parte) => (parte === antecedente ? [] : dadas(parte))));
  const ferramentas = itensDaCategoria("ferramentas", catalogo).map((i) => i.chave);
  const novas = dadas(antecedente).flatMap((em): Escolha[] => {
    const ehPericia = em in pericias;
    if (!deOutros.has(em) || (!ehPericia && !ferramentas.includes(em))) return [];
    return [
      {
        chave: `repetida-${em}`,
        titulo: `Outra ${ehPericia ? "perícia" : "ferramenta"}, porque ${nomeDe(em, catalogo)} veio duas vezes`,
        tipo: ehPericia ? "pericia" : "ferramenta",
        quantas: 1,
        ...(ehPericia ? { opcoes: Object.keys(pericias) } : { categorias: ["ferramentas"] }),
      },
    ];
  });
  antecedente.escolhas = [...antecedente.escolhas, ...novas];
}

function soEfeitos({ efeitos, escolhas }: { efeitos: Efeito[]; escolhas: Escolha[] }) {
  return { efeitos, escolhas };
}

export function nomeDaResposta(
  chave: string,
  escolha: Pick<EscolhaPronta, "opcoes" | "tipo">,
  catalogo: Catalogo,
): string {
  return (
    escolha.opcoes.find((o) => o.chave === chave)?.nome ??
    catalogo.magias.find((m) => m.chave === chave)?.nome ??
    nomeDe(chave, catalogo)
  );
}

/** As magias que a classe conhece ou guarda no grimório. */
export const GRUPO_DE_MAGIAS = "magias";

type ComParte = { escolha: Escolha; parte: Parte };

/** Uma troca: "validas" é [o que sai, o que entra], e tudo pode ficar em branco. */
function montarTroca(
  comum: Omit<EscolhaPronta, "opcoes" | "validas" | "faltam" | "invalidas">,
  { grupo }: Escolha,
  troca: { tinha: string[]; resposta: string[]; onde?: string } | undefined,
  todas: ComParte[],
  opcoesDaEscolha: (escolha: Escolha) => OpcaoPronta[],
  tem: (chave: string) => boolean,
): EscolhaPronta {
  const { tinha = [], resposta = [], onde } = troca ?? {};
  const [sai, entra] = resposta;
  const doGrupo = todas.filter((t) => t.escolha.grupo === grupo && t.escolha.tipo !== "troca");
  const porChave = new Map<string, OpcaoPronta>();
  for (const { escolha } of doGrupo) {
    // Os segredos mágicos do bardo trazem magias de outras listas, mas a troca é só pela dele.
    // E, para quem tem escolas certas, a que entra segue a mesma regra da que sai.
    const daClasse =
      (escolha.tipo !== "magia" || !!escolha.classe) &&
      (!doGrupo.some((t) => t.escolha.escolas) || !onde || escolha.chave === onde);
    for (const o of opcoesDaEscolha(escolha)) if (daClasse) porChave.set(o.chave, o);
  }
  const nomes = new Map(
    doGrupo.flatMap(({ escolha }) => opcoesDaEscolha(escolha).map((o) => [o.chave, o] as const)),
  );
  const saem = tinha.map((c) => nomes.get(c) ?? { chave: c, nome: nomeDaOpcao(c), resumo: "" });
  // Não oferece o que já se tem, nem o que acabou de ser escolhido neste nível.
  const opcoes = [...porChave.values()].filter(
    (o) => !tinha.includes(o.chave) && (o.chave === entra || !tem(o.chave)),
  );
  let problema = "";
  if (sai && !tinha.includes(sai)) problema = "Você não tem mais o que ia trocar.";
  else if (sai && !entra) problema = `Escolha o que entra no lugar de ${nomes.get(sai)?.nome ?? "outra"}.`;
  else if (entra && nomes.size > 0 && !opcoes.some((o) => o.chave === entra)) {
    problema = "O que você escolheu para entrar não está na lista.";
  }
  return { ...comum, saem, opcoes, validas: resposta, faltam: 0, problema, invalidas: [] };
}

type Contexto = {
  classe: string | undefined;
  maiorCirculo: number;
  /** Magias que a subclasse soma à lista da classe. */
  listaExtra: string[];
};

function opcoesDe(
  escolha: Escolha,
  { classe, maiorCirculo, listaExtra }: Contexto,
  jaTem: Map<string, string>,
  catalogo: Catalogo,
): OpcaoPronta[] {
  const deIdioma = idiomas.map((idioma) => ({ chave: idioma, nome: idioma, resumo: "" }));
  const deChaves = (chaves: string[]) =>
    chaves.map((chave) => ({ chave, nome: nomeDe(chave, catalogo), resumo: "" }));
  const daCategoria = (categorias: string[] = []) =>
    categorias.flatMap((c) => itensDaCategoria(c, catalogo).map((i) => i.chave));

  switch (escolha.tipo) {
    case "idioma":
      return deIdioma;
    case "idioma-ou-ferramenta":
      return [...deIdioma, ...deChaves(itensDaCategoria("ferramentas", catalogo).map((i) => i.chave))];
    case "pericia":
    case "ferramenta":
      return deChaves([...new Set([...(escolha.opcoes ?? []), ...daCategoria(escolha.categorias)])]);
    case "pericia-ou-ferramenta":
      return deChaves([...Object.keys(pericias), ...daCategoria(["ferramentas"])]);
    case "especializacao": {
      const chaves = [...jaTem.keys()].filter((c) =>
        escolha.opcoes ? escolha.opcoes.includes(c) : c in pericias || c === "ferramentas-de-ladrao",
      );
      return deChaves(chaves).sort((a, b) => a.nome.localeCompare(b.nome));
    }
    case "opcao":
      return (escolha.opcoes ?? []).map((chave) => {
        if (escolha.daHabilidade) {
          const dados = catalogo.habilidades.find((h) => h.chave === chave);
          return { chave, nome: dados?.nome ?? chave, resumo: dados?.resumo ?? "" };
        }
        const magias = (escolha.efeitosPorOpcao?.[chave] ?? []).flatMap((e) =>
          e.tipo === "magia" && !e.nivel ? [nomeDaResposta(e.magia, { opcoes: [], tipo: "truque" }, catalogo)] : [],
        );
        const escrito = escolha.nomes?.[chave];
        if (escrito) return { chave, ...escrito };
        return {
          chave,
          nome: nomeDaOpcao(chave),
          resumo: magias.length ? `Dá ${juntar(magias)}, e outras em níveis mais altos.` : "",
        };
      });
    case "subclasse":
      return catalogo.subclasses
        .filter((s) => s.classe === classe)
        .map(({ chave, nome, resumo, arquivado }) => ({ chave, nome, resumo, ...(arquivado && { fora: true }) }));
    case "melhoria":
    case "troca":
      return [];
    case "truque":
      return catalogo.magias
        .filter(
          (m) =>
            m.circulo === 0 &&
            (!escolha.classe || m.classes.includes(escolha.classe)) &&
            (!escolha.comAtaque || (!!m.ataque && !m.ataque.resiste)),
        )
        .map(({ chave, nome, resumo, arquivado }) => ({ chave, nome, resumo, ...(arquivado && { fora: true }) }));
    case "magia": {
      const { classe: lista, circulo, soRituais, escolas } = escolha;
      return catalogo.magias
        .filter((m) => {
          if (soRituais && !m.ritual) return false;
          if (escolas && !escolas.includes(m.escola)) return false;
          if (lista && !m.classes.includes(lista) && !listaExtra.includes(m.chave)) return false;
          if (circulo) return m.circulo === circulo;
          // Os segredos mágicos do bardo também valem para truques.
          return m.circulo <= maiorCirculo && m.circulo >= (lista ? 1 : 0);
        })
        .sort((a, b) => a.circulo - b.circulo || a.nome.localeCompare(b.nome))
        .map(({ chave, nome, resumo, circulo: c, arquivado }) => ({ chave, nome, resumo, circulo: c, ...(arquivado && { fora: true }) }));
    }
  }
}

/** Os itens com os pacotes já abertos, somando os repetidos. */
export function abrirPacotes(itens: Quantidade[], catalogo: Catalogo): Quantidade[] {
  const total = new Map<string, number>();
  for (const { item, quantidade } of itens) {
    const conteudo = catalogo.itens.find((i) => i.chave === item)?.conteudo;
    for (const parte of conteudo ?? [{ item, quantidade: 1 }]) {
      total.set(parte.item, (total.get(parte.item) ?? 0) + parte.quantidade * quantidade);
    }
  }
  return [...total].map(([item, quantidade]) => ({ item, quantidade }));
}
