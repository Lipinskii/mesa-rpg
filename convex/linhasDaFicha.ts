/** As linhas que cada ficha guarda: itens, magias e habilidades. */
import type { Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";

/** Os itens da ficha, sem os que acabaram de ser removidos. */
export async function itensDe(ctx: QueryCtx, personagemId: Id<"personagens">) {
  const todos = await ctx.db
    .query("itensDoPersonagem")
    .withIndex("por_personagem", (q) => q.eq("personagemId", personagemId))
    .take(1000);
  return todos.filter((item) => !item.removidoEm);
}

/** As magias da ficha, sem as que acabaram de ser removidas. */
export async function magiasDe(ctx: QueryCtx, personagemId: Id<"personagens">) {
  const todas = await ctx.db
    .query("magiasDoPersonagem")
    .withIndex("por_personagem", (q) => q.eq("personagemId", personagemId))
    .take(500);
  return todas.filter((magia) => !magia.removidoEm);
}

/** As habilidades adicionadas depois da criação. */
export async function habilidadesDe(ctx: QueryCtx, personagemId: Id<"personagens">) {
  const todas = await ctx.db
    .query("habilidadesDoPersonagem")
    .withIndex("por_personagem", (q) => q.eq("personagemId", personagemId))
    .take(500);
  return todas.filter((habilidade) => !habilidade.removidoEm);
}
