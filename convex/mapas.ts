/** Os mapas de combate de cada campanha. O jogador só vê o que está na mesa. */
import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import { vGrade } from "./dados/mapa";
import { exigirParticipacao } from "./permissoes";
import { BYTES_MAXIMOS, MAXIMO_DE_MAPAS, gradeVale } from "./regras/mapa";

const MINIATURA_MAXIMA = 30_000;

async function exigirMestre(ctx: QueryCtx, campanhaId: Id<"campanhas">) {
  const { papel } = await exigirParticipacao(ctx, campanhaId);
  if (papel !== "mestre") throw new ConvexError("Só o mestre pode mexer nos mapas.");
}

async function exigirMapa(ctx: QueryCtx, mapaId: Id<"mapas">) {
  const mapa = await ctx.db.get("mapas", mapaId);
  if (!mapa) throw new ConvexError("Este mapa não existe mais.");
  await exigirMestre(ctx, mapa.campanhaId);
  return mapa;
}

const mapasDa = (ctx: QueryCtx, campanhaId: Id<"campanhas">) =>
  ctx.db
    .query("mapas")
    .withIndex("por_campanha", (q) => q.eq("campanhaId", campanhaId))
    .order("desc")
    .take(MAXIMO_DE_MAPAS);

function lerNome(recebido: string) {
  const nome = recebido.trim();
  if (nome === "" || nome.length > 60) throw new ConvexError("Dê ao mapa um nome de até 60 letras.");
  return nome;
}

export const listar = query({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, { campanhaId }) => {
    await exigirMestre(ctx, campanhaId);
    const campanha = await ctx.db.get("campanhas", campanhaId);
    return (await mapasDa(ctx, campanhaId)).map(({ _id, nome, miniatura, largura, altura, grade }) => ({
      _id, nome, miniatura, largura, altura, grade, naMesa: campanha?.mapaNaMesa === _id,
    }));
  },
});

/** Um mapa com a imagem, para o mestre ajustar o grid. */
export const ver = query({
  args: { mapaId: v.id("mapas") },
  handler: async (ctx, { mapaId }) => {
    const mapa = await ctx.db.get("mapas", mapaId);
    if (!mapa) return null;
    await exigirMestre(ctx, mapa.campanhaId);
    const { _id, nome, largura, altura, grade } = mapa;
    return { _id, nome, largura, altura, grade, url: await ctx.storage.getUrl(mapa.arquivoId) };
  },
});

/** O que a TV e os celulares mostram. */
export const daMesa = query({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, { campanhaId }) => {
    await exigirParticipacao(ctx, campanhaId);
    const campanha = await ctx.db.get("campanhas", campanhaId);
    const mapa = campanha?.mapaNaMesa && (await ctx.db.get("mapas", campanha.mapaNaMesa));
    if (!mapa) return null;
    const { _id, nome, largura, altura, grade } = mapa;
    return { _id, nome, largura, altura, grade, url: await ctx.storage.getUrl(mapa.arquivoId) };
  },
});

/** O endereço para onde a tela manda a imagem, antes de chamar "salvar". */
export const pedirEnvio = mutation({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, { campanhaId }) => {
    await exigirMestre(ctx, campanhaId);
    if ((await mapasDa(ctx, campanhaId)).length >= MAXIMO_DE_MAPAS) {
      throw new ConvexError(`A campanha já tem ${MAXIMO_DE_MAPAS} mapas. Apague um para enviar outro.`);
    }
    return await ctx.storage.generateUploadUrl();
  },
});

/** Devolve null quando o arquivo não serve. Um erro aqui desfaria a limpeza dele. */
export const salvar = mutation({
  args: {
    campanhaId: v.id("campanhas"),
    arquivoId: v.id("_storage"),
    nome: v.string(),
    miniatura: v.string(),
    largura: v.number(),
    altura: v.number(),
  },
  handler: async (ctx, { campanhaId, arquivoId, nome, ...resto }) => {
    await exigirMestre(ctx, campanhaId);
    const usado = await ctx.db
      .query("mapas")
      .withIndex("por_arquivo", (q) => q.eq("arquivoId", arquivoId))
      .first();
    const arquivo = await ctx.db.system.get("_storage", arquivoId);
    if (usado || !arquivo) throw new ConvexError("O envio não terminou. Tente de novo.");
    const medida = (n: number) => Number.isInteger(n) && n > 0 && n <= 10_000;
    const serve =
      /^image\/(webp|jpeg|png)$/.test(arquivo.contentType ?? "") &&
      arquivo.size <= BYTES_MAXIMOS &&
      medida(resto.largura) &&
      medida(resto.altura) &&
      resto.miniatura.length <= MINIATURA_MAXIMA &&
      /^data:image\/(webp|jpeg|png);base64,/.test(resto.miniatura) &&
      (await mapasDa(ctx, campanhaId)).length < MAXIMO_DE_MAPAS;
    if (!serve) {
      await ctx.storage.delete(arquivoId);
      return null;
    }
    const curto = nome.trim().slice(0, 60) || "Mapa";
    return await ctx.db.insert("mapas", { campanhaId, arquivoId, nome: curto, ...resto });
  },
});

/** Sem grade, o mapa fica sem grid. */
export const mudar = mutation({
  args: { mapaId: v.id("mapas"), nome: v.string(), grade: v.optional(vGrade) },
  handler: async (ctx, { mapaId, nome, grade }) => {
    const mapa = await exigirMapa(ctx, mapaId);
    if (grade && !gradeVale(mapa, grade)) throw new ConvexError("Confira o tamanho dos quadrados.");
    await ctx.db.patch("mapas", mapaId, { nome: lerNome(nome), grade });
  },
});

/** Mostra o mapa na TV e nos celulares. Sem mapaId, a mesa fica vazia. */
export const porNaMesa = mutation({
  args: { campanhaId: v.id("campanhas"), mapaId: v.optional(v.id("mapas")) },
  handler: async (ctx, { campanhaId, mapaId }) => {
    await exigirMestre(ctx, campanhaId);
    if (mapaId && (await exigirMapa(ctx, mapaId)).campanhaId !== campanhaId) {
      throw new ConvexError("Este mapa é de outra campanha.");
    }
    await ctx.db.patch("campanhas", campanhaId, { mapaNaMesa: mapaId });
  },
});

export const apagar = mutation({
  args: { mapaId: v.id("mapas") },
  handler: async (ctx, { mapaId }) => {
    const mapa = await exigirMapa(ctx, mapaId);
    const campanha = await ctx.db.get("campanhas", mapa.campanhaId);
    if (campanha?.mapaNaMesa === mapaId) {
      await ctx.db.patch("campanhas", mapa.campanhaId, { mapaNaMesa: undefined });
    }
    await ctx.storage.delete(mapa.arquivoId);
    await ctx.db.delete("mapas", mapaId);
  },
});
