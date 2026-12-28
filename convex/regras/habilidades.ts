/** Tudo o que o personagem sabe fazer, para a aba Habilidades e para a revisão. */
import type { Doc } from "../_generated/dataModel";
import { somarAjustes } from "./ajustes";
import type { Catalogo, FichaMontada } from "./ficha";
import { nomeDaResposta } from "./ficha";
import { ATRIBUTOS, descreverEfeito, juntar } from "./textos";

export type HabilidadeDaFicha = {
  /** Identifica a habilidade na ficha, mesmo que o nome mude. */
  chave: string;
  nome: string;
  texto: string;
  /** O que vale no nível atual, como "2d6 de dano extra". */
  agora?: string;
  /** Uma linha curta com o que foi escolhido, como "Furtividade e Percepção". */
  escolhido?: string;
  origem: string;
  acao: "acao" | "bonus" | "reacao" | "passiva" | "especial";
  usos?: { recurso: string; total: number; voltaNo: "curto" | "longo" };
  /** Preenchido nas que o jogador adicionou depois. */
  adicionada?: { propria: boolean; foraDasRegras?: string };
};

type HabilidadeGuardada = Pick<
  Doc<"habilidadesDoPersonagem">,
  "_id" | "habilidade" | "fonte" | "foraDasRegras" | "propria"
>;

/** O que a habilidade vale neste nível, como "2d6 de dano extra". */
export const valorNoNivel = (dados: Pick<Doc<"habilidades">, "porNivel"> | undefined, nivel: number) =>
  dados?.porNivel?.filter((l) => l.nivel <= nivel).at(-1)?.valor;

/** Já teve limite de usos, mas não tem mais neste nível. */
export const semLimiteNoNivel = (dados: Pick<Doc<"habilidades">, "usos"> | undefined, nivel: number) =>
  (dados?.usos?.filter((u) => u.nivel <= nivel).at(-1)?.quantos ?? 0) < 0;

/** Quantos usos a habilidade tem neste nível: a última linha alcançada da tabela. */
export function usosNoNivel(
  dados:
    | Pick<Doc<"habilidades">, "chave" | "usos" | "voltaNo" | "usosSomam" | "voltaNoCurtoDesde">
    | undefined,
  {
    nivel,
    ajustes,
    mod,
    usosExtras,
    soComExtras,
  }: Pick<FichaMontada, "nivel" | "ajustes" | "mod" | "usosExtras" | "soComExtras">,
): HabilidadeDaFicha["usos"] {
  if (!dados) return undefined;
  const linha = soComExtras.has(dados.chave)
    ? { quantos: 0 }
    : dados.usos?.filter((u) => u.nivel <= nivel).at(-1);
  if (!linha || linha.quantos < 0) return undefined;
  const recurso = `habilidade:${dados.chave}`;
  const daTabela = dados.usosSomam
    ? Math.max(1, linha.quantos + mod(dados.usosSomam))
    : linha.quantos;
  const total = daTabela + (usosExtras[dados.chave] ?? 0);
  return {
    recurso,
    total: Math.max(0, total + somarAjustes(ajustes, recurso)),
    voltaNo: nivel >= (dados.voltaNoCurtoDesde ?? Infinity) ? "curto" : (dados.voltaNo ?? "longo"),
  };
}

function agoraDe(dados: Doc<"habilidades"> | undefined, ficha: FichaMontada) {
  const { nivel, proficiencia, mod } = ficha;
  const partes = [
    // O dado do talento é o menor: a tabela é a de quem tem a habilidade pela classe.
    !ficha.soComExtras.has(dados?.chave ?? "") && valorNoNivel(dados, nivel),
    dados?.cd && `CD ${8 + proficiencia + Math.max(...[dados.cd].flat().map(mod))}`,
    semLimiteNoNivel(dados, nivel) && "sem limite de usos",
  ].filter(Boolean);
  return partes.length > 0 ? partes.join(", ") : undefined;
}

/** O +1 do meio-elfo já está nos atributos: não é uma habilidade. */
const soAtributos = (opcoes: { chave: string }[]) =>
  opcoes.every((o) => ATRIBUTOS.some((a) => a.chave === o.chave));

export function habilidadesDaFicha(ficha: FichaMontada, catalogo: Catalogo): HabilidadeDaFicha[] {
  const lista: HabilidadeDaFicha[] = [];
  // Uma habilidade melhor pode tomar o lugar de outra, como a forma selvagem do Círculo da Lua.
  const substituidas = new Set(
    ficha.partes.flatMap(({ efeitos }) =>
      efeitos.flatMap((e) =>
        e.tipo === "habilidade" && !ficha.removidas.includes(e.habilidade)
          ? (catalogo.habilidades.find((h) => h.chave === e.habilidade)?.substitui ?? [])
          : [],
      ),
    ),
  );
  // As magias que o mago escolheu para Dominar magia ou para as assinaturas.
  const doGrimorio = (chave: string) =>
    juntar(
      ficha.escolhas
        .filter((e) => e.doGrimorio && e.recurso === chave)
        .flatMap((e) => e.validas.map((v) => nomeDaResposta(v, e, catalogo))),
    );
  const foraDe = (origem: string) =>
    ficha.talentosForaDasRegras.find((t) => t.origem === origem)?.motivo;
  for (const { origem, efeitos } of ficha.partes) {
    for (const efeito of efeitos) {
      const { nome, texto } = descreverEfeito(efeito, catalogo);
      if (efeito.tipo === "habilidade") {
        const dados = catalogo.habilidades.find((h) => h.chave === efeito.habilidade);
        // A Escuridão do tiefling só aparece quando já dá para usar.
        const soComExtras = ficha.soComExtras.has(efeito.habilidade);
        if (dados?.usos && dados.usos[0].nivel > ficha.nivel && !soComExtras) continue;
        if (substituidas.has(efeito.habilidade)) continue;
        // Um talento pego duas vezes aparece uma vez só.
        if (lista.some((h) => h.chave === efeito.habilidade && h.origem === origem)) continue;
        lista.push({
          chave: efeito.habilidade,
          nome,
          texto,
          origem,
          acao: dados?.acao ?? "passiva",
          agora: agoraDe(dados, ficha),
          adicionada: foraDe(origem) ? { propria: false, foraDasRegras: foraDe(origem) } : undefined,
          usos: usosNoNivel(dados, ficha),
          escolhido: doGrimorio(efeito.habilidade) || undefined,
        });
      } else if (efeito.tipo === "texto") {
        lista.push({ chave: `texto:${nome}`, nome, texto, origem, acao: "passiva" });
      } else if (efeito.tipo === "pvPorNivel") {
        if (lista.some((h) => h.chave === "pv-por-nivel")) continue;
        lista.push({
          chave: "pv-por-nivel",
          nome: "Mais pontos de vida",
          texto: `Ganha ${ficha.pvExtraPorNivel || efeito.bonus} de vida a mais por nível. Já está somado no máximo.`,
          origem,
          acao: "passiva",
        });
      }
    }
  }
  // O que se ganha escolhendo também é habilidade.
  for (const escolha of ficha.escolhas) {
    if (escolha.validas.length === 0) continue;
    if (escolha.dobro) {
      const nomes = juntar(escolha.validas.map((v) => nomeDaResposta(v, escolha, catalogo)));
      lista.push({
        chave: escolha.chave,
        nome: "Especialização",
        texto: "A proficiência conta em dobro nestas escolhas. O bônus já aparece somado na aba Perícias.",
        escolhido: nomes,
        origem: escolha.origem,
        acao: "passiva",
      });
      continue;
    }
    const escolhido = juntar(escolha.validas.map((v) => nomeDaResposta(v, escolha, catalogo)));
    if (escolha.tipo === "especializacao") {
      lista.push({
        chave: escolha.chave,
        nome: "Especialização",
        texto: "A proficiência conta em dobro nestas escolhas. O bônus já aparece somado na aba Perícias.",
        escolhido,
        origem: escolha.origem,
        acao: "passiva",
      });
    } else if (escolha.tipo === "opcao" && !escolha.daHabilidade && !soAtributos(escolha.opcoes)) {
      const opcao = escolha.opcoes.find((o) => o.chave === escolha.validas[0]);
      lista.push({
        chave: escolha.chave,
        nome: escolha.titulo,
        texto: opcao?.resumo ?? "",
        escolhido,
        origem: escolha.origem,
        acao: "passiva",
      });
    }
  }
  return lista;
}

/** As da ficha, menos as que o jogador tirou, mais as que ele adicionou. */
export function habilidadesNaMesa(
  ficha: FichaMontada,
  catalogo: Catalogo,
  adicionadas: HabilidadeGuardada[],
  removidas: string[] = [],
): HabilidadeDaFicha[] {
  const lista = habilidadesDaFicha(ficha, catalogo).filter((h) => !removidas.includes(h.chave));
  for (const linha of adicionadas) {
    const { propria, habilidade, fonte, foraDasRegras } = linha;
    const dados = catalogo.habilidades.find((h) => h.chave === habilidade);
    if (!propria && !dados) continue;
    const recurso = `propria:${linha._id}`;
    lista.push({
      chave: linha._id,
      nome: propria?.nome ?? dados!.nome,
      texto: propria?.resumo ?? dados!.resumo,
      origem: fonte,
      acao: dados?.acao ?? "especial",
      agora: agoraDe(dados, ficha),
      usos: propria?.usos
        ? {
            recurso,
            total: Math.max(0, propria.usos + somarAjustes(ficha.ajustes, recurso)),
            voltaNo: propria.voltaNo ?? "longo",
          }
        : usosNoNivel(dados, ficha),
      adicionada: { propria: !!propria, foraDasRegras },
    });
  }
  return lista;
}

/**
 * De qual classe ou subclasse vem a habilidade, e em que nível.
 * Várias classes têm Ataque extra: a do personagem vem primeiro.
 */
export function origemNoCatalogo(chave: string, catalogo: Catalogo, ficha?: FichaMontada) {
  const minhas = [ficha?.classe, ficha?.subclasse].filter((c) => c != null);
  for (const classe of [...minhas, ...catalogo.classes, ...catalogo.subclasses]) {
    for (const { nivel, efeitos, escolhas } of classe.niveis) {
      const escolha = escolhas.find((e) => e.daHabilidade && e.opcoes?.includes(chave));
      if (escolha || efeitos.some((e) => e.tipo === "habilidade" && e.habilidade === chave)) {
        return {
          chave: classe.chave,
          nome: classe.nome,
          nivel: Math.max(nivel, escolha?.requisitos?.[chave]?.nivel ?? 1),
          /** Entra por escolha do jogador, como um estilo de luta. */
          escolha: escolha?.titulo,
        };
      }
    }
  }
  return null;
}

/** Vazio quando a habilidade é da classe e do nível do personagem. */
export function motivoDaHabilidade(chave: string, ficha: FichaMontada, catalogo: Catalogo): string {
  const origem = origemNoCatalogo(chave, catalogo, ficha);
  if (!origem) {
    const talento = catalogo.talentos.find((t) =>
      t.efeitos.some(
        (e) => (e.tipo === "habilidade" || e.tipo === "maisUsos") && e.habilidade === chave,
      ),
    );
    return talento ? `Vem do talento ${talento.nome}, que se escolhe ao subir de nível.` : "";
  }
  if (origem.chave !== ficha.classe?.chave && origem.chave !== ficha.subclasse?.chave) {
    return `Fora da sua classe: é de ${origem.nome}, nível ${origem.nivel}.`;
  }
  if (origem.nivel > ficha.nivel) return `É do nível ${origem.nivel}. Você está no ${ficha.nivel}.`;
  if (origem.escolha) return `Vem da escolha "${origem.escolha}", e as suas já estão feitas.`;
  return "";
}
