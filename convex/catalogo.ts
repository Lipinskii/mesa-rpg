import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";
import { racas } from "./dados/racas";
import { exigirParticipacao, exigirUsuario } from "./permissoes";

const FONTE = "SRD 5.1";

export const semear = internalMutation({
  args: {},
  handler: async (ctx) => {
    let novos = 0;
    for (const raca of racas) {
      const linha = { ...raca, fonte: FONTE, arquivado: false };
      const atual = await ctx.db
        .query("racas")
        .withIndex("por_chave", (q) => q.eq("campanhaId", undefined).eq("chave", raca.chave))
        .unique();

      if (!atual) {
        await ctx.db.insert("racas", linha);
        novos++;
      } else if (atual.fonte === FONTE && !atual.editado) {
        await ctx.db.replace(atual._id, linha);
      }
    }
    return { novos };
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