/** Condições, concentração e testes contra a morte de um personagem. */
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import { anotarMudanca, exigirPronta, pvMaximoDe } from "./apoio";
import { acabarFuria, soltarConvocados } from "./apoioDoCombate";
import { catalogoDoPersonagem } from "./catalogo";
import {
  CONDICOES,
  condicoesDe,
  estaEstavel,
  estaMorto,
  mudarNaLista,
  resumoDaMorte,
  rolarContraAMorte,
} from "./regras/estados";
import type { Morte } from "./regras/estados";
import { juntar } from "./regras/textos";

const nomesDas = (chaves: string[] | undefined) =>
  juntar(condicoesDe(chaves).map((c) => c.nome)) || "nenhuma";

export const mudarCondicao = mutation({
  args: { personagemId: v.id("personagens"), condicao: v.string(), tem: v.boolean() },
  handler: async (ctx, { personagemId, condicao, tem }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const dados = CONDICOES.find((c) => c.chave === condicao);
    if (!dados) throw new ConvexError("Esta condição não existe.");
    const condicoes = mudarNaLista(personagem.condicoes, condicao, tem);
    await ctx.db.patch("personagens", personagem._id, {
      condicoes,
      ...(tem && dados.semAgir && { concentracao: undefined }),
      // Inconsciente, o druida volta à forma normal.
      ...(tem && condicao === "inconsciente" && { forma: undefined }),
    });
    if (tem && dados.semAgir) await soltarConvocados(ctx, personagem._id);
    if (tem && condicao === "inconsciente") await acabarFuria(ctx, personagem._id);
    await anotarMudanca(ctx, personagem, "Condições", nomesDas(personagem.condicoes), nomesDas(condicoes));
  },
});

/** Começa a se concentrar em uma magia, no lugar da anterior. Sem magia, só encerra. */
export const concentrar = mutation({
  args: { personagemId: v.id("personagens"), magia: v.optional(v.string()) },
  handler: async (ctx, { personagemId, magia }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    if (magia === undefined) {
      await ctx.db.patch("personagens", personagem._id, { concentracao: undefined });
      await soltarConvocados(ctx, personagem._id);
      return;
    }
    const dados = await (await catalogoDoPersonagem(ctx, personagem)).lerMagia(magia);
    if (!dados?.concentracao) throw new ConvexError("Esta magia não pede concentração.");
    await ctx.db.patch("personagens", personagem._id, {
      concentracao: { magia, nome: dados.nome, golpes: [] },
    });
    await soltarConvocados(ctx, personagem._id, { recomecou: true });
  },
});

/** O resultado do teste do golpe mais antigo que ainda espera. */
export const testarConcentracao = mutation({
  args: { personagemId: v.id("personagens"), manteve: v.boolean() },
  handler: async (ctx, { personagemId, manteve }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const { concentracao } = personagem;
    if (!concentracao || concentracao.golpes.length === 0) return;
    await ctx.db.patch("personagens", personagem._id, {
      concentracao: manteve ? { ...concentracao, golpes: concentracao.golpes.slice(1) } : undefined,
    });
    if (!manteve) await soltarConvocados(ctx, personagem._id);
  },
});

async function exigirCaido(ctx: MutationCtx, personagemId: Id<"personagens">) {
  const personagem = await exigirPronta(ctx, personagemId);
  const maximo = await pvMaximoDe(ctx, personagem);
  if ((personagem.pvAtual ?? maximo) > 0) {
    throw new ConvexError(`${personagem.nome} não está mais com 0 pontos de vida.`);
  }
  return personagem;
}

async function gravarMorte(ctx: MutationCtx, personagem: Doc<"personagens">, morte: Morte) {
  await ctx.db.patch("personagens", personagem._id, { morte });
  await anotarMudanca(
    ctx, personagem, "Testes contra a morte", resumoDaMorte(personagem.morte), resumoDaMorte(morte),
  );
}

/** No combate, é um teste no começo de cada vez. Fora dele, o grupo combina. */
async function umPorVez(ctx: MutationCtx, personagemId: Id<"personagens">) {
  const linhas = await ctx.db
    .query("combatentes")
    .withIndex("por_personagem", (q) => q.eq("personagemId", personagemId))
    .take(10);
  for (const c of linhas) {
    const combate = await ctx.db.get("combates", c.combateId);
    if (combate?.estado !== "rodando") continue;
    if (combate.vez !== c.grupo) throw new ConvexError("Role quando chegar a sua vez no combate.");
    if (c.rolouMorte === combate.rodada) {
      throw new ConvexError("O teste desta vez já foi feito. Se digitou errado, corrija as marcas.");
    }
    await ctx.db.patch("combatentes", c._id, { rolouMorte: combate.rodada });
  }
}

/** O jogador rola o dado de verdade e digita o que saiu. */
export const rolarMorte = mutation({
  args: { personagemId: v.id("personagens"), d20: v.number() },
  handler: async (ctx, { personagemId, d20 }) => {
    const personagem = await exigirCaido(ctx, personagemId);
    if (!Number.isInteger(d20) || d20 < 1 || d20 > 20) {
      throw new ConvexError("Digite o que saiu no d20, de 1 a 20.");
    }
    if (estaMorto(0, personagem.morte)) throw new ConvexError("As três falhas já aconteceram.");
    if (estaEstavel(personagem.morte)) {
      throw new ConvexError("Já está estável: não precisa mais rolar.");
    }
    await umPorVez(ctx, personagem._id);
    const depois = rolarContraAMorte(d20, personagem.morte);
    if (depois === "acorda") {
      await ctx.db.patch("personagens", personagem._id, { pvAtual: 1, morte: undefined });
      await anotarMudanca(ctx, personagem, "Pontos de vida", "0", "1");
    } else await gravarMorte(ctx, personagem, depois);
  },
});

/** Corrige as marcas à mão. Três sucessos é o mesmo que estabilizar. */
export const marcarMorte = mutation({
  args: { personagemId: v.id("personagens"), sucessos: v.number(), falhas: v.number() },
  handler: async (ctx, { personagemId, sucessos, falhas }) => {
    const personagem = await exigirCaido(ctx, personagemId);
    if (![sucessos, falhas].every((n) => Number.isInteger(n) && n >= 0 && n <= 3)) {
      throw new ConvexError("As marcas vão de 0 a 3.");
    }
    await gravarMorte(ctx, personagem, { sucessos, falhas });
  },
});

/** Para quem morreu e voltou, por magia ou porque foi engano. */
export const reviver = mutation({
  args: { personagemId: v.id("personagens") },
  handler: async (ctx, { personagemId }) => {
    const personagem = await exigirCaido(ctx, personagemId);
    await ctx.db.patch("personagens", personagem._id, { pvAtual: 1, morte: undefined });
    await anotarMudanca(ctx, personagem, "Pontos de vida", "0", "1");
  },
});
