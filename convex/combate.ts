import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { avancar, combateDa, combatentesDe, porNoCombate, soltarConvocados, tirar } from "./apoioDoCombate";
import { companheirosDe } from "./apoioDosCompanheiros";
import { catalogoDoPersonagem } from "./catalogo";
import { lerCriatura } from "./criaturas";
import { vGasto } from "./dados/combate";
import { assumirForma } from "./formas";
import { gastarCargas } from "./mochila";
import { exigirDono, exigirParticipacao } from "./permissoes";
import { gastar, gastarEspaco } from "./poderes";
import { somarAjustes } from "./regras/ajustes";
import {
  ACABOU_DE_MUDAR,
  MAXIMO_DE_COMBATENTES,
  conhecido,
  estadoDe,
  nomeDoTurno,
  nomesDoGrupo,
  ordemDoCombate,
  primeiraVez,
  vezSeguinte,
} from "./regras/combate";
import { modificador } from "./regras/criaturas";
import { CONDICOES, condicoesDe, estaMorto, mudarNaLista, oQueImpede } from "./regras/estados";
import { vidaDeAgora } from "./regras/formas";
import { montarFicha } from "./regras/ficha";
import { SURTO_DE_ACAO, magiaImpedida } from "./regras/opcoes";

const ACABOU = "Este combate já terminou.";

const inteiro = (n: number, de: number, ate: number) => Number.isInteger(n) && n >= de && n <= ate;

async function exigirCombate(ctx: QueryCtx, combateId: Id<"combates">) {
  const combate = await ctx.db.get("combates", combateId);
  if (!combate) throw new ConvexError(ACABOU);
  const { papel, usuarioId } = await exigirParticipacao(ctx, combate.campanhaId);
  return { combate, papel, usuarioId };
}

async function exigirMestre(ctx: QueryCtx, combateId: Id<"combates">) {
  const { combate, papel } = await exigirCombate(ctx, combateId);
  if (papel !== "mestre") throw new ConvexError("Só o mestre pode fazer isso.");
  return combate;
}

async function exigirCombatente(ctx: QueryCtx, id: Id<"combatentes">) {
  const combatente = await ctx.db.get("combatentes", id);
  if (!combatente) throw new ConvexError("Ele não está mais no combate.");
  return combatente;
}

const fichasDa = async (ctx: QueryCtx, campanhaId: Id<"campanhas">) =>
  (
    await ctx.db
      .query("personagens")
      .withIndex("por_campanha", (q) => q.eq("campanhaId", campanhaId))
      .take(MAXIMO_DE_COMBATENTES)
  ).filter((p) => p.estado === "pronto");

async function fichaDe(ctx: QueryCtx, personagem: Doc<"personagens">) {
  const ficha = montarFicha(personagem, await catalogoDoPersonagem(ctx, personagem));
  const maximo = ficha.pv ?? 1;
  const { pv, maximo: total } = vidaDeAgora(personagem, maximo);
  const animal = personagem.forma &&
    (await lerCriatura(ctx, personagem.campanhaId, personagem.forma.criatura));
  const daForma = animal ? modificador(animal.atributos.destreza) - ficha.mod("destreza") : 0;
  return {
    bonus: ficha.iniciativa + somarAjustes(personagem.ajustes, "iniciativa") + daForma,
    estado: estaMorto(pv, personagem.morte) ? "morto" as const : estadoDe(pv, total),
  };
}

async function incluirPersonagem(
  ctx: MutationCtx,
  combateId: Id<"combates">,
  grupo: number,
  personagem: Doc<"personagens">,
) {
  await ctx.db.insert("combatentes", {
    combateId,
    tipo: "personagem",
    nome: personagem.nome,
    personagemId: personagem._id,
    bonus: (await fichaDe(ctx, personagem)).bonus,
    grupo,
  });
}

/** Abre a preparação, já com todas as fichas prontas da campanha. */
export const comecar = mutation({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, { campanhaId }) => {
    const { papel } = await exigirParticipacao(ctx, campanhaId);
    if (papel !== "mestre") throw new ConvexError("Só o mestre pode fazer isso.");
    if ((await ctx.db.get("campanhas", campanhaId))?.encerrada) {
      throw new ConvexError("Esta campanha está encerrada. Reabra para começar um combate.");
    }
    if (await combateDa(ctx, campanhaId)) return;
    const fichas = await fichasDa(ctx, campanhaId);
    const combateId = await ctx.db.insert("combates", {
      campanhaId,
      estado: "preparando",
      rodada: 0,
      proximoGrupo: fichas.length,
    });
    for (const [grupo, ficha] of fichas.entries()) {
      await incluirPersonagem(ctx, combateId, grupo, ficha);
    }
    for (const ficha of fichas) await porNoCombate(ctx, ficha);
  },
});

/** Para quem chegou depois, ou tinha sido tirado. */
export const trazer = mutation({
  args: { combateId: v.id("combates"), personagemId: v.id("personagens") },
  handler: async (ctx, { combateId, personagemId }) => {
    const combate = await exigirMestre(ctx, combateId);
    const personagem = await ctx.db.get("personagens", personagemId);
    if (personagem?.campanhaId !== combate.campanhaId || personagem.estado !== "pronto") {
      throw new ConvexError("Esta ficha não está mais na campanha.");
    }
    const combatentes = await combatentesDe(ctx, combateId);
    if (combatentes.some((c) => c.personagemId === personagemId)) return;
    if (combatentes.length >= MAXIMO_DE_COMBATENTES) throw new ConvexError("O combate está cheio.");
    await incluirPersonagem(ctx, combateId, combate.proximoGrupo, personagem);
    await ctx.db.patch("combates", combateId, { proximoGrupo: combate.proximoGrupo + 1 });
    await porNoCombate(ctx, personagem);
  },
});

export const adicionarInimigos = mutation({
  args: {
    combateId: v.id("combates"),
    nome: v.string(),
    quantidade: v.number(),
    pv: v.number(),
    ca: v.optional(v.number()),
    iniciativa: v.optional(v.number()),
    criatura: v.optional(v.string()),
    juntos: v.boolean(),
    escondido: v.boolean(),
  },
  handler: async (ctx, { combateId, quantidade, pv, ca, iniciativa, criatura, juntos, escondido, ...args }) => {
    const combate = await exigirMestre(ctx, combateId);
    const nome = args.nome.trim().replace(/\s+/g, " ");
    if (nome === "" || nome.length > 40) throw new ConvexError("Dê um nome de até 40 letras.");
    if (!inteiro(quantidade, 1, 20)) throw new ConvexError("A quantidade vai de 1 a 20.");
    if (!inteiro(pv, 1, 9999)) throw new ConvexError("Os pontos de vida vão de 1 a 9999.");
    if (ca !== undefined && !inteiro(ca, 1, 99)) throw new ConvexError("A CA vai de 1 a 99.");
    if (iniciativa !== undefined && !inteiro(iniciativa, -20, 99)) {
      throw new ConvexError("A iniciativa vai de −20 a 99.");
    }
    const combatentes = await combatentesDe(ctx, combateId);
    if (combatentes.length + quantidade > MAXIMO_DE_COMBATENTES) {
      throw new ConvexError("O combate está cheio.");
    }
    const daLista = criatura && (await lerCriatura(ctx, combate.campanhaId, criatura));
    if (criatura && !daLista) throw new ConvexError("Esta criatura não está mais no catálogo.");
    const nomes = nomesDoGrupo(nome, quantidade, combatentes.map((c) => c.nome));
    // Quem chega com um número que já passou espera a próxima rodada.
    const atual = combatentes.find((c) => c.grupo === combate.vez)?.iniciativa;
    const jaPassou = atual !== undefined && iniciativa !== undefined && iniciativa > atual;
    for (const [i, nomeDele] of nomes.entries()) {
      await ctx.db.insert("combatentes", {
        combateId,
        tipo: "inimigo",
        nome: nomeDele,
        iniciativa,
        bonus: daLista ? modificador(daLista.atributos.destreza) : 0,
        criatura,
        grupo: combate.proximoGrupo + (juntos ? 0 : i),
        pv,
        pvMaximo: pv,
        ca,
        escondido,
        agiuNa: jaPassou ? combate.rodada : undefined,
      });
    }
    await ctx.db.patch("combates", combateId, {
      proximoGrupo: combate.proximoGrupo + (juntos ? 1 : quantidade),
    });
  },
});

/** O jogador digita o que saiu no d20, dele ou do companheiro. O bônus vem da ficha. */
export const rolar = mutation({
  args: { combatenteId: v.id("combatentes"), d20: v.number() },
  handler: async (ctx, { combatenteId, d20 }) => {
    const combatente = await exigirCombatente(ctx, combatenteId);
    const dono = combatente.personagemId ?? combatente.donoId;
    if (!dono) throw new ConvexError("Só o mestre pode fazer isso.");
    const personagem = await exigirDono(ctx, dono);
    const combate = await ctx.db.get("combates", combatente.combateId);
    if (!combate) throw new ConvexError(ACABOU);
    if (!inteiro(d20, 1, 20)) throw new ConvexError("Digite o que saiu no d20, de 1 a 20.");
    if (combate.estado === "rodando" && combatente.iniciativa !== undefined) {
      throw new ConvexError("O combate já começou. Para mudar, peça ao mestre.");
    }
    const bonus = combatente.companheiroId ? combatente.bonus : (await fichaDe(ctx, personagem)).bonus;
    for (const c of await combatentesDe(ctx, combate._id)) {
      if (c.grupo === combatente.grupo) {
        await ctx.db.patch("combatentes", c._id, { iniciativa: d20 + bonus, bonus });
      }
    }
  },
});

/** O mestre escreve o total, para um inimigo ou para corrigir alguém. Vale para o grupo. */
export const definirIniciativa = mutation({
  args: { combatenteId: v.id("combatentes"), total: v.number() },
  handler: async (ctx, { combatenteId, total }) => {
    const { combateId, grupo } = await exigirCombatente(ctx, combatenteId);
    await exigirMestre(ctx, combateId);
    if (!inteiro(total, -20, 99)) throw new ConvexError("A iniciativa vai de −20 a 99.");
    for (const c of await combatentesDe(ctx, combateId)) {
      if (c.grupo === grupo) await ctx.db.patch("combatentes", c._id, { iniciativa: total });
    }
  },
});

export const iniciar = mutation({
  args: { combateId: v.id("combates") },
  handler: async (ctx, { combateId }) => {
    const combate = await exigirMestre(ctx, combateId);
    if (combate.estado === "rodando") return;
    const vez = primeiraVez(ordemDoCombate(await combatentesDe(ctx, combateId)));
    if (vez === undefined) throw new ConvexError("Ninguém tem iniciativa ainda.");
    await ctx.db.patch("combates", combateId, { estado: "rodando", rodada: 1, vez });
  },
});

const naVez = { combateId: v.id("combates"), vez: v.optional(v.number()), rodada: v.number() };

/** Quem está agindo ou o mestre. "vez" e "rodada" evitam que um toque duplo pule alguém. */
export const passar = mutation({
  args: { ...naVez, semRevelar: v.optional(v.boolean()) },
  handler: async (ctx, { combateId, vez, rodada, semRevelar }) => {
    const { combate, papel, usuarioId } = await exigirCombate(ctx, combateId);
    if (combate.estado !== "rodando") throw new ConvexError("O combate ainda não começou.");
    if (combate.vez !== vez || combate.rodada !== rodada) throw new ConvexError(ACABOU_DE_MUDAR);
    if (papel !== "mestre") {
      const daVez = (await combatentesDe(ctx, combateId)).filter((c) => c.grupo === vez);
      if (!daVez.some((c) => c.usuarioId === usuarioId)) throw new ConvexError("Não é a sua vez.");
    }
    await avancar(ctx, combate, { semRevelar });
  },
});

export const voltar = mutation({
  args: naVez,
  handler: async (ctx, { combateId, vez, rodada }) => {
    const combate = await exigirMestre(ctx, combateId);
    if (combate.vez !== vez || combate.rodada !== rodada) throw new ConvexError(ACABOU_DE_MUDAR);
    const combatentes = await combatentesDe(ctx, combateId);
    const anteriores = (combate.anteriores ?? []).filter((a) =>
      combatentes.some((c) => c.grupo === a.vez),
    );
    const destino = anteriores.pop();
    if (!destino) throw new ConvexError("Esta é a primeira vez do combate.");
    for (const c of combatentes) {
      if (c.grupo === destino.vez) {
        await ctx.db.patch("combatentes", c._id, { agiuNa: destino.rodada - 1 });
      }
    }
    await ctx.db.patch("combates", combateId, { ...destino, anteriores });
  },
});

export const mudarVida = mutation({
  args: {
    combatenteId: v.id("combatentes"),
    acao: v.union(v.literal("dano"), v.literal("cura")),
    quantidade: v.number(),
  },
  handler: async (ctx, { combatenteId, acao, quantidade }) => {
    const c = await exigirCombatente(ctx, combatenteId);
    await exigirMestre(ctx, c.combateId);
    if (c.tipo !== "inimigo") throw new ConvexError("O PV do personagem fica na ficha dele.");
    if (!inteiro(quantidade, 1, 9999)) throw new ConvexError("Use um número inteiro, de 1 a 9999.");
    const maximo = c.pvMaximo ?? 1;
    const pv = (c.pv ?? maximo) + (acao === "dano" ? -quantidade : quantidade);
    await ctx.db.patch("combatentes", combatenteId, { pv: Math.max(0, Math.min(maximo, pv)) });
  },
});

export const mudarCondicao = mutation({
  args: { combatenteId: v.id("combatentes"), condicao: v.string(), tem: v.boolean() },
  handler: async (ctx, { combatenteId, condicao, tem }) => {
    const c = await exigirCombatente(ctx, combatenteId);
    await exigirMestre(ctx, c.combateId);
    if (c.tipo !== "inimigo") throw new ConvexError("As condições do personagem ficam na ficha dele.");
    if (!CONDICOES.some((x) => x.chave === condicao)) throw new ConvexError("Esta condição não existe.");
    await ctx.db.patch("combatentes", combatenteId, {
      condicoes: mudarNaLista(c.condicoes, condicao, tem),
    });
  },
});

/** Revelar com o combate rodando já põe o inimigo na lista dos jogadores. */
export const esconder = mutation({
  args: { combatenteId: v.id("combatentes"), escondido: v.boolean(), grupoTodo: v.boolean() },
  handler: async (ctx, { combatenteId, escondido, grupoTodo }) => {
    const combatente = await exigirCombatente(ctx, combatenteId);
    const combate = await exigirMestre(ctx, combatente.combateId);
    if (combatente.tipo !== "inimigo") throw new ConvexError("Só inimigos podem ser escondidos.");
    for (const c of await combatentesDe(ctx, combate._id)) {
      if (c._id !== combatenteId && !(grupoTodo && c.grupo === combatente.grupo)) continue;
      const apareceu = c.apareceu || (!escondido && combate.estado === "rodando");
      await ctx.db.patch("combatentes", c._id, { escondido, apareceu });
    }
  },
});

/** Cada um passa a ter o próprio turno, com a mesma iniciativa até o mestre mudar. */
export const separar = mutation({
  args: { combateId: v.id("combates"), grupo: v.number() },
  handler: async (ctx, { combateId, grupo }) => {
    const combate = await exigirMestre(ctx, combateId);
    const membros = (await combatentesDe(ctx, combateId)).filter((c) => c.grupo === grupo);
    for (const [i, c] of membros.slice(1).entries()) {
      await ctx.db.patch("combatentes", c._id, { grupo: combate.proximoGrupo + i });
    }
    await ctx.db.patch("combates", combateId, {
      proximoGrupo: combate.proximoGrupo + Math.max(0, membros.length - 1),
    });
  },
});

export const remover = mutation({
  args: { combatenteId: v.id("combatentes") },
  handler: async (ctx, { combatenteId }) => {
    const combatente = await exigirCombatente(ctx, combatenteId);
    await exigirMestre(ctx, combatente.combateId);
    // Quem age junto com o dono sai com ele.
    if (combatente.personagemId) {
      for (const c of await combatentesDe(ctx, combatente.combateId)) {
        if (c.donoId === combatente.personagemId && c.grupo === combatente.grupo) {
          await ctx.db.delete("combatentes", c._id);
        }
      }
    }
    await tirar(ctx, combatente);
  },
});

export const encerrar = mutation({
  args: { combateId: v.id("combates") },
  handler: async (ctx, { combateId }) => {
    await exigirMestre(ctx, combateId);
    for (const c of await combatentesDe(ctx, combateId)) await ctx.db.delete("combatentes", c._id);
    await ctx.db.delete("combates", combateId);
  },
});

async function exigirMeu(ctx: QueryCtx, combatenteId: Id<"combatentes">) {
  const combatente = await exigirCombatente(ctx, combatenteId);
  if (!combatente.personagemId) throw new ConvexError("Só o mestre pode fazer isso.");
  const personagem = await exigirDono(ctx, combatente.personagemId);
  const combate = await ctx.db.get("combates", combatente.combateId);
  if (!combate) throw new ConvexError(ACABOU);
  return { combatente, personagem, combate };
}

const NOME_DO_GASTO = { acao: "a ação", bonus: "a ação bônus", reacao: "a reação", livre: "" };

/** Marca o que o jogador fez e gasta junto o espaço, o uso ou a carga. */
export const usar = mutation({
  args: {
    combatenteId: v.id("combatentes"),
    gasto: vGasto,
    nome: v.string(),
    magiaId: v.optional(v.id("magiasDoPersonagem")),
    circulo: v.optional(v.number()),
    recurso: v.optional(v.string()),
    quantos: v.optional(v.number()),
    itemId: v.optional(v.id("itensDoPersonagem")),
    magia: v.optional(v.number()),
    concentra: v.optional(v.string()),
    furia: v.optional(v.boolean()),
    forma: v.optional(v.string()), // o animal para virar
    voltar: v.optional(v.boolean()), // volta à forma normal
  },
  handler: async (ctx, args) => {
    const { combatenteId, gasto, nome, magiaId, circulo, itemId, magia, concentra, furia, forma, voltar } = args;
    const { combatente, personagem, combate } = await exigirMeu(ctx, combatenteId);
    if (combate.estado !== "rodando") throw new ConvexError("O combate ainda não começou.");
    if ((gasto === "acao" || gasto === "bonus") && combate.vez !== combatente.grupo) {
      throw new ConvexError("Espere a sua vez.");
    }
    if (nome.length > 80) throw new ConvexError("Nome longo demais.");
    const usou = { ...combatente.usou };
    if (gasto !== "livre" && usou[gasto]) {
      throw new ConvexError(`Você já usou ${NOME_DO_GASTO[gasto]}.`);
    }
    const parada = oQueImpede(personagem.condicoes);
    if (parada) throw new ConvexError(`${parada.nome}: não dá para agir nem reagir.`);
    const impedida = magiaImpedida({ gasto, circulo: magia }, usou);
    if (impedida) throw new ConvexError(impedida);
    let { recurso, quantos } = args;
    if (forma) ({ recurso, quantos } = await assumirForma(ctx, personagem, forma));
    if (voltar) await ctx.db.patch("personagens", personagem._id, { forma: undefined });
    if (magiaId && circulo !== undefined) {
      if ((await gastarEspaco(ctx, magiaId, circulo)) !== personagem._id) {
        throw new ConvexError("Esta magia não é desta ficha.");
      }
      recurso = `espaco:${circulo}`;
      quantos = 1;
    } else if (itemId) {
      if ((await gastarCargas(ctx, itemId, -Math.max(1, args.quantos ?? 1))) !== personagem._id) {
        throw new ConvexError("Este item não é desta ficha.");
      }
      quantos = 1;
    } else if (recurso) {
      quantos ??= 1;
      if (!inteiro(quantos, 1, 100)) throw new ConvexError("Use um número inteiro, de 1 a 100.");
      await gastar(ctx, personagem, recurso, quantos);
    }
    if (concentra) {
      const dados = await (await catalogoDoPersonagem(ctx, personagem)).lerMagia(concentra);
      if (!dados?.concentracao) throw new ConvexError("Esta magia não pede concentração.");
      await ctx.db.patch("personagens", personagem._id, {
        concentracao: { magia: concentra, nome: dados.nome, golpes: [] },
      });
      await soltarConvocados(ctx, personagem._id, { recomecou: true });
    }
    // Em fúria não dá para manter uma magia.
    if (furia) {
      await ctx.db.patch("personagens", personagem._id, { concentracao: undefined });
      await soltarConvocados(ctx, personagem._id);
    }
    usou[gasto] = {
      nome, recurso, quantos, itemId, magia, concentra, furia, forma: !!forma || undefined,
      formaAntes: voltar ? personagem.forma : undefined,
    };
    if (recurso === SURTO_DE_ACAO) delete usou.acao;
    await ctx.db.patch("combatentes", combatenteId, { usou, ...(furia && { furia: combate.rodada }) });
  },
});

export const desfazer = mutation({
  args: { combatenteId: v.id("combatentes"), gasto: vGasto },
  handler: async (ctx, { combatenteId, gasto }) => {
    const { combatente, personagem } = await exigirMeu(ctx, combatenteId);
    const feito = combatente.usou?.[gasto];
    if (!feito) return;
    if (feito.forma && !personagem.forma) {
      throw new ConvexError("Você já voltou à sua forma: não dá mais para desfazer.");
    }
    // O item ou a habilidade pode ter saído da ficha: aí só desmarca.
    if (feito.itemId) {
      const item = await ctx.db.get("itensDoPersonagem", feito.itemId);
      if (item && !item.removidoEm) await gastarCargas(ctx, feito.itemId, feito.quantos ?? 1);
    } else if (feito.recurso && (personagem.gastos?.[feito.recurso] ?? 0) > 0) {
      await gastar(ctx, personagem, feito.recurso, -(feito.quantos ?? 1));
    }
    if (feito.concentra && personagem.concentracao?.magia === feito.concentra) {
      await ctx.db.patch("personagens", personagem._id, { concentracao: undefined });
      await soltarConvocados(ctx, personagem._id);
    }
    if (feito.formaAntes && !personagem.forma) {
      await ctx.db.patch("personagens", personagem._id, { forma: feito.formaAntes });
    }
    if (feito.forma) await ctx.db.patch("personagens", personagem._id, { forma: undefined });
    await ctx.db.patch("combatentes", combatenteId, {
      usou: { ...combatente.usou, [gasto]: undefined },
      ...(feito.furia && { furia: undefined }),
    });
  },
});

export const encerrarFuria = mutation({
  args: { combatenteId: v.id("combatentes") },
  handler: async (ctx, { combatenteId }) => {
    await exigirMeu(ctx, combatenteId);
    await ctx.db.patch("combatentes", combatenteId, { furia: undefined });
  },
});

/** A intenção para a próxima vez. Ninguém mais recebe. */
export const planejar = mutation({
  args: { combatenteId: v.id("combatentes"), opcao: v.string(), marcada: v.boolean() },
  handler: async (ctx, { combatenteId, opcao, marcada }) => {
    const { combatente } = await exigirMeu(ctx, combatenteId);
    if (opcao.length > 120) throw new ConvexError("Opção desconhecida.");
    const outras = (combatente.plano ?? []).filter((p) => p !== opcao);
    if (marcada && outras.length >= 8) {
      throw new ConvexError("O plano já tem 8 opções. Tire uma antes.");
    }
    await ctx.db.patch("combatentes", combatenteId, { plano: marcada ? [...outras, opcao] : outras });
  },
});

/** Tudo, só para o mestre. Nulo quando não há combate. */
export const doMestre = query({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, { campanhaId }) => {
    const { papel } = await exigirParticipacao(ctx, campanhaId);
    if (papel !== "mestre") throw new ConvexError("Só o mestre vê isto.");
    const combate = await combateDa(ctx, campanhaId);
    if (!combate) return null;
    // O plano do jogador é só dele.
    const combatentes = (await combatentesDe(ctx, combate._id)).map((c) => ({ ...c, plano: undefined }));
    const noCombate = new Set(combatentes.map((c) => c.personagemId));
    const fora: { personagemId: Id<"personagens">; companheiroId?: Id<"companheiros">; nome: string }[] = [];
    for (const p of await fichasDa(ctx, campanhaId)) {
      if (!noCombate.has(p._id)) {
        fora.push({ personagemId: p._id, nome: p.nome });
        continue;
      }
      for (const c of await companheirosDe(ctx, p._id)) {
        if (c.fora || c.pv === 0 || combatentes.some((x) => x.companheiroId === c._id)) continue;
        fora.push({ personagemId: p._id, companheiroId: c._id, nome: `${c.nome}, de ${p.nome},` });
      }
    }
    return { combate, combatentes, fora };
  },
});

/** O que o jogador pode saber. Nenhum número dos inimigos é enviado. */
export const doJogador = query({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, { campanhaId }) => {
    const { usuarioId } = await exigirParticipacao(ctx, campanhaId);
    const combate = await combateDa(ctx, campanhaId);
    if (!combate) return null;

    const combatentes = [];
    for (const c of await combatentesDe(ctx, combate._id)) {
      const personagem = c.personagemId && (await ctx.db.get("personagens", c.personagemId));
      const ficha = personagem && (await fichaDe(ctx, personagem));
      combatentes.push({
        ...c,
        nome: personagem
          ? personagem.nome + (personagem.forma ? ` (${personagem.forma.nome})` : "")
          : c.nome,
        condicoes: personagem ? personagem.condicoes : c.condicoes,
        meu: c.usuarioId === usuarioId,
        bonus: ficha && c.iniciativa === undefined ? ficha.bonus : c.bonus,
        estado: ficha ? ficha.estado : estadoDe(c.pv ?? 1, c.pvMaximo ?? 1),
      });
    }

    const rodando = combate.estado === "rodando";
    const ordem = ordemDoCombate(combatentes);
    const daVez = ordem.find((t) => t.grupo === combate.vez);
    // Quem está agindo: personagem e aliado aparecem sempre; inimigo, só se já for conhecido.
    const vistos = (daVez?.membros ?? []).filter((c) => c.tipo !== "inimigo" || conhecido(c));
    const depois = rodando && daVez ? vezSeguinte(ordem, combate).vez : undefined;

    return {
      combateId: combate._id,
      estado: combate.estado,
      rodada: combate.rodada,
      /** Nulo é "Vez do mestre". */
      agindo: vistos.length > 0 ? nomeDoTurno(vistos.map((c) => c.nome)) : null,
      meus: combatentes
        .filter((c) => c.meu && c.personagemId)
        .map((c) => ({
          combatenteId: c._id,
          personagemId: c.personagemId!,
          nome: c.nome,
          bonus: c.bonus,
          iniciativa: c.iniciativa ?? null,
          // Só quem está na vez recebe o que precisa para terminar o turno.
          vez: rodando && c.grupo === combate.vez ? combate.vez : null,
          proximo: c.grupo === depois && c.grupo !== combate.vez,
          usou: c.usou ?? {},
          plano: c.plano ?? [],
          furia: c.furia ?? null,
          rolouMorte: c.rolouMorte === combate.rodada,
        })),
      /** Os companheiros de quem está vendo. */
      aliados: combatentes.flatMap((c) =>
        c.meu && c.companheiroId && c.donoId && c.fonte
          ? [{
              combatenteId: c._id,
              companheiroId: c.companheiroId,
              personagemId: c.donoId,
              fonte: c.fonte,
              nome: c.nome,
              grupo: c.grupo,
              bonus: c.bonus,
              iniciativa: c.iniciativa ?? null,
              vez: rodando && c.grupo === combate.vez ? combate.vez : null,
              proximo: c.grupo === depois && c.grupo !== combate.vez,
              usou: c.usou ?? {},
            }]
          : [],
      ),
      lista: rodando
        ? ordem.flatMap((t) =>
            t.membros
              .filter((c) => conhecido(c) || (vistos.includes(c)))
              .map((c) => ({
                id: c._id,
                nome: c.nome,
                meu: c.meu,
                inimigo: c.tipo === "inimigo",
                estado: c.estado,
                condicoes: condicoesDe(c.condicoes).map((x) => x.nome),
                agindo: t === daVez,
              })),
          )
        : [],
    };
  },
});
