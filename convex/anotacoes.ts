import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import { DESFAZER_ATE } from "./apoio";
import { exigirDono } from "./permissoes";

// Só o dono passa por aqui. O mestre recebe a mesma recusa que qualquer outra pessoa.

async function exigirAnotacao(ctx: QueryCtx, id: Id<"anotacoes">) {
  const anotacao = await ctx.db.get("anotacoes", id);
  await exigirDono(ctx, anotacao?.personagemId ?? "");
  if (!anotacao) throw new ConvexError("Esta anotação não existe mais.");
  return anotacao;
}

const todas = (ctx: QueryCtx, personagemId: Id<"personagens">) =>
  ctx.db
    .query("anotacoes")
    .withIndex("por_personagem", (q) => q.eq("personagemId", personagemId))
    .take(300);

export const listar = query({
  args: { personagemId: v.id("personagens") },
  handler: async (ctx, { personagemId }) => {
    await exigirDono(ctx, personagemId);
    return (await todas(ctx, personagemId)).filter((a) => !a.removidaEm);
  },
});

export const criar = mutation({
  args: { personagemId: v.id("personagens") },
  handler: async (ctx, { personagemId }) => {
    const personagem = await exigirDono(ctx, personagemId);
    if ((await todas(ctx, personagemId)).length >= 200) {
      throw new ConvexError("Já são 200 blocos. Remova algum para criar outro.");
    }
    return await ctx.db.insert("anotacoes", {
      personagemId: personagem._id,
      titulo: "",
      texto: "",
    });
  },
});

export const salvar = mutation({
  args: {
    anotacaoId: v.id("anotacoes"),
    titulo: v.optional(v.string()),
    texto: v.optional(v.string()),
  },
  handler: async (ctx, { anotacaoId, titulo, texto }) => {
    const anotacao = await exigirAnotacao(ctx, anotacaoId);
    if (titulo !== undefined && titulo.length > 80) {
      throw new ConvexError("O título pode ter até 80 letras.");
    }
    if (texto !== undefined && texto.length > 20000) {
      throw new ConvexError("O texto passou de 20.000 letras. Continue em outro bloco.");
    }
    await ctx.db.patch("anotacoes", anotacaoId, {
      titulo: titulo ?? anotacao.titulo,
      texto: texto ?? anotacao.texto,
    });
  },
});

export const remover = mutation({
  args: { anotacaoId: v.id("anotacoes") },
  handler: async (ctx, { anotacaoId }) => {
    const { personagemId } = await exigirAnotacao(ctx, anotacaoId);
    // As últimas removidas ainda podem voltar. As mais antigas somem de vez.
    const antigas = (await todas(ctx, personagemId))
      .filter((a) => a.removidaEm)
      .sort((a, b) => b.removidaEm! - a.removidaEm!)
      .slice(DESFAZER_ATE - 1);
    for (const antiga of antigas) await ctx.db.delete("anotacoes", antiga._id);
    await ctx.db.patch("anotacoes", anotacaoId, { removidaEm: Date.now() });
  },
});

export const devolver = mutation({
  args: { anotacaoId: v.id("anotacoes") },
  handler: async (ctx, { anotacaoId }) => {
    await exigirAnotacao(ctx, anotacaoId);
    await ctx.db.patch("anotacoes", anotacaoId, { removidaEm: undefined });
  },
});
