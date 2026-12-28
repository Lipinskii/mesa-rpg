/** A forma selvagem: os animais escolhidos, virar e voltar. */
import { ConvexError, v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import { anotarMudanca, exigirPronta, pvMaximoDe } from "./apoio";
import { catalogoDoPersonagem } from "./catalogo";
import { lerCriatura } from "./criaturas";
import { gastar } from "./poderes";
import { montarFicha } from "./regras/ficha";
import { MAXIMO_DE_FORMAS, criteriosDaForma, custoDaForma, motivoDaForma } from "./regras/formas";
import { usosNoNivel } from "./regras/habilidades";

export const escolher = mutation({
  args: { personagemId: v.id("personagens"), criatura: v.string(), escolhida: v.boolean() },
  handler: async (ctx, { personagemId, criatura, escolhida }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const outras = (personagem.formas ?? []).filter((f) => f !== criatura);
    if (escolhida) {
      if (!(await lerCriatura(ctx, personagem.campanhaId, criatura))) {
        throw new ConvexError("Este animal não está mais na lista.");
      }
      if (outras.length >= MAXIMO_DE_FORMAS) {
        throw new ConvexError(`São no máximo ${MAXIMO_DE_FORMAS} animais. Tire algum antes.`);
      }
    }
    await ctx.db.patch("personagens", personagem._id, {
      formas: escolhida ? [...outras, criatura] : outras,
    });
  },
});

/** Confere as regras e transforma. Devolve o que precisa ser gasto. */
export async function assumirForma(ctx: MutationCtx, personagem: Doc<"personagens">, chave: string) {
  if (personagem.forma) throw new ConvexError(`Você já está na forma de ${personagem.forma.nome}.`);
  if ((personagem.pvAtual ?? (await pvMaximoDe(ctx, personagem))) <= 0) {
    throw new ConvexError("Com 0 pontos de vida não dá para se transformar.");
  }
  const catalogo = await catalogoDoPersonagem(ctx, personagem);
  const ficha = montarFicha(personagem, catalogo);
  const criterios = criteriosDaForma(ficha);
  if (!criterios) throw new ConvexError("Esta ficha não tem forma selvagem.");
  const criatura = await lerCriatura(ctx, personagem.campanhaId, chave);
  if (!criatura) throw new ConvexError("Este animal não está mais na lista.");
  const motivo = motivoDaForma(criatura, criterios);
  if (motivo) throw new ConvexError(motivo);

  await ctx.db.patch("personagens", personagem._id, {
    forma: { criatura: chave, nome: criatura.nome, pv: criatura.pv, maximo: criatura.pv },
  });
  // No nível 20 não há contador.
  const usos = usosNoNivel(await catalogo.lerHabilidade(criterios.chave), ficha);
  return usos
    ? { recurso: usos.recurso, quantos: custoDaForma(criatura) }
    : { recurso: undefined, quantos: undefined };
}

/** Fora do combate. No combate, quem transforma é a opção da vez. */
export const virar = mutation({
  args: { personagemId: v.id("personagens"), criatura: v.string() },
  handler: async (ctx, { personagemId, criatura }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const { recurso, quantos } = await assumirForma(ctx, personagem, criatura);
    if (recurso) await gastar(ctx, personagem, recurso, quantos);
    await anotarMudanca(ctx, personagem, "Forma selvagem", "", "virou um animal");
  },
});

export const voltar = mutation({
  args: { personagemId: v.id("personagens") },
  handler: async (ctx, { personagemId }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    if (!personagem.forma) return;
    await ctx.db.patch("personagens", personagem._id, { forma: undefined });
    await anotarMudanca(ctx, personagem, "Forma selvagem", personagem.forma.nome, "forma normal");
  },
});
