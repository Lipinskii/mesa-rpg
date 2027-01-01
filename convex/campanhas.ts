import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { combateDa, combatentesDe, tirarPersonagem } from "./apoioDoCombate";
import { gerarCodigo, normalizarCodigo } from "./codigo";
import { apagarDocumento, tirarEntregas } from "./documentos";
import { apagarMapa } from "./mapas";
import { exigirParticipacao, exigirUsuario } from "./permissoes";

async function sortearCodigoLivre(ctx: MutationCtx): Promise<string> {
  while (true) {
    const codigo = gerarCodigo();
    const jaExiste = await ctx.db
      .query("campanhas")
      .withIndex("por_codigo", (q) => q.eq("codigo", codigo))
      .first();
    if (!jaExiste) return codigo;
  }
}

export const criar = mutation({
  args: { nome: v.string() },
  handler: async (ctx, args) => {
    const mestreId = await exigirUsuario(ctx);

    const nome = args.nome.trim();
    if (nome === "" || nome.length > 60) {
      throw new ConvexError("Dê à campanha um nome de até 60 letras.");
    }

    const codigo = await sortearCodigoLivre(ctx);
    const campanhaId = await ctx.db.insert("campanhas", { nome, mestreId, codigo });
    await ctx.db.insert("participacoes", {
      campanhaId,
      usuarioId: mestreId,
      papel: "mestre",
    });
    return campanhaId;
  },
});

export const minhas = query({
  args: {},
  handler: async (ctx) => {
    const usuarioId = await getAuthUserId(ctx);
    if (usuarioId === null) return [];

    const participacoes = await ctx.db
      .query("participacoes")
      .withIndex("por_usuario", (q) => q.eq("usuarioId", usuarioId))
      .collect();

    const lista = [];
    for (const p of participacoes) {
      const campanha = await ctx.db.get(p.campanhaId);
      if (campanha) {
        lista.push({
          id: campanha._id,
          nome: campanha.nome,
          papel: p.papel,
          ...(campanha.encerrada && { encerrada: true }),
        });
      }
    }
    return lista;
  },
});

export const entrar = mutation({
  args: { codigo: v.string() },
  handler: async (ctx, args) => {
    const usuarioId = await exigirUsuario(ctx);

    const campanha = await ctx.db
      .query("campanhas")
      .withIndex("por_codigo", (q) => q.eq("codigo", normalizarCodigo(args.codigo)))
      .unique();
    if (!campanha) {
      throw new ConvexError("Nenhuma campanha tem esse código. Confira com o mestre.");
    }

    if (campanha.encerrada) {
      throw new ConvexError("Essa campanha foi encerrada. Só o mestre pode reabrir.");
    }

    const jaParticipa = await ctx.db
      .query("participacoes")
      .withIndex("por_campanha_e_usuario", (q) =>
        q.eq("campanhaId", campanha._id).eq("usuarioId", usuarioId),
      )
      .unique();
    if (!jaParticipa) {
      await ctx.db.insert("participacoes", {
        campanhaId: campanha._id,
        usuarioId,
        papel: "jogador",
      });
    }
    return campanha._id;
  },
});

export const ver = query({
  args: { campanhaId: v.string() },
  handler: async (ctx, args) => {
    const campanhaId = ctx.db.normalizeId("campanhas", args.campanhaId);
    const campanha = campanhaId && (await ctx.db.get(campanhaId));
    if (!campanha) {
      throw new ConvexError("Você não participa desta campanha.");
    }
    const { papel } = await exigirParticipacao(ctx, campanha._id);

    const participacoes = await ctx.db
      .query("participacoes")
      .withIndex("por_campanha_e_usuario", (q) => q.eq("campanhaId", campanha._id))
      .collect();

    const participantes = [];
    const jogadores = [];
    for (const p of participacoes) {
      const pessoa = await ctx.db.get(p.usuarioId);
      if (!pessoa) continue;
      participantes.push({ nome: pessoa.nome, papel: p.papel });
      if (papel === "mestre" && p.papel === "jogador") jogadores.push({ id: p._id, nome: pessoa.nome });
    }

    return {
      nome: campanha.nome,
      papel,
      codigo: papel === "mestre" ? campanha.codigo : null,
      participantes,
      encerrada: !!campanha.encerrada,
      /** Para quem o mestre pode passar o papel dele. */
      jogadores,
    };
  },
});

export const sair = mutation({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, args) => {
    const participacao = await exigirParticipacao(ctx, args.campanhaId);

    if (participacao.papel === "mestre"){
      throw new ConvexError("O mestre não pode sair da própria campanha. Passe o papel para alguém antes.");
    }

    // As fichas desta pessoa saem junto com ela.
    const fichas = await ctx.db
      .query("personagens")
      .withIndex("por_dono", (q) => q.eq("donoId", participacao.usuarioId))
      .collect();
    for (const ficha of fichas) {
      if (ficha.campanhaId === args.campanhaId) {
        await tirarPersonagem(ctx, ficha._id);
        await ctx.db.patch("personagens", ficha._id, { campanhaId: undefined });
      }
    }

    await tirarEntregas(ctx, args.campanhaId, participacao.usuarioId);
    await ctx.db.delete(participacao._id);
  },
});

async function exigirMestre(ctx: MutationCtx, campanhaId: Id<"campanhas">) {
  const participacao = await exigirParticipacao(ctx, campanhaId);
  if (participacao.papel !== "mestre") throw new ConvexError("Só o mestre pode fazer isso.");
  return participacao;
}

/** O mestre vira jogador, e a pessoa escolhida passa a ver e mexer em tudo. */
export const passarMestre = mutation({
  args: { campanhaId: v.id("campanhas"), para: v.id("participacoes") },
  handler: async (ctx, { campanhaId, para }) => {
    const minha = await exigirMestre(ctx, campanhaId);
    const nova = await ctx.db.get("participacoes", para);
    if (nova?.campanhaId !== campanhaId || nova.papel !== "jogador") {
      throw new ConvexError("Essa pessoa não está mais na campanha.");
    }
    await ctx.db.patch("participacoes", minha._id, { papel: "jogador" });
    await ctx.db.patch("participacoes", nova._id, { papel: "mestre" });
    await ctx.db.patch("campanhas", campanhaId, { mestreId: nova.usuarioId });
    // O mestre vê todos os documentos: o que ele tinha recebido deixa de fazer sentido.
    await tirarEntregas(ctx, campanhaId, nova.usuarioId);
  },
});

/** Encerrada, a campanha fica para consulta. As fichas continuam com os donos. */
export const encerrar = mutation({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, { campanhaId }) => {
    await exigirMestre(ctx, campanhaId);
    const combate = await combateDa(ctx, campanhaId);
    if (combate) {
      for (const c of await combatentesDe(ctx, combate._id)) await ctx.db.delete("combatentes", c._id);
      await ctx.db.delete("combates", combate._id);
    }
    await ctx.db.patch("campanhas", campanhaId, {
      encerrada: true, mapaNaMesa: undefined, imagemNaTv: undefined,
    });
  },
});

export const reabrir = mutation({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, { campanhaId }) => {
    await exigirMestre(ctx, campanhaId);
    await ctx.db.patch("campanhas", campanhaId, { encerrada: undefined });
  },
});

/** Apaga de vez uma já encerrada, com os mapas e os documentos. As fichas ficam com os donos. */
export const apagar = mutation({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, { campanhaId }) => {
    await exigirMestre(ctx, campanhaId);
    const campanha = await ctx.db.get("campanhas", campanhaId);
    if (!campanha?.encerrada) throw new ConvexError("Encerre a campanha antes de apagar.");
    const fichas = await ctx.db
      .query("personagens")
      .withIndex("por_campanha", (q) => q.eq("campanhaId", campanhaId))
      .take(1000);
    for (const f of fichas) await ctx.db.patch("personagens", f._id, { campanhaId: undefined });
    const pessoas = await ctx.db
      .query("participacoes")
      .withIndex("por_campanha_e_usuario", (q) => q.eq("campanhaId", campanhaId))
      .take(1000);
    for (const p of pessoas) await ctx.db.delete("participacoes", p._id);
    await ctx.db.delete("campanhas", campanhaId);
    await ctx.scheduler.runAfter(0, internal.campanhas.apagarResto, { campanhaId });
  },
});

/**
 * Um mapa ou documento por vez, para não passar do limite de uma função.
 * O que o mestre criou no catálogo fica: as fichas ainda usam.
 */
export const apagarResto = internalMutation({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, { campanhaId }): Promise<void> => {
    const mapa = await ctx.db
      .query("mapas")
      .withIndex("por_campanha", (q) => q.eq("campanhaId", campanhaId))
      .first();
    const documento = mapa ? null : await ctx.db
      .query("documentos")
      .withIndex("por_campanha", (q) => q.eq("campanhaId", campanhaId))
      .first();
    if (mapa) await apagarMapa(ctx, mapa);
    else if (documento) await apagarDocumento(ctx, documento._id);
    else return;
    await ctx.scheduler.runAfter(0, internal.campanhas.apagarResto, { campanhaId });
  },
});
