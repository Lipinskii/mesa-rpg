import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { vMudancas } from "./dados/personagem";
import {
  exigirDono,
  exigirParticipacao,
  exigirPersonagem,
  exigirUsuario,
} from "./permissoes";

export const comecar = mutation({
  args: {},
  handler: async (ctx) => {
    const donoId = await exigirUsuario(ctx);
    return await ctx.db.insert("personagens", {
      donoId,
      estado: "rascunho",
      nome: "",
      nivel: 1,
      pvPorNivel: [],
      respostas: {},
      equipamento: {},
    });
  },
});

export const salvar = mutation({
  args: { personagemId: v.id("personagens"), mudancas: vMudancas },
  handler: async (ctx, { personagemId, mudancas }) => {
    const personagem = await exigirPersonagem(ctx, personagemId);
    if (personagem.estado !== "rascunho") {
      throw new ConvexError("Esta ficha já foi concluída.");
    }
    if (mudancas.nome !== undefined && mudancas.nome.length > 60) {
      throw new ConvexError("O nome pode ter até 60 letras.");
    }
    const { nivel } = mudancas;
    if (nivel !== undefined && !(Number.isInteger(nivel) && nivel >= 1 && nivel <= 20)) {
      throw new ConvexError("O nível vai de 1 a 20.");
    }

    await ctx.db.patch("personagens", personagem._id, {
      ...mudancas,
      // Respostas e equipamento se somam ao que já estava salvo.
      respostas: { ...personagem.respostas, ...mudancas.respostas },
      equipamento: { ...personagem.equipamento, ...mudancas.equipamento },
    });
  },
});

export const verRascunho = query({
  args: { personagemId: v.string() },
  handler: async (ctx, { personagemId }) => await exigirPersonagem(ctx, personagemId),
});

export const meus = query({
  args: {},
  handler: async (ctx) => {
    const donoId = await exigirUsuario(ctx);
    const personagens = await ctx.db
      .query("personagens")
      .withIndex("por_dono", (q) => q.eq("donoId", donoId))
      .take(200);

    const lista = [];
    for (const p of personagens) {
      const campanha = p.campanhaId && (await ctx.db.get("campanhas", p.campanhaId));
      lista.push({
        id: p._id,
        nome: p.nome,
        nivel: p.nivel,
        estado: p.estado,
        campanha: campanha ? { id: campanha._id, nome: campanha.nome } : null,
      });
    }
    return lista;
  },
});

export const ligar = mutation({
  args: { personagemId: v.id("personagens"), campanhaId: v.id("campanhas") },
  handler: async (ctx, { personagemId, campanhaId }) => {
    const personagem = await exigirDono(ctx, personagemId);
    await exigirParticipacao(ctx, campanhaId);
    if (personagem.campanhaId && personagem.campanhaId !== campanhaId) {
      throw new ConvexError("Esta ficha já está em outra campanha. Tire-a de lá primeiro.");
    }
    await ctx.db.patch("personagens", personagem._id, { campanhaId });
  },
});

export const desligar = mutation({
  args: { personagemId: v.id("personagens") },
  handler: async (ctx, { personagemId }) => {
    const personagem = await exigirDono(ctx, personagemId);
    await ctx.db.patch("personagens", personagem._id, { campanhaId: undefined });
  },
});
