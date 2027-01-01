/** O que se risca por cima dos mapas. Cada um apaga o seu; o mestre, o de todos. */
import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { vArea } from "./dados/desenho";
import { exigirParticipacao } from "./permissoes";
import { CORES, MAXIMO_DE_DESENHOS, areaVale, tracoVale } from "./regras/desenho";

/** O jogador só alcança o mapa que está na mesa. */
async function exigirMapa(ctx: QueryCtx, mapaId: Id<"mapas">) {
  const mapa = await ctx.db.get("mapas", mapaId);
  if (!mapa) throw new ConvexError("Este mapa não existe mais.");
  const { papel, usuarioId } = await exigirParticipacao(ctx, mapa.campanhaId);
  const campanha = await ctx.db.get("campanhas", mapa.campanhaId);
  const mestre = papel === "mestre";
  if (!mestre && campanha?.mapaNaMesa !== mapaId) {
    throw new ConvexError("O mapa da mesa mudou. Confira antes de desenhar.");
  }
  return { mapa, mestre, usuarioId };
}

const desenhosDo = (ctx: QueryCtx, mapaId: Id<"mapas">) =>
  ctx.db
    .query("desenhos")
    .withIndex("por_mapa", (q) => q.eq("mapaId", mapaId))
    .take(MAXIMO_DE_DESENHOS);

export const temDesenho = async (ctx: QueryCtx, mapaId: Id<"mapas">) =>
  (await ctx.db
    .query("desenhos")
    .withIndex("por_mapa", (q) => q.eq("mapaId", mapaId))
    .first()) !== null;

export async function apagarDesenhosDo(ctx: MutationCtx, mapaId: Id<"mapas">) {
  for (const d of await desenhosDo(ctx, mapaId)) await ctx.db.delete("desenhos", d._id);
}

export const doMapa = query({
  args: { mapaId: v.id("mapas") },
  handler: async (ctx, { mapaId }) => {
    const mapa = await ctx.db.get("mapas", mapaId);
    if (!mapa) return [];
    const { papel, usuarioId } = await exigirParticipacao(ctx, mapa.campanhaId);
    const campanha = await ctx.db.get("campanhas", mapa.campanhaId);
    if (papel !== "mestre" && campanha?.mapaNaMesa !== mapaId) return [];
    return (await desenhosDo(ctx, mapaId)).map(({ _id, cor, traco, area, autorId }) => ({
      _id, cor, traco, area, meu: autorId === usuarioId,
    }));
  },
});

/** Um risco ou uma área, nunca os dois. */
export const guardar = mutation({
  args: {
    mapaId: v.id("mapas"),
    cor: v.string(),
    traco: v.optional(v.string()),
    area: v.optional(vArea),
  },
  handler: async (ctx, { mapaId, cor, traco, area }) => {
    const { mapa, usuarioId } = await exigirMapa(ctx, mapaId);
    const vale =
      CORES.some((c) => c.chave === cor) &&
      (area ? traco === undefined && areaVale(area, mapa) : tracoVale(traco ?? "", mapa));
    if (!vale) throw new ConvexError("Este desenho não pôde ser guardado. Tente de novo.");
    if ((await desenhosDo(ctx, mapaId)).length >= MAXIMO_DE_DESENHOS) {
      throw new ConvexError("Este mapa já tem desenhos demais. Apague alguns.");
    }
    return await ctx.db.insert("desenhos", { mapaId, autorId: usuarioId, cor, traco, area });
  },
});

/** Não reclama se outra pessoa apagou antes. */
export const apagar = mutation({
  args: { desenhoId: v.id("desenhos") },
  handler: async (ctx, { desenhoId }) => {
    const desenho = await ctx.db.get("desenhos", desenhoId);
    if (!desenho) return;
    const { mestre, usuarioId } = await exigirMapa(ctx, desenho.mapaId);
    if (!mestre && desenho.autorId !== usuarioId) {
      throw new ConvexError("Você só pode apagar os seus desenhos.");
    }
    await ctx.db.delete("desenhos", desenhoId);
  },
});

/** Tira o último que a própria pessoa fez. */
export const desfazer = mutation({
  args: { mapaId: v.id("mapas") },
  handler: async (ctx, { mapaId }) => {
    const { usuarioId } = await exigirMapa(ctx, mapaId);
    const ultimo = await ctx.db
      .query("desenhos")
      .withIndex("por_mapa_e_autor", (q) => q.eq("mapaId", mapaId).eq("autorId", usuarioId))
      .order("desc")
      .first();
    if (ultimo) await ctx.db.delete("desenhos", ultimo._id);
  },
});

export const limpar = mutation({
  args: { mapaId: v.id("mapas"), deTodos: v.optional(v.boolean()) },
  handler: async (ctx, { mapaId, deTodos }) => {
    const { mestre, usuarioId } = await exigirMapa(ctx, mapaId);
    if (deTodos) {
      if (!mestre) throw new ConvexError("Só o mestre limpa o mapa inteiro.");
      return await apagarDesenhosDo(ctx, mapaId);
    }
    for (const d of await desenhosDo(ctx, mapaId)) {
      if (d.autorId === usuarioId) await ctx.db.delete("desenhos", d._id);
    }
  },
});
