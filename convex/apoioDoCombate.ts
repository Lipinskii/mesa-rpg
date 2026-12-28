/** O que as funções do combate e da ficha usam. Aqui não há nada que a tela possa chamar. */
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { MAXIMO_DE_COMBATENTES, ordemDoCombate, vezSeguinte } from "./regras/combate";
import { RODADAS_DA_FURIA, estaMorto } from "./regras/estados";

export const combateDa = (ctx: QueryCtx, campanhaId: Id<"campanhas">) =>
  ctx.db
    .query("combates")
    .withIndex("por_campanha", (q) => q.eq("campanhaId", campanhaId))
    .first();

/** Com "morto" lido da ficha, para a vez pular quem já morreu. */
export async function combatentesDe(ctx: QueryCtx, combateId: Id<"combates">) {
  const linhas = await ctx.db
    .query("combatentes")
    .withIndex("por_combate", (q) => q.eq("combateId", combateId))
    .take(MAXIMO_DE_COMBATENTES);
  return await Promise.all(
    linhas.map(async (c) => {
      const ficha = c.personagemId && (await ctx.db.get("personagens", c.personagemId));
      return { ...c, morto: !!ficha && estaMorto(ficha.pvAtual ?? 1, ficha.morte) };
    }),
  );
}

/** Quando cai inconsciente. */
export async function acabarFuria(ctx: MutationCtx, personagemId: Id<"personagens">) {
  const linhas = await ctx.db
    .query("combatentes")
    .withIndex("por_personagem", (q) => q.eq("personagemId", personagemId))
    .take(10);
  for (const c of linhas) {
    if (c.furia !== undefined) await ctx.db.patch("combatentes", c._id, { furia: undefined });
  }
}

const VEZES_PARA_VOLTAR = 30;

/** Quem termina o turno passa a ser conhecido, e o escondido se revela por ter agido. */
export async function avancar(
  ctx: MutationCtx,
  combate: Doc<"combates">,
  { sem, semRevelar }: { sem?: Id<"combatentes">; semRevelar?: boolean } = {},
) {
  const combatentes = (await combatentesDe(ctx, combate._id)).filter((c) => c._id !== sem);
  const ordem = ordemDoCombate(combatentes);
  const destino = vezSeguinte(ordem, combate);
  const posicao = ordem.findIndex((t) => t.grupo === destino.vez);
  for (const [i, turno] of ordem.entries()) {
    const terminou = turno.grupo === combate.vez;
    // Quem foi pulado por estar caído não volta para esta rodada se for curado.
    const pulado = destino.rodada > combate.rodada || i < posicao;
    if (!terminou && !pulado) continue;
    for (const c of turno.membros) {
      if (!terminou && c.agiuNa === combate.rodada) continue;
      await ctx.db.patch("combatentes", c._id, {
        agiuNa: combate.rodada,
        ...(terminou && !(c.escondido && semRevelar) && { apareceu: true, escondido: false }),
      });
    }
  }
  for (const c of combatentes) {
    if (!c.personagemId) continue;
    if (c.grupo === destino.vez) {
      await ctx.db.patch("combatentes", c._id, {
        usou: undefined,
        ...(c.furia !== undefined &&
          destino.rodada - c.furia >= RODADAS_DA_FURIA && { furia: undefined }),
        ...(c.grupo === combate.vez && { plano: undefined }),
      });
    } else if (c.grupo === combate.vez) {
      // O turno acabou. Só a reação gasta continua valendo, até o próximo começar.
      const reacao = c.usou?.reacao;
      await ctx.db.patch("combatentes", c._id, { plano: undefined, usou: reacao && { reacao } });
    }
  }
  const anteriores = combate.anteriores ?? [];
  if (combate.vez !== undefined) anteriores.push({ vez: combate.vez, rodada: combate.rodada });
  await ctx.db.patch("combates", combate._id, {
    vez: posicao < 0 ? undefined : destino.vez,
    rodada: destino.rodada,
    anteriores: anteriores.slice(-VEZES_PARA_VOLTAR),
  });
}

/** Tira do combate. Se era a vez dele, a vez passa antes. */
export async function tirar(ctx: MutationCtx, combatente: Doc<"combatentes">) {
  const combate = await ctx.db.get("combates", combatente.combateId);
  if (combate?.estado === "rodando" && combate.vez === combatente.grupo) {
    const grupo = (await combatentesDe(ctx, combate._id)).filter((c) => c.grupo === combate.vez);
    if (grupo.length === 1) await avancar(ctx, combate, { sem: combatente._id });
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
