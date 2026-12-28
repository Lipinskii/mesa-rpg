/** O catálogo de animais e monstros: o das regras e o que cada mestre cria. */
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import { vCriatura } from "./dados/tipos";
import { exigirParticipacao, exigirUsuario } from "./permissoes";
import { problemaDaCriatura, resumoDaCriatura } from "./regras/criaturas";

const MAXIMO_POR_CAMPANHA = 300;

const linhasDe = (ctx: QueryCtx, campanhaId: Id<"campanhas"> | undefined) =>
  ctx.db
    .query("criaturas")
    .withIndex("por_chave", (q) => q.eq("campanhaId", campanhaId))
    .take(1000);

/** Primeiro a da campanha, depois a das regras. */
export async function lerCriatura(
  ctx: QueryCtx,
  campanhaId: Id<"campanhas"> | undefined,
  chave: string,
): Promise<Doc<"criaturas"> | undefined> {
  for (const dona of campanhaId ? [campanhaId, undefined] : [undefined]) {
    const linha = await ctx.db
      .query("criaturas")
      .withIndex("por_chave", (q) => q.eq("campanhaId", dona).eq("chave", chave))
      .first();
    if (linha) return linha;
  }
  return undefined;
}

/** O mestre vê tudo. O jogador, só o que uma forma selvagem pode usar. */
export const listar = query({
  args: { campanhaId: v.optional(v.id("campanhas")) },
  handler: async (ctx, { campanhaId }) => {
    await exigirUsuario(ctx);
    const mestre = campanhaId
      ? (await exigirParticipacao(ctx, campanhaId)).papel === "mestre"
      : false;
    const linhas = [
      ...(await linhasDe(ctx, undefined)),
      ...(campanhaId ? await linhasDe(ctx, campanhaId) : []),
    ];
    return linhas
      .filter((c) => !c.arquivado && (mestre || c.tipo === "animal" || c.tipo === "elemental"))
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  },
});

/** Só as pedidas, como os animais que o druida escolheu. */
export const varias = query({
  args: { campanhaId: v.optional(v.id("campanhas")), chaves: v.array(v.string()) },
  handler: async (ctx, { campanhaId, chaves }) => {
    await exigirUsuario(ctx);
    const mestre = campanhaId
      ? (await exigirParticipacao(ctx, campanhaId)).papel === "mestre"
      : false;
    const achadas = [];
    for (const chave of [...new Set(chaves)].slice(0, 150)) {
      const c = await lerCriatura(ctx, campanhaId, chave);
      if (c && (mestre || c.tipo === "animal" || c.tipo === "elemental")) achadas.push(c);
    }
    return achadas;
  },
});

async function exigirMestreDa(ctx: QueryCtx, campanhaId: Id<"campanhas">) {
  const { papel } = await exigirParticipacao(ctx, campanhaId);
  if (papel !== "mestre") throw new ConvexError("Só o mestre cria criaturas.");
}

/** Cria ou muda uma criatura da campanha. As das regras não mudam: viram modelo. */
export const salvar = mutation({
  args: {
    campanhaId: v.id("campanhas"),
    criaturaId: v.optional(v.id("criaturas")),
    nome: v.string(),
    dados: vCriatura,
  },
  handler: async (ctx, { campanhaId, criaturaId, dados, ...args }) => {
    await exigirMestreDa(ctx, campanhaId);
    const nome = args.nome.trim().replace(/\s+/g, " ");
    const problema = problemaDaCriatura(nome, dados);
    if (problema) throw new ConvexError(problema);
    const comuns = { nome, resumo: resumoDaCriatura(dados), ...dados };

    if (criaturaId) {
      const atual = await ctx.db.get("criaturas", criaturaId);
      if (atual?.campanhaId !== campanhaId) throw new ConvexError("Esta criatura não é da campanha.");
      const { _id, _creationTime, chave, fonte } = atual;
      void _creationTime;
      await ctx.db.replace("criaturas", _id, { chave, fonte, campanhaId, arquivado: false, ...comuns });
      return;
    }
    const minhas = await linhasDe(ctx, campanhaId);
    if (minhas.length >= MAXIMO_POR_CAMPANHA) throw new ConvexError("São criaturas demais nesta campanha.");
    const id = await ctx.db.insert("criaturas", {
      chave: "", fonte: "Mestre", campanhaId, arquivado: false, ...comuns,
    });
    await ctx.db.patch("criaturas", id, { chave: `mestre-${id}` });
  },
});

/** Some das listas, mas quem já está usando continua com ela. */
export const arquivar = mutation({
  args: { criaturaId: v.id("criaturas"), arquivado: v.boolean() },
  handler: async (ctx, { criaturaId, arquivado }) => {
    const criatura = await ctx.db.get("criaturas", criaturaId);
    if (!criatura?.campanhaId) throw new ConvexError("Esta criatura não é da campanha.");
    await exigirMestreDa(ctx, criatura.campanhaId);
    await ctx.db.patch("criaturas", criaturaId, { arquivado });
  },
});
