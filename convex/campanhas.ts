import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import { gerarCodigo } from "./codigo";
import { exigirUsuario } from "./permissoes";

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