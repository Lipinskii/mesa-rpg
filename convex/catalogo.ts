import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { antecedentes } from "./dados/antecedentes";
import { categorias } from "./dados/categorias";
import { classes, subclasses } from "./dados/classes";
import { criaturas } from "./dados/criaturas";
import { habilidades } from "./dados/habilidades";
import { itens } from "./dados/itens";
import { FONTE_DO_LIVRO, livroDoJogador } from "./dados/livroDoJogador";
import { magias } from "./dados/magias";
import { racas } from "./dados/racas";
import { talentos } from "./dados/talentos";
import { talentosEscolhidos } from "./regras/melhorias";
import type { Catalogo } from "./regras/ficha";
import { chavesCitadas, juntarCatalogo } from "./regras/conteudo";
import { chavesDaFicha, ehMestreDa, foraDasListas, lerPropria, lerProprias } from "./apoioDoConteudo";
import { exigirParticipacao, exigirPersonagem, exigirUsuario } from "./permissoes";

const FONTE = "SRD 5.1";

type Tabela =
  | "racas"
  | "classes"
  | "subclasses"
  | "habilidades"
  | "categorias"
  | "itens"
  | "magias"
  | "antecedentes"
  | "talentos"
  | "criaturas";

async function carregar(
  ctx: MutationCtx,
  tabela: Tabela,
  linhas: { chave: string }[],
  fonte = FONTE,
) {
  let novos = 0;
  for (const dados of linhas) {
    // O schema confere o formato de cada linha na hora de gravar.
    const linha = { ...dados, fonte, arquivado: false } as never;
    const atual = await ctx.db
      .query(tabela)
      .withIndex("por_chave", (q) => q.eq("campanhaId", undefined).eq("chave", dados.chave))
      .unique();

    if (!atual) {
      await ctx.db.insert(tabela, linha);
      novos++;
    } else if (atual.fonte === fonte && !atual.editado) {
      await ctx.db.replace(atual._id, linha);
    }
  }
  return novos;
}

export const semear = internalMutation({
  args: {},
  handler: async (ctx) => {
    let doLivro = 0;
    for (const [tabela, linhas] of Object.entries(livroDoJogador)) {
      doLivro += await carregar(ctx, tabela as Tabela, linhas, FONTE_DO_LIVRO);
    }
    const novos =
      doLivro +
      (await carregar(ctx, "racas", racas)) +
      (await carregar(ctx, "habilidades", habilidades)) +
      (await carregar(ctx, "classes", classes)) +
      (await carregar(ctx, "subclasses", subclasses)) +
      (await carregar(ctx, "categorias", categorias)) +
      (await carregar(ctx, "itens", itens)) +
      (await carregar(ctx, "magias", magias)) +
      (await carregar(ctx, "antecedentes", antecedentes)) +
      (await carregar(ctx, "talentos", talentos)) +
      (await carregar(ctx, "criaturas", criaturas));
    return { novos };
  },
});

/** Como a linha veio com o app, para desfazer uma mudança feita pela tela. */
export function linhaOriginal(tabela: Exclude<Tabela, "categorias">, chave: string) {
  const gratuitas = { racas, classes, subclasses, habilidades, itens, magias, antecedentes, talentos, criaturas };
  const doLivro = (livroDoJogador as Partial<Record<Tabela, { chave: string }[]>>)[tabela] ?? [];
  const achar = (linhas: { chave: string }[]) => linhas.find((l) => l.chave === chave);
  const gratuita = achar(gratuitas[tabela]);
  const dados = gratuita ?? achar(doLivro);
  return dados && { ...dados, fonte: gratuita ? FONTE : FONTE_DO_LIVRO, arquivado: false };
}

/** As listas: o catálogo universal e, se houver campanha, o conteúdo próprio dela. */
async function lerListas(
  ctx: QueryCtx,
  campanhaId: Id<"campanhas"> | undefined,
  mestre: boolean,
): Promise<Catalogo> {
  const citadas = new Set<string>();
  const ler = async <T extends Tabela>(tabela: T): Promise<Doc<T>[]> => {
    const de = (id: Id<"campanhas"> | undefined) =>
      ctx.db
        .query(tabela as Tabela)
        .withIndex("por_chave", (q) => q.eq("campanhaId", id))
        .take(2000);
    const daCampanha = campanhaId ? await de(campanhaId) : [];
    const linhas = [...(await de(undefined)), ...daCampanha].filter(
      (linha) => !linha.arquivado && (mestre || !linha.soDoMestre),
    );
    if (!mestre && tabela !== "magias") {
      for (const linha of linhas) if (linha.campanhaId) chavesCitadas(linha).forEach((c) => citadas.add(c));
    }
    return linhas as unknown as Doc<T>[];
  };
  const listas = {
    racas: await ler("racas"),
    classes: await ler("classes"),
    subclasses: await ler("subclasses"),
    habilidades: await ler("habilidades"),
    antecedentes: await ler("antecedentes"),
    categorias: await ler("categorias"),
    itens: await ler("itens"),
    magias: await ler("magias"),
    talentos: await ler("talentos"),
  };
  // Uma raça à vista pode dar uma magia que o mestre escondeu: sem ela, faltaria o nome.
  for (const linhas of Object.values(listas)) for (const l of linhas) citadas.delete(l.chave);
  return citadas.size > 0
    ? juntarCatalogo(listas, foraDasListas(await lerProprias(ctx, [...citadas])))
    : listas;
}

/** As listas que esta pessoa vê, mais tudo o que a ficha já usa. */
export async function lerCatalogo(
  ctx: QueryCtx,
  personagem: Doc<"personagens">,
): Promise<Catalogo> {
  const mestre = await ehMestreDa(ctx, personagem.campanhaId, await exigirUsuario(ctx));
  const emUso = await lerProprias(ctx, await chavesDaFicha(ctx, personagem));
  return juntarCatalogo(
    await lerListas(ctx, personagem.campanhaId, mestre),
    mestre ? emUso : foraDasListas(emUso),
  );
}

/**
 * Só as linhas que a ficha usa, para não reler o catálogo inteiro a cada toque.
 * Serve para o PV; os itens são lidos um a um, com lerItem.
 */
export async function catalogoDoPersonagem(ctx: QueryCtx, personagem: Doc<"personagens">) {
  const ler = async <T extends Tabela>(tabela: T, chave: string | undefined) => {
    if (!chave) return undefined;
    const propria = tabela !== "categorias" && tabela !== "criaturas" && (await lerPropria(ctx, tabela, chave));
    if (propria) return propria as unknown as Doc<T>;
    for (const campanhaId of [undefined, personagem.campanhaId]) {
      const linha = await ctx.db
        .query(tabela as Tabela)
        .withIndex("por_chave", (q) => q.eq("campanhaId", campanhaId).eq("chave", chave))
        .first();
      if (linha) return linha as unknown as Doc<T>;
    }
    return undefined;
  };
  const existentes = <T>(linhas: (T | undefined)[]) => linhas.filter((l) => l !== undefined);

  const raca = await ler("racas", personagem.raca);
  const talentos = [];
  for (const chave of talentosEscolhidos(personagem.respostas)) talentos.push(await ler("talentos", chave));
  const catalogo: Catalogo = {
    racas: existentes([raca, await ler("racas", raca?.racaMae)]),
    classes: existentes([await ler("classes", personagem.classe)]),
    subclasses: existentes([await ler("subclasses", personagem.respostas.subclasse?.[0])]),
    antecedentes: existentes([await ler("antecedentes", personagem.antecedente)]),
    habilidades: [],
    categorias: [],
    itens: [],
    magias: [],
    talentos: existentes(talentos),
  };
  return {
    ...catalogo,
    lerItem: (chave: string) => ler("itens", chave),
    lerHabilidade: (chave: string) => ler("habilidades", chave),
    lerMagia: (chave: string) => ler("magias", chave),
  };
}

/** As listas do catálogo. Só muda quando o catálogo muda, e por isso não lê fichas. */
export const paraCriacao = query({
  args: { campanhaId: v.optional(v.id("campanhas")) },
  handler: async (ctx, { campanhaId }) => {
    await exigirUsuario(ctx);
    const mestre = campanhaId
      ? (await exigirParticipacao(ctx, campanhaId)).papel === "mestre"
      : false;
    return await lerListas(ctx, campanhaId, mestre);
  },
});

/** O que a ficha usa e pode não estar nas listas: escondido, tirado delas ou de outra campanha. */
export const daFicha = query({
  args: { personagemId: v.id("personagens") },
  handler: async (ctx, { personagemId }) => {
    const personagem = await exigirPersonagem(ctx, personagemId);
    const emUso = await lerProprias(ctx, await chavesDaFicha(ctx, personagem));
    const mestre = await ehMestreDa(ctx, personagem.campanhaId, await exigirUsuario(ctx));
    return mestre ? emUso : foraDasListas(emUso);
  },
});

/** O mesmo para todas as fichas da campanha. Só o mestre vê. */
export const doGrupo = query({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, { campanhaId }) => {
    const { papel } = await exigirParticipacao(ctx, campanhaId);
    if (papel !== "mestre") throw new ConvexError("Só o mestre vê as fichas do grupo.");
    const chaves = [];
    const fichas = await ctx.db
      .query("personagens")
      .withIndex("por_campanha", (q) => q.eq("campanhaId", campanhaId))
      .take(100);
    for (const p of fichas) chaves.push(...(await chavesDaFicha(ctx, p)));
    return await lerProprias(ctx, chaves);
  },
});

export const listarRacas = query({
  args: { campanhaId: v.optional(v.id("campanhas")) },
  handler: async (ctx, { campanhaId }) => {
    await exigirUsuario(ctx);

    const universais = await ctx.db
      .query("racas")
      .withIndex("por_chave", (q) => q.eq("campanhaId", undefined))
      .collect();

    let daMesa: typeof universais = [];
    if (campanhaId) {
      await exigirParticipacao(ctx, campanhaId);
      daMesa = await ctx.db
        .query("racas")
        .withIndex("por_chave", (q) => q.eq("campanhaId", campanhaId))
        .collect();
    }

    return [...universais, ...daMesa].filter((raca) => !raca.arquivado && !raca.soDoMestre);
  },
});
