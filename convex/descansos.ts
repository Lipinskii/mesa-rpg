/** Descansos e exaustão. */
import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";
import { anotarMudanca, exigirPronta, habilidadesDe } from "./apoio";
import { soltarConvocados } from "./apoioDoCombate";
import { companheirosDe } from "./apoioDosCompanheiros";
import { lerCatalogo } from "./catalogo";
import { calcularDescanso, estadoDe, magiaQueAcaba, podeDesfazer } from "./regras/descanso";
import { MAXIMO_DE_EXAUSTAO } from "./regras/exaustao";

export const descansar = mutation({
  args: {
    personagemId: v.id("personagens"),
    tipo: v.union(v.literal("curto"), v.literal("longo")),
    dados: v.number(),
    soma: v.number(),
    alimentado: v.boolean(),
  },
  handler: async (ctx, { personagemId, ...pedido }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const catalogo = await lerCatalogo(ctx, personagem);
    const { problema, depois } = calcularDescanso(
      personagem,
      await habilidadesDe(ctx, personagem._id),
      catalogo,
      pedido,
    );
    if (problema) throw new ConvexError(problema);
    await ctx.db.patch("personagens", personagem._id, {
      ...depois,
      ...(pedido.tipo === "longo" && { forma: undefined }),
      ...(magiaQueAcaba(personagem, pedido.tipo) && { concentracao: undefined }),
      descanso: { tipo: pedido.tipo, quando: Date.now(), antes: estadoDe(personagem), depois },
    });
    await soltarConvocados(ctx, personagem._id);
    // O descanso longo cura também os companheiros de pé.
    for (const c of await companheirosDe(ctx, personagem._id)) {
      const cura = pedido.tipo === "longo" && !!c.pv;
      if (!cura && c.pvAntes === undefined) continue;
      await ctx.db.patch("companheiros", c._id, cura ? { pv: undefined, pvAntes: c.pv } : { pvAntes: undefined });
    }
    await anotarMudanca(ctx, personagem, `Descanso ${pedido.tipo}`, "", "feito");
  },
});

export const desfazer = mutation({
  args: { personagemId: v.id("personagens") },
  handler: async (ctx, { personagemId }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const { descanso } = personagem;
    if (!descanso) return; // segundo toque, ou a ficha já mudou
    if (!podeDesfazer(personagem)) {
      throw new ConvexError("A ficha já mudou depois do descanso. Não dá mais para desfazer.");
    }
    await ctx.db.patch("personagens", personagem._id, {
      ...estadoDe(descanso.antes),
      descanso: undefined,
    });
    for (const c of await companheirosDe(ctx, personagem._id)) {
      if (c.pvAntes !== undefined) {
        await ctx.db.patch("companheiros", c._id, { pv: c.pvAntes, pvAntes: undefined });
      }
    }
    await anotarMudanca(ctx, personagem, `Descanso ${descanso.tipo}`, "", "desfeito");
  },
});

/** Sofre (1) ou tira (−1) um nível de exaustão. */
export const mudarExaustao = mutation({
  args: { personagemId: v.id("personagens"), quantos: v.union(v.literal(1), v.literal(-1)) },
  handler: async (ctx, { personagemId, quantos }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const antes = personagem.exaustao ?? 0;
    const exaustao = Math.min(MAXIMO_DE_EXAUSTAO, Math.max(0, antes + quantos));
    await ctx.db.patch("personagens", personagem._id, { exaustao });
    await anotarMudanca(ctx, personagem, "Exaustão", String(antes), String(exaustao));
  },
});
