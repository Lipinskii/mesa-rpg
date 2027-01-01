import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import { tirarPersonagem } from "./apoioDoCombate";
import { gerarCodigo, normalizarCodigo } from "./codigo";
import { tirarEntregas } from "./documentos";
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
        lista.push({ id: campanha._id, nome: campanha.nome, papel: p.papel });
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
    for (const p of participacoes) {
      const pessoa = await ctx.db.get(p.usuarioId);
      if (pessoa) participantes.push({ nome: pessoa.nome, papel: p.papel });
    }

    return {
      nome: campanha.nome,
      papel,
      codigo: papel === "mestre" ? campanha.codigo : null,
      participantes,
    };
  },
});

export const sair = mutation({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, args) => {
    const participacao = await exigirParticipacao(ctx, args.campanhaId);

    if (participacao.papel === "mestre"){
      throw new ConvexError("O mestre não pode sair da própria campanha.");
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