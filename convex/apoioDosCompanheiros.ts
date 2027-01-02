/** Como ler os companheiros de uma ficha. Aqui não há nada que a tela possa chamar. */
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { lerCriatura } from "./criaturas";
import { MAXIMO_DE_COMPANHEIROS, numerosDoCompanheiro } from "./regras/companheiros";

export const companheirosDe = (ctx: QueryCtx, personagemId: Id<"personagens">) =>
  ctx.db
    .query("companheiros")
    .withIndex("por_personagem", (q) => q.eq("personagemId", personagemId))
    .take(MAXIMO_DE_COMPANHEIROS);

/** A criatura, mesmo se ela é de uma campanha de onde a ficha já saiu. */
async function criaturaDo(ctx: QueryCtx, c: Doc<"companheiros">, dono: Doc<"personagens">) {
  const achada = await lerCriatura(ctx, dono.campanhaId, c.criatura);
  if (achada || !c.criatura.startsWith("mestre-")) return achada;
  const id = ctx.db.normalizeId("criaturas", c.criatura.slice("mestre-".length));
  return (id && (await ctx.db.get("criaturas", id))) ?? undefined;
}

/** Com os números que valem com este dono. */
export async function lerCompanheiro(ctx: QueryCtx, c: Doc<"companheiros">, dono: Doc<"personagens">) {
  const original = await criaturaDo(ctx, c, dono);
  const criatura = original && numerosDoCompanheiro(original, c.fonte, dono.nivel);
  const pvMaximo = criatura?.pv ?? Math.max(1, c.pv ?? 1);
  return { criatura, pvMaximo, pv: Math.min(c.pv ?? pvMaximo, pvMaximo) };
}
