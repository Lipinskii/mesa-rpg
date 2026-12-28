/** O que as funções do combate e da ficha usam. Aqui não há nada que a tela possa chamar. */
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { MAXIMO_DE_COMBATENTES, ordemDoCombate, vezSeguinte } from "./regras/combate";

export const combateDa = (ctx: QueryCtx, campanhaId: Id<"campanhas">) =>
  ctx.db
    .query("combates")
    .withIndex("por_campanha", (q) => q.eq("campanhaId", campanhaId))
    .first();

export const combatentesDe = (ctx: QueryCtx, combateId: Id<"combates">) =>
  ctx.db
    .query("combatentes")
    .withIndex("por_combate", (q) => q.eq("combateId", combateId))
    .take(MAXIMO_DE_COMBATENTES);

/** Quem termina o turno passa a ser conhecido, menos os escondidos. */
export async function avancar(ctx: MutationCtx, combate: Doc<"combates">, sem?: Id<"combatentes">) {
  const combatentes = await combatentesDe(ctx, combate._id);
  for (const c of combatentes) {
    if (c.grupo === combate.vez && !c.escondido && !c.apareceu) {
      await ctx.db.patch("combatentes", c._id, { apareceu: true });
    }
  }
  const destino = vezSeguinte(ordemDoCombate(combatentes), combate);
  // Quem está saindo do combate não pode ficar com a vez.
  const ficou = combatentes.some((c) => c.grupo === destino.vez && c._id !== sem);
  await ctx.db.patch("combates", combate._id, {
    vez: ficou ? destino.vez : undefined,
    rodada: destino.rodada,
  });
}

/** Tira do combate. Se era a vez dele, a vez passa antes. */
export async function tirar(ctx: MutationCtx, combatente: Doc<"combatentes">) {
  const combate = await ctx.db.get("combates", combatente.combateId);
  if (combate?.estado === "rodando" && combate.vez === combatente.grupo) {
    const grupo = (await combatentesDe(ctx, combate._id)).filter((c) => c.grupo === combate.vez);
    if (grupo.length === 1) await avancar(ctx, combate, combatente._id);
  }
  await ctx.db.delete("combatentes", combatente._id);
}

/** Para quando a ficha sai da campanha ou é apagada. */
export async function tirarPersonagem(ctx: MutationCtx, personagemId: Id<"personagens">) {
  const linhas = await ctx.db
    .query("combatentes")
    .withIndex("por_personagem", (q) => q.eq("personagemId", personagemId))
    .take(10);
  for (const linha of linhas) await tirar(ctx, linha);
}
