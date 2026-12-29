/** Os mapas de combate de cada campanha. O jogador só vê o que está na mesa. */
import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import { combateDa, combatentesDe } from "./apoioDoCombate";
import { vCasa, vGrade } from "./dados/mapa";
import { exigirParticipacao } from "./permissoes";
import { conhecido } from "./regras/combate";
import { BYTES_MAXIMOS, MAXIMO_DE_MAPAS, casaVale, gradeDe, gradeVale } from "./regras/mapa";

const MINIATURA_MAXIMA = 30_000;
const MAPAS_LEMBRADOS = 10; // por miniatura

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

/**
 * As miniaturas de quem está no combate, no mapa da mesa. A TV recebe o mesmo que um
 * jogador, mesmo com a conta do mestre, para não mostrar os escondidos.
 */
export const miniaturas = query({
  args: { campanhaId: v.id("campanhas"), paraTv: v.optional(v.boolean()) },
  handler: async (ctx, { campanhaId, paraTv }) => {
    const { papel, usuarioId } = await exigirParticipacao(ctx, campanhaId);
    const mestre = papel === "mestre" && !paraTv;
    const campanha = await ctx.db.get("campanhas", campanhaId);
    const mapa = campanha?.mapaNaMesa && (await ctx.db.get("mapas", campanha.mapaNaMesa));
    const naTv = campanha?.miniaturasNaTv ?? true;
    const combate = await combateDa(ctx, campanhaId);
    if (!combate || !mapa || (paraTv && !naTv)) return { combate: !!combate, naTv, lista: [] };

    const lista = [];
    for (const c of await combatentesDe(ctx, combate._id)) {
      // Se o grid mudou e o quadrado não existe mais, ela volta para fora do mapa.
      const posto = c.lugares?.find((l) => l.mapaId === mapa._id);
      const casa = posto && { coluna: posto.coluna, linha: posto.linha };
      const lugar = casa && casaVale(mapa, gradeDe(mapa), casa) ? casa : null;
      const personagem = c.personagemId && (await ctx.db.get("personagens", c.personagemId));
      const meu = !!personagem && personagem.donoId === usuarioId && !paraTv;
      if (!mestre && (c.escondido || (!lugar && !meu))) continue;
      // Até agir, o inimigo à vista aparece sem nome, como na lista do combate.
      const semNome = !mestre && c.tipo === "inimigo" && !conhecido(c);
      lista.push({
        id: c._id,
        nome: personagem ? personagem.nome : semNome ? null : c.nome,
        inimigo: c.tipo === "inimigo",
        grupo: mestre ? c.grupo : null,
        meu,
        movel: mestre || meu,
        escondido: !!c.escondido,
        caido: personagem ? c.morto || personagem.pvAtual === 0 : c.pv === 0,
        naVez: combate.estado === "rodando" && c.grupo === combate.vez && !semNome,
        lugar,
      });
    }
    return { combate: true, naTv, lista };
  },
});

/** O mestre move qualquer uma; o jogador, só a dele, a qualquer momento. Sem casa, ela sai do mapa. */
export const moverMiniatura = mutation({
  args: { combatenteId: v.id("combatentes"), mapaId: v.id("mapas"), casa: v.optional(vCasa) },
  handler: async (ctx, { combatenteId, mapaId, casa }) => {
    const combatente = await ctx.db.get("combatentes", combatenteId);
    const combate = combatente && (await ctx.db.get("combates", combatente.combateId));
    if (!combate) throw new ConvexError("Esta miniatura não está mais no combate.");
    const { papel, usuarioId } = await exigirParticipacao(ctx, combate.campanhaId);
    if (papel !== "mestre") {
      const ficha =
        combatente.personagemId && (await ctx.db.get("personagens", combatente.personagemId));
      if (!ficha || ficha.donoId !== usuarioId) {
        throw new ConvexError("Você só pode mover a sua miniatura.");
      }
    }
    const campanha = await ctx.db.get("campanhas", combate.campanhaId);
    const mapa = await ctx.db.get("mapas", mapaId);
    if (!mapa || campanha?.mapaNaMesa !== mapaId) {
      throw new ConvexError("O mapa da mesa mudou. Confira antes de mover.");
    }
    if (casa && !casaVale(mapa, gradeDe(mapa), casa)) {
      throw new ConvexError("Este quadrado fica fora do mapa.");
    }
    const lugares = (combatente.lugares ?? []).filter((l) => l.mapaId !== mapaId).slice(1 - MAPAS_LEMBRADOS);
    if (casa) lugares.push({ mapaId, ...casa });
    await ctx.db.patch("combatentes", combatenteId, { lugares });
  },
});

export const mostrarNaTv = mutation({
  args: { campanhaId: v.id("campanhas"), ligadas: v.boolean() },
  handler: async (ctx, { campanhaId, ligadas }) => {
    await exigirMestre(ctx, campanhaId);
    await ctx.db.patch("campanhas", campanhaId, { miniaturasNaTv: ligadas });
  },
});
