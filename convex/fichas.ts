import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import { anotarMudanca, exigirPronta, habilidadesDe, itensDe, magiasDe, pvMaximoDe } from "./apoio";
import { acabarFuria, soltarConvocados } from "./apoioDoCombate";
import { catalogoDoPersonagem } from "./catalogo";
import { exigirParticipacao, exigirUsuario } from "./permissoes";
import { estadoDe } from "./regras/combate";
import { estaMorto, morteDepoisDoDano, somarGolpe } from "./regras/estados";
import { danoNaForma, vidaDeAgora } from "./regras/formas";
import { montarFicha } from "./regras/ficha";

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
      // Vale também para o mestre que joga com uma ficha dele na própria campanha.
      ehMestre: campanha?.mestreId === usuarioId,
      jogador: dono?.nome ?? "",
      campanha: campanha ? { id: campanha._id, nome: campanha.nome } : null,
      itens: await itensDe(ctx, personagem._id),
      magias: await magiasDe(ctx, personagem._id),
      habilidades: await habilidadesDe(ctx, personagem._id),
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
    let { morte, concentracao, forma } = personagem;
    const antes = forma;

    if (acao === "dano") {
      const absorvido = Math.min(temporarios, quantidade);
      novosTemporarios = temporarios - absorvido;
      let sobra = quantidade - absorvido;
      if (forma) ({ forma, sobra } = danoNaForma(forma, sobra));
      novoPv = Math.max(0, pv - sobra);
      morte = morteDepoisDoDano(pv, maximo, sobra, morte);
      if (novoPv === 0) concentracao = undefined;
      else if (concentracao) {
        const golpes = somarGolpe(concentracao.golpes, quantidade, Date.now(), quantidade === 1);
        concentracao = { ...concentracao, golpes };
      }
    } else if (acao === "cura") {
      if (estaMorto(pv, morte)) {
        throw new ConvexError(`${personagem.nome} morreu: a cura não funciona. Se voltou à vida, marque isso na ficha.`);
      }
      if (forma) forma = { ...forma, pv: Math.min(forma.maximo, forma.pv + quantidade) };
      else {
        novoPv = Math.min(maximo, pv + quantidade);
        morte = undefined;
      }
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
      morte,
      concentracao,
      forma,
    });
    if (novoPv === 0) {
      await acabarFuria(ctx, personagem._id);
      await soltarConvocados(ctx, personagem._id);
    }
    if (antes) {
      await anotarMudanca(ctx, personagem, `PV de ${antes.nome}`, String(antes.pv), String(forma?.pv ?? 0));
    }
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
      const poderes = [
        ...(await magiasDe(ctx, personagem._id)),
        ...(await habilidadesDe(ctx, personagem._id)),
      ];
      lista.push({
        temAjuste: (personagem.ajustes ?? []).length > 0,
        foraDasRegras: poderes.some((p) => p.foraDasRegras),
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
      const vida = vidaDeAgora(personagem, maximo);
      const estado = estaMorto(vida.pv, personagem.morte)
        ? "morto" as const
        : estadoDe(vida.pv, vida.maximo);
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
