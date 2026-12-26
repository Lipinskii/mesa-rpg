import { ConvexError, v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import { pvMaximoDe } from "./apoio";
import { lerCatalogo } from "./catalogo";
import { vMudancas } from "./dados/personagem";
import {
  exigirDono,
  exigirParticipacao,
  exigirPersonagem,
  exigirUsuario,
} from "./permissoes";
import { abrirPacotes, montarFicha } from "./regras/ficha";
import { primeirosEmUso } from "./regras/mesa";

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

async function nomeNoCatalogo(
  ctx: QueryCtx,
  tabela: "racas" | "classes",
  chave: string | undefined,
  personagem: Doc<"personagens">,
): Promise<string | null> {
  if (!chave) return null;
  for (const campanhaId of [undefined, personagem.campanhaId]) {
    const linha = await ctx.db
      .query(tabela)
      .withIndex("por_chave", (q) => q.eq("campanhaId", campanhaId).eq("chave", chave))
      .first();
    if (linha) return linha.nome;
  }
  return null;
}

async function vidaDe(ctx: QueryCtx, personagem: Doc<"personagens">) {
  const maximo = await pvMaximoDe(ctx, personagem);
  return { pv: Math.min(personagem.pvAtual ?? maximo, maximo), maximo };
}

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
        raca: await nomeNoCatalogo(ctx, "racas", p.raca, p),
        classe: await nomeNoCatalogo(ctx, "classes", p.classe, p),
        estado: p.estado,
        vida: p.estado === "pronto" ? await vidaDe(ctx, p) : null,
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

/** Confere tudo de novo no servidor e grava a ficha, os itens e as magias de uma vez. */
export const concluir = mutation({
  args: { personagemId: v.id("personagens") },
  handler: async (ctx, { personagemId }) => {
    const personagem = await exigirPersonagem(ctx, personagemId);
    if (personagem.estado === "pronto") return; // segundo toque no botão

    const catalogo = await lerCatalogo(ctx, personagem.campanhaId);
    const ficha = montarFicha(personagem, catalogo);
    if (ficha.pendencias.length > 0) {
      throw new ConvexError(`Ainda não dá para concluir. ${ficha.pendencias[0].motivo}`);
    }

    const emUso = primeirosEmUso(ficha.itens, catalogo);
    for (const { item, quantidade } of abrirPacotes(ficha.itens, catalogo)) {
      await ctx.db.insert("itensDoPersonagem", {
        personagemId,
        item,
        quantidade,
        emUso: emUso.has(item),
      });
    }

    for (const escolha of ficha.escolhas) {
      if (escolha.tipo !== "truque") continue;
      for (const magia of escolha.validas) {
        await ctx.db.insert("magiasDoPersonagem", {
          personagemId,
          magia,
          fonte: escolha.origem,
          preparada: "sempre",
        });
      }
    }
    if (ficha.conjuracao) {
      const { preparadas, sempre } = ficha.conjuracao;
      for (const magia of preparadas) {
        await ctx.db.insert("magiasDoPersonagem", {
          personagemId,
          magia,
          fonte: ficha.classe!.nome,
          preparada: "sim",
        });
      }
      for (const magia of sempre) {
        await ctx.db.insert("magiasDoPersonagem", {
          personagemId,
          magia,
          fonte: ficha.subclasse?.nome ?? ficha.classe!.nome,
          preparada: "sempre",
        });
      }
    }

    await ctx.db.patch("personagens", personagemId, {
      estado: "pronto",
      nome: personagem.nome.trim(),
      pvAtual: ficha.pv!,
      pvTemporario: 0,
      dinheiro: { platina: 0, ouro: ficha.ouro!, electro: 0, prata: 0, cobre: 0 },
    });
  },
});

/** Joga fora um rascunho. Uma ficha pronta não se apaga por aqui. */
export const descartar = mutation({
  args: { personagemId: v.id("personagens") },
  handler: async (ctx, { personagemId }) => {
    const personagem = await exigirDono(ctx, personagemId);
    if (personagem.estado !== "rascunho") {
      throw new ConvexError("Só dá para descartar um rascunho.");
    }
    await ctx.db.delete("personagens", personagem._id);
  },
});
