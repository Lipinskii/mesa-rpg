/** O que as funções do combate e da ficha usam. Aqui não há nada que a tela possa chamar. */
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { companheirosDe, lerCompanheiro } from "./apoioDosCompanheiros";
import { ageJunto } from "./regras/companheiros";
import { modificador } from "./regras/criaturas";
import { MAXIMO_DE_COMBATENTES, ordemDoCombate, vezSeguinte } from "./regras/combate";
import { RODADAS_DA_FURIA, estaMorto } from "./regras/estados";

export const combateDa = (ctx: QueryCtx, campanhaId: Id<"campanhas">) =>
  ctx.db
    .query("combates")
    .withIndex("por_campanha", (q) => q.eq("campanhaId", campanhaId))
    .first();

/** Com o que fica na ficha: se morreu, e os números e o dono de um aliado. */
export async function combatentesDe(ctx: QueryCtx, combateId: Id<"combates">) {
  const linhas = await ctx.db
    .query("combatentes")
    .withIndex("por_combate", (q) => q.eq("combateId", combateId))
    .take(MAXIMO_DE_COMBATENTES);
  return await Promise.all(
    linhas.map(async (c) => {
      const ficha = c.personagemId && (await ctx.db.get("personagens", c.personagemId));
      const comum = { ...c, usuarioId: ficha?.donoId, donoNome: undefined, fonte: undefined, nivelDoDono: undefined };
      if (!c.companheiroId || !c.donoId) {
        return { ...comum, morto: !!ficha && estaMorto(ficha.pvAtual ?? 1, ficha.morte) };
      }
      const dono = await ctx.db.get("personagens", c.donoId);
      const companheiro = await ctx.db.get("companheiros", c.companheiroId);
      if (!dono || !companheiro) return { ...comum, morto: false, pv: 0 };
      const { pv, pvMaximo, criatura } = await lerCompanheiro(ctx, companheiro, dono);
      return {
        ...c, pv, pvMaximo, morto: false,
        ca: criatura?.ca,
        nome: companheiro.nome,
        criatura: companheiro.criatura,
        condicoes: companheiro.condicoes,
        usuarioId: dono.donoId,
        donoNome: dono.nome,
        fonte: companheiro.fonte,
        nivelDoDono: dono.nivel,
      };
    }),
  );
}

/** Quando cai inconsciente. */
export async function acabarFuria(ctx: MutationCtx, personagemId: Id<"personagens">) {
  const linhas = await ctx.db
    .query("combatentes")
    .withIndex("por_personagem", (q) => q.eq("personagemId", personagemId))
    .take(10);
  for (const c of linhas) {
    if (c.furia !== undefined) await ctx.db.patch("combatentes", c._id, { furia: undefined });
  }
}

const VEZES_PARA_VOLTAR = 30;

/** Quem termina o turno passa a ser conhecido, e o escondido se revela por ter agido. */
export async function avancar(
  ctx: MutationCtx,
  combate: Doc<"combates">,
  { sem, semRevelar }: { sem?: Id<"combatentes">; semRevelar?: boolean } = {},
) {
  const combatentes = (await combatentesDe(ctx, combate._id)).filter((c) => c._id !== sem);
  const ordem = ordemDoCombate(combatentes);
  const destino = vezSeguinte(ordem, combate);
  const posicao = ordem.findIndex((t) => t.grupo === destino.vez);
  for (const [i, turno] of ordem.entries()) {
    const terminou = turno.grupo === combate.vez;
    // Quem foi pulado por estar caído não volta para esta rodada se for curado.
    const pulado = destino.rodada > combate.rodada || i < posicao;
    if (!terminou && !pulado) continue;
    for (const c of turno.membros) {
      if (!terminou && c.agiuNa === combate.rodada) continue;
      await ctx.db.patch("combatentes", c._id, {
        agiuNa: combate.rodada,
        ...(terminou && !(c.escondido && semRevelar) && { apareceu: true, escondido: false }),
      });
    }
  }
  for (const c of combatentes) {
    if (c.tipo === "inimigo") continue;
    if (c.grupo === destino.vez) {
      await ctx.db.patch("combatentes", c._id, {
        usou: undefined,
        ...(c.furia !== undefined &&
          destino.rodada - c.furia >= RODADAS_DA_FURIA && { furia: undefined }),
        ...(c.grupo === combate.vez && { plano: undefined }),
      });
    } else if (c.grupo === combate.vez) {
      // O turno acabou. Só a reação gasta continua valendo, até o próximo começar.
      const reacao = c.usou?.reacao;
      await ctx.db.patch("combatentes", c._id, { plano: undefined, usou: reacao && { reacao } });
    }
  }
  const anteriores = combate.anteriores ?? [];
  if (combate.vez !== undefined) anteriores.push({ vez: combate.vez, rodada: combate.rodada });
  await ctx.db.patch("combates", combate._id, {
    vez: posicao < 0 ? undefined : destino.vez,
    rodada: destino.rodada,
    anteriores: anteriores.slice(-VEZES_PARA_VOLTAR),
  });
}

/** Tira do combate. Se era a vez dele, a vez passa antes. */
export async function tirar(ctx: MutationCtx, combatente: Doc<"combatentes">) {
  const combate = await ctx.db.get("combates", combatente.combateId);
  if (combate?.estado === "rodando" && combate.vez === combatente.grupo) {
    const grupo = (await combatentesDe(ctx, combate._id)).filter((c) => c.grupo === combate.vez);
    if (grupo.length === 1) await avancar(ctx, combate, { sem: combatente._id });
  }
  await ctx.db.delete("combatentes", combatente._id);
}

/** Para quando a ficha sai da campanha ou é apagada. */
export async function tirarPersonagem(ctx: MutationCtx, personagemId: Id<"personagens">) {
  const linhas = await ctx.db
    .query("combatentes")
    .withIndex("por_personagem", (q) => q.eq("personagemId", personagemId))
    .take(10);
  for (const linha of linhas) await tirar(ctx, linha);
  for (const c of await companheirosDe(ctx, personagemId)) await tirarCompanheiro(ctx, c._id);
}

export async function tirarCompanheiro(ctx: MutationCtx, companheiroId: Id<"companheiros">) {
  const linhas = await ctx.db
    .query("combatentes")
    .withIndex("por_companheiro", (q) => q.eq("companheiroId", companheiroId))
    .take(10);
  for (const linha of linhas) await tirar(ctx, linha);
}

/**
 * Põe os companheiros no combate em que o dono está. Sem lista, todos os que podem lutar.
 * Quem age junto entra no turno do dono; os convocados formam um grupo; os outros têm vez própria.
 */
export async function porNoCombate(ctx: MutationCtx, dono: Doc<"personagens">, quais?: Id<"companheiros">[]) {
  const combate = dono.campanhaId && (await combateDa(ctx, dono.campanhaId));
  if (!combate) return;
  const combatentes = await combatentesDe(ctx, combate._id);
  const doDono = combatentes.find((c) => c.personagemId === dono._id);
  if (!doDono) return;
  let { proximoGrupo } = combate;
  let cabem = MAXIMO_DE_COMBATENTES - combatentes.length;
  let convocados = combatentes.find((c) => c.donoId === dono._id && c.fonte === "convocado");
  for (const c of await companheirosDe(ctx, dono._id)) {
    if (c.fora || cabem <= 0 || (quais && !quais.includes(c._id))) continue;
    if (combatentes.some((x) => x.companheiroId === c._id)) continue;
    const { pv, criatura } = await lerCompanheiro(ctx, c, dono);
    if (pv === 0 && !quais) continue;
    const com = ageJunto(c.fonte) ? doDono : c.fonte === "convocado" ? convocados : undefined;
    const novo = {
      combateId: combate._id,
      tipo: "aliado" as const,
      nome: c.nome,
      companheiroId: c._id,
      donoId: dono._id,
      bonus: com?.bonus ?? (criatura ? modificador(criatura.atributos.destreza) : 0),
      grupo: com?.grupo ?? proximoGrupo++,
      iniciativa: com?.iniciativa,
      agiuNa: com?.agiuNa,
      apareceu: com?.apareceu,
    };
    const id = await ctx.db.insert("combatentes", novo);
    if (c.fonte === "convocado") {
      convocados ??= { ...novo, _id: id, _creationTime: 0 } as unknown as typeof convocados;
    }
    cabem--;
  }
  await ctx.db.patch("combates", combate._id, { proximoGrupo });
}

/**
 * Os convocados somem quando a concentração na magia deles acaba. "recomecou" é para
 * quem conjurou de novo: aí saem até os da mesma magia.
 */
export async function soltarConvocados(
  ctx: MutationCtx,
  personagemId: Id<"personagens">,
  { recomecou = false } = {},
) {
  const personagem = await ctx.db.get("personagens", personagemId);
  for (const c of await companheirosDe(ctx, personagemId)) {
    if (c.fonte !== "convocado") continue;
    if (!recomecou && c.magia === personagem?.concentracao?.magia) continue;
    await tirarCompanheiro(ctx, c._id);
    await ctx.db.delete("companheiros", c._id);
  }
}
