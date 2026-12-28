/** Subir de nível, voltar atrás e o jeito de ganhar PV. */
import { ConvexError, v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import { anotarMudanca, exigirPronta, magiasDe } from "./apoio";
import { lerCatalogo } from "./catalogo";
import { exigirUsuario } from "./permissoes";
import type { FichaMontada, MagiaDaFicha } from "./regras/ficha";
import { recursoDaMagia } from "./regras/magias";
import { calcularSubida, calcularVolta, dadosPorNivel, pvDepois } from "./regras/nivel";

const vMetodo = v.union(v.literal("media"), v.literal("rolagem"));

/** Só grava o que a subida ou a volta mudam. */
async function gravar(ctx: MutationCtx, antes: Doc<"personagens">, novo: Doc<"personagens">, pv: number) {
  await ctx.db.patch("personagens", antes._id, {
    nivel: novo.nivel,
    metodoPv: novo.metodoPv,
    pvPorNivel: novo.pvPorNivel,
    pvFixosAte: novo.pvFixosAte,
    respostas: novo.respostas,
    gastos: novo.gastos,
    pvAtual: pv,
    descanso: undefined,
  });
  await anotarMudanca(ctx, antes, "Nível", String(antes.nivel), String(novo.nivel));
}

async function porMagias(
  ctx: MutationCtx,
  personagem: Doc<"personagens">,
  magias: MagiaDaFicha[],
  ficha: FichaMontada,
) {
  const minhas = await magiasDe(ctx, personagem._id);
  for (const { magia, fonte, preparada, recurso } of magias) {
    // A mesma magia pode vir da raça, com usos próprios, e da classe, com espaços.
    const linha = minhas.find(
      (m) => m.magia === magia && (m.fonte === fonte || (!recurso && !recursoDaMagia(m, ficha))),
    );
    if (linha) {
      // Já estava na ficha por outro caminho: passa a ser da classe.
      await ctx.db.patch("magiasDoPersonagem", linha._id, {
        fonte,
        preparada: preparada === "nao" && linha.preparada === "sim" ? "sim" : preparada,
        foraDasRegras: undefined,
      });
    } else {
      await ctx.db.insert("magiasDoPersonagem", {
        personagemId: personagem._id,
        magia,
        fonte,
        preparada,
      });
    }
  }
}

async function tirarMagias(
  ctx: MutationCtx,
  personagem: Doc<"personagens">,
  magias: MagiaDaFicha[],
) {
  for (const linha of await magiasDe(ctx, personagem._id)) {
    if (magias.some((m) => m.magia === linha.magia && m.fonte === linha.fonte)) {
      await ctx.db.delete("magiasDoPersonagem", linha._id);
    }
  }
}

export const subir = mutation({
  args: {
    personagemId: v.id("personagens"),
    // De qual nível a tela partiu: um segundo toque, ou outra janela, não sobe dois.
    de: v.number(),
    respostas: v.record(v.string(), v.array(v.string())),
    metodoPv: v.optional(vMetodo),
    dado: v.optional(v.number()),
  },
  handler: async (ctx, { personagemId, de, ...pedido }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    if (personagem.nivel !== de) {
      throw new ConvexError(`Esta ficha já está no nível ${personagem.nivel}.`);
    }
    const catalogo = await lerCatalogo(ctx, personagem.campanhaId);
    const { problema, novo, antes, depois, magias, magiasQueSaem } = calcularSubida(
      personagem,
      catalogo,
      pedido,
    );
    if (problema) throw new ConvexError(problema);
    await tirarMagias(ctx, personagem, magiasQueSaem);
    await porMagias(ctx, personagem, magias, antes);
    await gravar(ctx, personagem, novo, pvDepois(personagem, antes.pv ?? 1, depois.pv ?? 1));
  },
});

export const voltar = mutation({
  args: { personagemId: v.id("personagens"), de: v.number() },
  handler: async (ctx, { personagemId, de }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    if (personagem.nivel !== de) {
      throw new ConvexError(`Esta ficha já está no nível ${personagem.nivel}.`);
    }
    if (personagem.nivel <= 1) throw new ConvexError("Esta ficha já está no nível 1.");
    const catalogo = await lerCatalogo(ctx, personagem.campanhaId);
    const { novo, antes, depois, magias, magiasQueVoltam } = calcularVolta(personagem, catalogo);
    await tirarMagias(ctx, personagem, magias);
    await porMagias(ctx, personagem, magiasQueVoltam, antes);
    const maiorCirculo = depois.conjuracao?.espacos.length ?? 0;
    for (const linha of await magiasDe(ctx, personagem._id)) {
      const circulo = catalogo.magias.find((m) => m.chave === linha.magia)?.circulo ?? 0;
      if (linha.preparada !== "sim" || circulo <= maiorCirculo) continue;
      // No grimório, a magia copiada continua guardada: só deixa de estar preparada.
      if (antes.conjuracao?.grimorio) {
        await ctx.db.patch("magiasDoPersonagem", linha._id, { preparada: "nao" });
      } else await ctx.db.delete("magiasDoPersonagem", linha._id);
    }
    await gravar(ctx, personagem, novo, pvDepois(personagem, antes.pv ?? 1, depois.pv ?? 1));
  },
});

/** Só o mestre troca, e só para os próximos níveis. Os já ganhos não mudam. */
export const mudarMetodoPv = mutation({
  args: { personagemId: v.id("personagens"), metodoPv: vMetodo },
  handler: async (ctx, { personagemId, metodoPv }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const campanha =
      personagem.campanhaId && (await ctx.db.get("campanhas", personagem.campanhaId));
    if (!campanha || campanha.mestreId !== (await exigirUsuario(ctx))) {
      throw new ConvexError("Só o mestre da campanha pode mudar isso.");
    }
    if (personagem.nivel === 1) {
      throw new ConvexError("O jogador escolhe na primeira vez que subir de nível.");
    }
    if (personagem.metodoPv === metodoPv) return;
    const { classes } = await lerCatalogo(ctx, personagem.campanhaId);
    const dado = classes.find((c) => c.chave === personagem.classe)?.dadoDeVida ?? 0;
    await ctx.db.patch("personagens", personagem._id, {
      metodoPv,
      pvPorNivel: dadosPorNivel(personagem, dado),
      pvFixosAte: personagem.nivel,
    });
    await anotarMudanca(
      ctx,
      personagem,
      "PV dos próximos níveis",
      "",
      metodoPv === "media" ? "média fixa" : "rolar o dado",
    );
  },
});
