import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { antecedentes } from "./dados/antecedentes";
import { categorias } from "./dados/categorias";
import { classes, subclasses } from "./dados/classes";
import { habilidades } from "./dados/habilidades";
import { itens } from "./dados/itens";
import { magias } from "./dados/magias";
import { racas } from "./dados/racas";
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
  | "antecedentes";

async function carregar(ctx: MutationCtx, tabela: Tabela, linhas: { chave: string }[]) {
  let novos = 0;
  for (const dados of linhas) {
    // O schema confere o formato de cada linha na hora de gravar.
    const linha = { ...dados, fonte: FONTE, arquivado: false } as never;
    const atual = await ctx.db
      .query(tabela)
      .withIndex("por_chave", (q) => q.eq("campanhaId", undefined).eq("chave", dados.chave))
      .unique();

    if (!atual) {
      await ctx.db.insert(tabela, linha);
      novos++;
    } else if (atual.fonte === FONTE && !atual.editado) {
      await ctx.db.replace(atual._id, linha);
    }
  }
  return novos;
}

export const semear = internalMutation({
  args: {},
  handler: async (ctx) => {
    const novos =
      (await carregar(ctx, "racas", racas)) +
      (await carregar(ctx, "habilidades", habilidades)) +
      (await carregar(ctx, "classes", classes)) +
      (await carregar(ctx, "subclasses", subclasses)) +
      (await carregar(ctx, "categorias", categorias)) +
      (await carregar(ctx, "itens", itens)) +
      (await carregar(ctx, "magias", magias)) +
      (await carregar(ctx, "antecedentes", antecedentes));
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
