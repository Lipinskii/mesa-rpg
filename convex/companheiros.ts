/** Companheiro de patrulha, familiar, montaria, convocados e o que o mestre dá. */
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { anotarMudanca, exigirPronta, habilidadesDe, magiasDe } from "./apoio";
import { combateDa, combatentesDe, porNoCombate, tirarCompanheiro } from "./apoioDoCombate";
import { companheirosDe, lerCompanheiro } from "./apoioDosCompanheiros";
import { catalogoDoPersonagem } from "./catalogo";
import { lerCriatura } from "./criaturas";
import { vFonte } from "./dados/companheiros";
import { exigirUsuario } from "./permissoes";
import { MAXIMO_DE_COMBATENTES, nomesDoGrupo } from "./regras/combate";
import {
  CONVOCAM,
  MAXIMO_DE_COMPANHEIROS,
  MAXIMO_DO_MESTRE,
  motivoDoCompanheiro,
  quantosConvoca,
  some,
} from "./regras/companheiros";
import type { Fonte, OQueOferece } from "./regras/companheiros";
import { CONDICOES, mudarNaLista, oQueImpede } from "./regras/estados";
import { montarFicha } from "./regras/ficha";

const SUMIU = "Este companheiro não está mais na ficha.";

/** O que a classe, as magias e o mestre deixam ter, com o que falta para usar agora. */
async function lerOfertas(ctx: QueryCtx, personagem: Doc<"personagens">) {
  const ficha = montarFicha(personagem, await catalogoDoPersonagem(ctx, personagem));
  const { removidas } = ficha;
  const habilidades = new Set([
    ...ficha.partes.flatMap((p) =>
      p.efeitos.flatMap((e) => (e.tipo === "habilidade" && !removidas.includes(e.habilidade) ? [e.habilidade] : [])),
    ),
    ...(await habilidadesDe(ctx, personagem._id)).map((h) => h.habilidade),
  ]);
  const magias = new Set((await magiasDe(ctx, personagem._id)).map((m) => m.magia));
  const campanha = personagem.campanhaId && (await ctx.db.get("campanhas", personagem.campanhaId));
  const corrente = habilidades.has("pacto-da-corrente");
  const ofertas: (OQueOferece & { espera?: string })[] = [
    ...(habilidades.has("companheiro-de-patrulha") ? [{ fonte: "patrulha" as const }] : []),
    ...(magias.has("convocar-familiar") || corrente ? [{ fonte: "familiar" as const, corrente }] : []),
    ...(magias.has("convocar-montaria") ? [{ fonte: "montaria" as const }] : []),
    ...Object.entries(CONVOCAM).flatMap(([magia, { circulo }]) => {
      const mantendo = personagem.concentracao?.magia === magia;
      if (!mantendo && !magias.has(magia)) return [];
      return [{
        fonte: "convocado" as const,
        magia,
        circulo: Math.max(circulo, ficha.conjuracao?.espacos?.length ?? 0),
        ...(!mantendo && { espera: "Conjure a magia antes. Eles somem quando a concentração acaba." }),
      }];
    }),
    ...(campanha && campanha.mestreId === (await exigirUsuario(ctx)) ? [{ fonte: "mestre" as const }] : []),
  ];
  return {
    ofertas,
    dono: {
      /** Ordens com a ação bônus, se ele não atacar. */
      treinamento: habilidades.has("treinamento-excepcional"),
      doisAtaques: habilidades.has("furia-bestial"),
      compartilha: habilidades.has("compartilhar-magias"),
      ataqueExtra: habilidades.has("ataque-extra"),
      corrente,
    },
  };
}

/** Os da ficha, com os números prontos, e o que dá para ter. */
export const daFicha = query({
  args: { personagemId: v.id("personagens") },
  handler: async (ctx, { personagemId }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const lista = [];
    for (const c of await companheirosDe(ctx, personagemId)) {
      lista.push({ ...c, ...(await lerCompanheiro(ctx, c, personagem)) });
    }
    return { lista, ...(await lerOfertas(ctx, personagem)) };
  },
});

const comOferta = { personagemId: v.id("personagens"), fonte: vFonte, magia: v.optional(v.string()) };

async function exigirOferta(ctx: QueryCtx, personagem: Doc<"personagens">, fonte: Fonte, magia?: string) {
  const { ofertas } = await lerOfertas(ctx, personagem);
  const oferta = ofertas.find((o) => o.fonte === fonte && o.magia === magia);
  if (!oferta) throw new ConvexError("Esta ficha não pode ter este companheiro.");
  return oferta;
}

/** As criaturas que servem. Só o mestre vê as que ele escondeu. */
export const paraEscolher = query({
  args: comOferta,
  handler: async (ctx, { personagemId, fonte, magia }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const oferta = await exigirOferta(ctx, personagem, fonte, magia);
    const achadas = [];
    for (const campanhaId of personagem.campanhaId ? [undefined, personagem.campanhaId] : [undefined]) {
      const linhas = await ctx.db
        .query("criaturas")
        .withIndex("por_chave", (q) => q.eq("campanhaId", campanhaId))
        .take(2000);
      achadas.push(...linhas);
    }
    return achadas
      .filter((c) => !c.arquivado && (fonte === "mestre" || !c.soDoMestre) && !motivoDoCompanheiro(c, oferta))
      .map((c) => ({
        ...c,
        ate: fonte === "convocado" ? quantosConvoca(magia!, c.nd, oferta.circulo!) : 1,
        /** No círculo mais baixo. */
        normal: fonte === "convocado" ? Math.max(1, quantosConvoca(magia!, c.nd, CONVOCAM[magia!].circulo)) : 1,
      }))
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  },
});

const arrumarNome = (texto: string) => {
  const nome = texto.trim().replace(/\s+/g, " ");
  if (nome === "" || nome.length > 30) throw new ConvexError("Dê um nome de até 30 letras.");
  return nome;
};

async function apagarCompanheiro(ctx: MutationCtx, id: Id<"companheiros">) {
  await tirarCompanheiro(ctx, id);
  await ctx.db.delete("companheiros", id);
}

/** Um novo familiar, montaria ou companheiro de patrulha toma o lugar do anterior. */
export const adicionar = mutation({
  args: { ...comOferta, criatura: v.string(), nome: v.string(), quantos: v.number() },
  handler: async (ctx, { personagemId, fonte, magia, criatura: chave, quantos, ...args }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const oferta = await exigirOferta(ctx, personagem, fonte, magia);
    if (oferta.espera) throw new ConvexError(oferta.espera);
    const criatura = await lerCriatura(ctx, personagem.campanhaId, chave);
    if (!criatura || criatura.arquivado || (criatura.soDoMestre && fonte !== "mestre")) {
      throw new ConvexError("Esta criatura não está mais na lista.");
    }
    const motivo = motivoDoCompanheiro(criatura, oferta);
    if (motivo) throw new ConvexError(motivo);
    const nome = arrumarNome(args.nome);

    const todos = await companheirosDe(ctx, personagemId);
    const desta = todos.filter((c) => c.fonte === fonte);
    const ate = fonte === "convocado" ? quantosConvoca(magia!, criatura.nd, oferta.circulo!) : 1;
    if (!Number.isInteger(quantos) || quantos < 1 || quantos > ate) {
      throw new ConvexError(ate === 1 ? "É um de cada vez." : `Com este desafio, são até ${ate}.`);
    }
    if (fonte === "convocado") {
      // Cada um ocupa uma parte da magia: um de oito, ou um de dois.
      let ocupado = quantos / ate;
      for (const c of desta) {
        const nd = (await lerCompanheiro(ctx, c, personagem)).criatura?.nd ?? 0;
        ocupado += 1 / Math.max(1, quantosConvoca(magia!, nd, oferta.circulo!));
      }
      if (ocupado > 1.001) {
        throw new ConvexError(`Com os ${desta.length} que já vieram, passa do que a magia traz. Tire algum antes.`);
      }
    }
    if (fonte === "mestre" && desta.length >= MAXIMO_DO_MESTRE) {
      throw new ConvexError(`São até ${MAXIMO_DO_MESTRE} por ficha. Tire algum antes.`);
    }
    if (todos.length + quantos > MAXIMO_DE_COMPANHEIROS) throw new ConvexError("São companheiros demais.");
    const combate = personagem.campanhaId && (await combateDa(ctx, personagem.campanhaId));
    if (combate && (await combatentesDe(ctx, combate._id)).length + quantos > MAXIMO_DE_COMBATENTES) {
      throw new ConvexError("O combate está cheio.");
    }
    if (fonte !== "convocado" && fonte !== "mestre") {
      for (const antigo of desta) await apagarCompanheiro(ctx, antigo._id);
    }

    const ids = [];
    const ficaram = (await companheirosDe(ctx, personagemId)).map((c) => c.nome);
    for (const nomeDele of nomesDoGrupo(nome, quantos, ficaram)) {
      ids.push(await ctx.db.insert("companheiros", { personagemId, fonte, magia, criatura: chave, nome: nomeDele }));
    }
    await porNoCombate(ctx, personagem, ids);
    await anotarMudanca(ctx, personagem, "Companheiros", "", quantos > 1 ? `${nome}, ${quantos}` : nome);
  },
});

async function exigirCompanheiro(ctx: QueryCtx, id: Id<"companheiros">) {
  const companheiro = await ctx.db.get("companheiros", id);
  if (!companheiro) throw new ConvexError(SUMIU);
  return { companheiro, personagem: await exigirPronta(ctx, companheiro.personagemId) };
}

const um = { companheiroId: v.id("companheiros") };

export const renomear = mutation({
  args: { ...um, nome: v.string() },
  handler: async (ctx, { companheiroId, nome }) => {
    await exigirCompanheiro(ctx, companheiroId);
    await ctx.db.patch("companheiros", companheiroId, { nome: arrumarNome(nome) });
  },
});

export const tirar = mutation({
  args: um,
  handler: async (ctx, { companheiroId }) => {
    const { companheiro, personagem } = await exigirCompanheiro(ctx, companheiroId);
    await apagarCompanheiro(ctx, companheiroId);
    await anotarMudanca(ctx, personagem, "Companheiros", companheiro.nome, "saiu");
  },
});

export const mudarVida = mutation({
  args: { ...um, acao: v.union(v.literal("dano"), v.literal("cura")), quantidade: v.number() },
  handler: async (ctx, { companheiroId, acao, quantidade }) => {
    const { companheiro: c, personagem } = await exigirCompanheiro(ctx, companheiroId);
    if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > 9999) {
      throw new ConvexError("Use um número inteiro, de 1 a 9999.");
    }
    if (c.fora) throw new ConvexError(`${c.nome} não está aqui. Traga de volta antes.`);
    const { pv, pvMaximo } = await lerCompanheiro(ctx, c, personagem);
    const novo = Math.max(0, Math.min(pvMaximo, pv + (acao === "dano" ? -quantidade : quantidade)));
    if (novo === 0 && some(c.fonte)) {
      await tirarCompanheiro(ctx, c._id);
      if (c.fonte === "convocado") await ctx.db.delete("companheiros", c._id);
      else {
        await ctx.db.patch("companheiros", c._id, {
          fora: true, pv: undefined, pvAntes: undefined, condicoes: undefined,
        });
      }
    } else {
      await ctx.db.patch("companheiros", c._id, { pv: novo === pvMaximo ? undefined : novo, pvAntes: undefined });
      // Caído, ele ficou fora quando o combate começou.
      if (pv === 0 && novo > 0) await porNoCombate(ctx, personagem, [c._id]);
    }
    await anotarMudanca(ctx, personagem, `PV de ${c.nome}`, String(pv), String(novo));
  },
});

/** O familiar ou a montaria que tinha sumido, conjurado de novo. */
export const voltar = mutation({
  args: um,
  handler: async (ctx, { companheiroId }) => {
    const { companheiro, personagem } = await exigirCompanheiro(ctx, companheiroId);
    if (!companheiro.fora) return;
    await ctx.db.patch("companheiros", companheiroId, { fora: undefined });
    await porNoCombate(ctx, personagem, [companheiroId]);
  },
});

export const mudarCondicao = mutation({
  args: { ...um, condicao: v.string(), tem: v.boolean() },
  handler: async (ctx, { companheiroId, condicao, tem }) => {
    const { companheiro } = await exigirCompanheiro(ctx, companheiroId);
    if (!CONDICOES.some((x) => x.chave === condicao)) throw new ConvexError("Esta condição não existe.");
    await ctx.db.patch("companheiros", companheiroId, {
      condicoes: mudarNaLista(companheiro.condicoes, condicao, tem),
    });
  },
});

/** O mestre tinha tirado do combate. */
export const trazer = mutation({
  args: um,
  handler: async (ctx, { companheiroId }) => {
    const { personagem } = await exigirCompanheiro(ctx, companheiroId);
    await porNoCombate(ctx, personagem, [companheiroId]);
  },
});

async function exigirAliado(ctx: QueryCtx, combatenteId: Id<"combatentes">) {
  const combatente = await ctx.db.get("combatentes", combatenteId);
  const combate = combatente && (await ctx.db.get("combates", combatente.combateId));
  if (!combate || !combatente.companheiroId) throw new ConvexError("Ele não está mais no combate.");
  const { companheiro } = await exigirCompanheiro(ctx, combatente.companheiroId);
  // Os convocados agem em grupo; os outros, um a um.
  const grupo = (await combatentesDe(ctx, combate._id)).filter((c) =>
    companheiro.fonte === "convocado" ? c.grupo === combatente.grupo : c._id === combatenteId,
  );
  return { combate, combatente, companheiro, grupo };
}

const vAgir = { combatenteId: v.id("combatentes"), gasto: v.union(v.literal("acao"), v.literal("reacao")) };

/** O que ele faz com a ação ou a reação dele. O de patrulha usa a ação do dono. */
export const agir = mutation({
  args: { ...vAgir, nome: v.string() },
  handler: async (ctx, { combatenteId, gasto, nome }) => {
    const { combate, combatente, companheiro, grupo } = await exigirAliado(ctx, combatenteId);
    if (combate.estado !== "rodando") throw new ConvexError("O combate ainda não começou.");
    if (nome.length > 80) throw new ConvexError("Nome longo demais.");
    if (gasto === "acao" && companheiro.fonte === "patrulha") throw new ConvexError("As ordens a ele gastam a sua ação.");
    if (gasto === "acao" && combate.vez !== combatente.grupo) throw new ConvexError("Espere a vez dele.");
    const podem = grupo.filter((c) => (c.pv ?? 1) > 0 && !oQueImpede(c.condicoes) && !c.usou?.[gasto]);
    if (podem.length === 0) {
      throw new ConvexError(grupo.some((c) => c.usou?.[gasto])
        ? `${companheiro.nome} já usou a ${gasto === "acao" ? "ação" : "reação"}.`
        : `${companheiro.nome} não consegue agir agora.`);
    }
    for (const c of podem) {
      await ctx.db.patch("combatentes", c._id, { usou: { ...c.usou, [gasto]: { nome } } });
    }
  },
});

export const desfazer = mutation({
  args: vAgir,
  handler: async (ctx, { combatenteId, gasto }) => {
    const { grupo } = await exigirAliado(ctx, combatenteId);
    for (const c of grupo) {
      await ctx.db.patch("combatentes", c._id, { usou: { ...c.usou, [gasto]: undefined } });
    }
  },
});

