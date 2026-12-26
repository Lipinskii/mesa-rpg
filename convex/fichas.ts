import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { catalogoDoPersonagem } from "./catalogo";
import { exigirParticipacao, exigirPersonagem, exigirUsuario } from "./permissoes";
import { montarFicha } from "./regras/ficha";
import { emUsoDe, maosDoItem, tipoDoItem } from "./regras/mesa";
import { juntar } from "./regras/textos";

const UM_MINUTO = 60 * 1000;

async function exigirPronta(ctx: QueryCtx, id: string): Promise<Doc<"personagens">> {
  const personagem = await exigirPersonagem(ctx, id);
  if (personagem.estado !== "pronto") {
    throw new ConvexError("Conclua a criação da ficha primeiro.");
  }
  return personagem;
}

const itensDe = (ctx: QueryCtx, personagemId: Id<"personagens">) =>
  ctx.db
    .query("itensDoPersonagem")
    .withIndex("por_personagem", (q) => q.eq("personagemId", personagemId))
    .take(500);

/** O PV máximo não fica guardado: sai sempre da raça, da classe e dos atributos. */
async function pvMaximoDe(ctx: QueryCtx, personagem: Doc<"personagens">): Promise<number> {
  return montarFicha(personagem, await catalogoDoPersonagem(ctx, personagem)).pv ?? 1;
}

/**
 * Anota o que o mestre mudou. Toques seguidos no − ou no + viram uma linha só,
 * mas uma cura depois de um dano fica em outra linha.
 */
async function anotarMudanca(
  ctx: MutationCtx,
  personagem: Doc<"personagens">,
  campo: string,
  de: string,
  para: string,
) {
  if (de === para) return;
  const usuarioId = await exigirUsuario(ctx);
  if (usuarioId === personagem.donoId) return;

  const ultima = await ctx.db
    .query("mudancasDoMestre")
    .withIndex("por_personagem", (q) => q.eq("personagemId", personagem._id))
    .order("desc")
    .first();
  const agora = Date.now();
  const seguida =
    ultima?.campo === campo && ultima.para === de && agora - ultima.quando < UM_MINUTO;
  const mesmoSentido =
    seguida && (Number(ultima.para) - Number(ultima.de)) * (Number(para) - Number(de)) > 0;
  if (mesmoSentido) {
    await ctx.db.patch("mudancasDoMestre", ultima._id, { para, quando: agora });
    return;
  }
  await ctx.db.insert("mudancasDoMestre", {
    personagemId: personagem._id,
    campo,
    de,
    para,
    quando: agora,
  });
}

export const ver = query({
  args: { personagemId: v.string() },
  handler: async (ctx, { personagemId }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const usuarioId = await exigirUsuario(ctx);
    const campanha =
      personagem.campanhaId && (await ctx.db.get("campanhas", personagem.campanhaId));
    const dono = await ctx.db.get("users", personagem.donoId);
    return {
      personagem,
      visaoDoMestre: personagem.donoId !== usuarioId,
      jogador: dono?.nome ?? "",
      campanha: campanha ? { id: campanha._id, nome: campanha.nome } : null,
      itens: await itensDe(ctx, personagem._id),
      magias: await ctx.db
        .query("magiasDoPersonagem")
        .withIndex("por_personagem", (q) => q.eq("personagemId", personagem._id))
        .take(500),
      mudancas: await ctx.db
        .query("mudancasDoMestre")
        .withIndex("por_personagem", (q) => q.eq("personagemId", personagem._id))
        .order("desc")
        .take(20),
    };
  },
});

export const mudarVida = mutation({
  args: {
    personagemId: v.id("personagens"),
    acao: v.union(v.literal("dano"), v.literal("cura"), v.literal("temporarios")),
    quantidade: v.number(),
  },
  handler: async (ctx, { personagemId, acao, quantidade }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const minimo = acao === "temporarios" ? 0 : 1;
    if (!Number.isInteger(quantidade) || quantidade < minimo || quantidade > 999) {
      throw new ConvexError("Use um número inteiro, de 1 a 999.");
    }
    const maximo = await pvMaximoDe(ctx, personagem);
    const pv = Math.min(personagem.pvAtual ?? maximo, maximo);
    const temporarios = personagem.pvTemporario ?? 0;
    let novoPv = pv;
    let novosTemporarios = temporarios;

    if (acao === "dano") {
      const absorvido = Math.min(temporarios, quantidade);
      novosTemporarios = temporarios - absorvido;
      novoPv = Math.max(0, pv - (quantidade - absorvido));
    } else if (acao === "cura") {
      novoPv = Math.min(maximo, pv + quantidade);
    } else {
      // Não se somam: fica o maior valor. Zero tira todos.
      if (quantidade > 0 && quantidade < temporarios) {
        throw new ConvexError(
          `Você já tem ${temporarios} temporários, e fica o maior valor. Para tirar todos, use 0.`,
        );
      }
      novosTemporarios = quantidade;
    }

    await ctx.db.patch("personagens", personagem._id, {
      pvAtual: novoPv,
      pvTemporario: novosTemporarios,
    });
    await anotarMudanca(ctx, personagem, "Pontos de vida", String(pv), String(novoPv));
    await anotarMudanca(
      ctx,
      personagem,
      "PV temporários",
      String(temporarios),
      String(novosTemporarios),
    );
  },
});

/** Passa a usar ou guarda uma arma, uma armadura ou um escudo. */
export const usarItem = mutation({
  args: {
    itemId: v.id("itensDoPersonagem"),
    quantas: v.number(),
    // Guarda antes o que estiver ocupando as mãos.
    guardarOResto: v.optional(v.boolean()),
  },
  handler: async (ctx, { itemId, quantas, guardarOResto }) => {
    const guardado = await ctx.db.get("itensDoPersonagem", itemId);
    // Só depois de saber de quem é, para não revelar que o item existe.
    const personagem = await exigirPronta(ctx, guardado?.personagemId ?? "");
    if (!guardado) throw new ConvexError("Este item não está mais na ficha.");

    const catalogo = await catalogoDoPersonagem(ctx, personagem);
    const todos = await itensDe(ctx, personagem._id);
    const linhas = [];
    for (const linha of todos) {
      if (linha.emUso || linha._id === itemId) {
        linhas.push({ linha, item: await catalogo.lerItem(linha.item) });
      }
    }
    const este = linhas.find(({ linha }) => linha._id === itemId)!;
    const tipo = tipoDoItem(este.item);
    const nome = este.item?.nome ?? "Este item";
    if (tipo === "outro") throw new ConvexError(`${nome} não se veste nem se empunha.`);
    const limite = tipo === "arma" ? Math.min(2, guardado.quantidade) : 1;
    if (!Number.isInteger(quantas) || quantas < 0 || quantas > limite) {
      throw new ConvexError(`Você não tem ${nome} suficiente para isso.`);
    }

    const guardar = async (linha: Doc<"itensDoPersonagem">, outroNome: string) => {
      await ctx.db.patch("itensDoPersonagem", linha._id, { emUso: false, naMao: undefined });
      await anotarMudanca(ctx, personagem, outroNome, "em uso", "guardado");
    };

    const outros = linhas.filter(({ linha }) => linha._id !== itemId && linha.emUso);
    if (quantas > 0 && tipo === "armadura") {
      // Vestir uma armadura guarda a outra.
      for (const { linha, item } of outros) {
        if (item && tipoDoItem(item) === "armadura") await guardar(linha, item.nome);
      }
    }
    const precisa = maosDoItem(este.item) * quantas;
    if (precisa > 0) {
      const ocupando = outros.filter(({ item }) => maosDoItem(item) > 0);
      const ocupadas = ocupando.reduce(
        (n, { linha, item }) => n + maosDoItem(item) * emUsoDe(linha),
        0,
      );
      const doisEscudos =
        tipo === "escudo" && ocupando.some(({ item }) => tipoDoItem(item) === "escudo");
      if (precisa > 2) throw new ConvexError(`${nome} já ocupa as duas mãos.`);
      if (precisa + ocupadas > 2 || doisEscudos) {
        if (!guardarOResto) {
          const nomes = ocupando.map(({ linha, item }) =>
            emUsoDe(linha) > 1 ? `${emUsoDe(linha)}× ${item!.nome}` : item!.nome,
          );
          throw new ConvexError(
            doisEscudos
              ? "Só um escudo por vez soma na CA."
              : `Faltam mãos: ${nome} ocupa ${precisa === 2 ? "as duas" : "uma"}, e você já segura ${juntar(nomes)}.`,
          );
        }
        const [{ linha, item }] = ocupando;
        if (ocupando.length === 1 && emUsoDe(linha) === 2 && precisa === 1) {
          // Duas adagas nas mãos: basta guardar uma.
          await ctx.db.patch("itensDoPersonagem", linha._id, { naMao: undefined });
          await anotarMudanca(ctx, personagem, item!.nome, "um em cada mão", "em uso");
        } else {
          for (const { linha, item } of ocupando) await guardar(linha, item!.nome);
        }
      }
    }

    await ctx.db.patch("itensDoPersonagem", itemId, {
      emUso: quantas > 0,
      naMao: quantas > 1 ? quantas : undefined,
    });
    const estado = (n: number) => (n === 0 ? "guardado" : n === 1 ? "em uso" : "um em cada mão");
    await anotarMudanca(ctx, personagem, nome, estado(emUsoDe(guardado)), estado(quantas));
  },
});

const prontasNaCampanha = async (ctx: QueryCtx, campanhaId: Id<"campanhas">) =>
  (
    await ctx.db
      .query("personagens")
      .withIndex("por_campanha", (q) => q.eq("campanhaId", campanhaId))
      .take(100)
  ).filter((p) => p.estado === "pronto");

/** Todas as fichas da campanha, só para o mestre. */
export const daCampanha = query({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, { campanhaId }) => {
    const { papel } = await exigirParticipacao(ctx, campanhaId);
    if (papel !== "mestre") throw new ConvexError("Só o mestre vê as fichas do grupo.");
    const lista = [];
    for (const personagem of await prontasNaCampanha(ctx, campanhaId)) {
      const dono = await ctx.db.get("users", personagem.donoId);
      lista.push({
        personagem,
        jogador: dono?.nome ?? "",
        itens: (await itensDe(ctx, personagem._id)).filter((i) => i.emUso),
      });
    }
    return lista;
  },
});

/** O que cada jogador vê dos outros: nenhum número de vida é enviado. */
export const grupo = query({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, { campanhaId }) => {
    const { usuarioId } = await exigirParticipacao(ctx, campanhaId);
    const lista = [];
    for (const personagem of await prontasNaCampanha(ctx, campanhaId)) {
      if (personagem.donoId === usuarioId) continue;
      const ficha = montarFicha(personagem, await catalogoDoPersonagem(ctx, personagem));
      const maximo = ficha.pv ?? 1;
      const pv = Math.min(personagem.pvAtual ?? maximo, maximo);
      const estado: "bem" | "ferido" | "caido" =
        pv === 0 ? "caido" : pv * 2 <= maximo ? "ferido" : "bem";
      lista.push({
        id: personagem._id,
        nome: personagem.nome,
        raca: ficha.raca?.nome ?? "",
        classe: ficha.classe?.nome ?? "",
        nivel: personagem.nivel,
        estado,
      });
    }
    return lista;
  },
});
