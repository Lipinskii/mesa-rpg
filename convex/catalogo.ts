import { v } from "convex/values";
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
import { exigirParticipacao, exigirUsuario } from "./permissoes";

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

/** O catálogo universal e, se houver campanha, o conteúdo próprio dela. */
export async function lerCatalogo(
  ctx: QueryCtx,
  campanhaId: Id<"campanhas"> | undefined,
): Promise<Catalogo> {
  const ler = async <T extends Tabela>(tabela: T): Promise<Doc<T>[]> => {
    const de = (id: Id<"campanhas"> | undefined) =>
      ctx.db
        .query(tabela as Tabela)
        .withIndex("por_chave", (q) => q.eq("campanhaId", id))
        .take(2000);
    const linhas = [...(await de(undefined)), ...(campanhaId ? await de(campanhaId) : [])];
    return linhas.filter((linha) => !linha.arquivado) as unknown as Doc<T>[];
  };
  return {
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
}

/**
 * Só as linhas que a ficha usa, para não reler o catálogo inteiro a cada toque.
 * Serve para o PV; os itens são lidos um a um, com lerItem.
 */
export async function catalogoDoPersonagem(ctx: QueryCtx, personagem: Doc<"personagens">) {
  const ler = async <T extends Tabela>(tabela: T, chave: string | undefined) => {
    if (!chave) return undefined;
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

/** Tudo o que a tela de criação precisa para mostrar as opções. */
export const paraCriacao = query({
  args: { campanhaId: v.optional(v.id("campanhas")) },
  handler: async (ctx, { campanhaId }) => {
    await exigirUsuario(ctx);
    if (campanhaId) await exigirParticipacao(ctx, campanhaId);
    return await lerCatalogo(ctx, campanhaId);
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

    return [...universais, ...daMesa].filter((raca) => !raca.arquivado);
  },
});
