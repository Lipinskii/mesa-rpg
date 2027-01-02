/** Os mapas de combate de cada campanha. O jogador só vê o que está na mesa. */
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { combateDa, combatentesDe } from "./apoioDoCombate";
import { mandouCorrer } from "./regras/companheiros";
import { vCasa, vGrade } from "./dados/mapa";
import { lerCriatura } from "./criaturas";
import { apagarDesenhosDo, temDesenho } from "./desenhos";
import { exigirParticipacao } from "./permissoes";
import { conhecido } from "./regras/combate";
import { estaParado } from "./regras/estados";
import { deslocamentoComExaustao } from "./regras/exaustao";
import {
  BYTES_MAXIMOS,
  MAXIMO_DE_CASAS,
  MAXIMO_DE_MAPAS,
  casaEm,
  casaVale,
  casasDoTamanho,
  centroDa,
  comprimento,
  gradeDe,
  gradeVale,
} from "./regras/mapa";

const MINIATURA_MAXIMA = 30_000;
const MAPAS_LEMBRADOS = 10; // por miniatura
const PASSOS_LEMBRADOS = 30; // em um turno

async function exigirMestre(ctx: QueryCtx, campanhaId: Id<"campanhas">) {
  const { papel } = await exigirParticipacao(ctx, campanhaId);
  if (papel !== "mestre") throw new ConvexError("Só o mestre pode mexer nos mapas.");
}

async function exigirMapa(ctx: QueryCtx, mapaId: Id<"mapas">) {
  const mapa = await ctx.db.get("mapas", mapaId);
  if (!mapa) throw new ConvexError("Este mapa não existe mais.");
  await exigirMestre(ctx, mapa.campanhaId);
  return mapa;
}

const mapasDa = (ctx: QueryCtx, campanhaId: Id<"campanhas">) =>
  ctx.db
    .query("mapas")
    .withIndex("por_campanha", (q) => q.eq("campanhaId", campanhaId))
    .order("desc")
    .take(MAXIMO_DE_MAPAS);

function lerNome(recebido: string) {
  const nome = recebido.trim();
  if (nome === "" || nome.length > 60) throw new ConvexError("Dê ao mapa um nome de até 60 letras.");
  return nome;
}

export const listar = query({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, { campanhaId }) => {
    await exigirMestre(ctx, campanhaId);
    const campanha = await ctx.db.get("campanhas", campanhaId);
    const lista = [];
    for (const { _id, nome, miniatura, largura, altura, grade } of await mapasDa(ctx, campanhaId)) {
      const naMesa = campanha?.mapaNaMesa === _id;
      lista.push({ _id, nome, miniatura, largura, altura, grade, naMesa, desenhado: await temDesenho(ctx, _id) });
    }
    return lista;
  },
});

/** Um mapa com a imagem, para o mestre ajustar o grid. */
export const ver = query({
  args: { mapaId: v.id("mapas") },
  handler: async (ctx, { mapaId }) => {
    const mapa = await ctx.db.get("mapas", mapaId);
    if (!mapa) return null;
    await exigirMestre(ctx, mapa.campanhaId);
    const { _id, nome, largura, altura, grade } = mapa;
    return { _id, nome, largura, altura, grade, url: await ctx.storage.getUrl(mapa.arquivoId) };
  },
});

/** O que a TV e os celulares mostram. */
export const daMesa = query({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, { campanhaId }) => {
    await exigirParticipacao(ctx, campanhaId);
    const campanha = await ctx.db.get("campanhas", campanhaId);
    const mapa = campanha?.mapaNaMesa && (await ctx.db.get("mapas", campanha.mapaNaMesa));
    if (!mapa) return null;
    const { _id, nome, largura, altura, grade } = mapa;
    return { _id, nome, largura, altura, grade, url: await ctx.storage.getUrl(mapa.arquivoId) };
  },
});

/** O endereço para onde a tela manda a imagem, antes de chamar "salvar". */
export const pedirEnvio = mutation({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, { campanhaId }) => {
    await exigirMestre(ctx, campanhaId);
    if ((await mapasDa(ctx, campanhaId)).length >= MAXIMO_DE_MAPAS) {
      throw new ConvexError(`A campanha já tem ${MAXIMO_DE_MAPAS} mapas. Apague um para enviar outro.`);
    }
    return await ctx.storage.generateUploadUrl();
  },
});

/** Devolve null quando o arquivo não serve. Um erro aqui desfaria a limpeza dele. */
export const salvar = mutation({
  args: {
    campanhaId: v.id("campanhas"),
    arquivoId: v.id("_storage"),
    nome: v.string(),
    miniatura: v.string(),
    largura: v.number(),
    altura: v.number(),
  },
  handler: async (ctx, { campanhaId, arquivoId, nome, ...resto }) => {
    await exigirMestre(ctx, campanhaId);
    const usado = await ctx.db
      .query("mapas")
      .withIndex("por_arquivo", (q) => q.eq("arquivoId", arquivoId))
      .first();
    const arquivo = await ctx.db.system.get("_storage", arquivoId);
    if (usado || !arquivo) throw new ConvexError("O envio não terminou. Tente de novo.");
    const medida = (n: number) => Number.isInteger(n) && n > 0 && n <= 10_000;
    const serve =
      /^image\/(webp|jpeg|png)$/.test(arquivo.contentType ?? "") &&
      arquivo.size <= BYTES_MAXIMOS &&
      medida(resto.largura) &&
      medida(resto.altura) &&
      resto.miniatura.length <= MINIATURA_MAXIMA &&
      /^data:image\/(webp|jpeg|png);base64,/.test(resto.miniatura) &&
      (await mapasDa(ctx, campanhaId)).length < MAXIMO_DE_MAPAS;
    if (!serve) {
      await ctx.storage.delete(arquivoId);
      return null;
    }
    const curto = nome.trim().slice(0, 60) || "Mapa";
    return await ctx.db.insert("mapas", { campanhaId, arquivoId, nome: curto, ...resto });
  },
});

/** Sem grade, o mapa fica sem grid. */
export const mudar = mutation({
  args: { mapaId: v.id("mapas"), nome: v.string(), grade: v.optional(vGrade) },
  handler: async (ctx, { mapaId, nome, grade }) => {
    const mapa = await exigirMapa(ctx, mapaId);
    if (grade && !gradeVale(mapa, grade)) throw new ConvexError("Confira o tamanho dos quadrados.");
    await ctx.db.patch("mapas", mapaId, { nome: lerNome(nome), grade });
  },
});

/** Mostra o mapa na TV e nos celulares. Sem mapaId, a mesa fica vazia. */
export const porNaMesa = mutation({
  args: { campanhaId: v.id("campanhas"), mapaId: v.optional(v.id("mapas")) },
  handler: async (ctx, { campanhaId, mapaId }) => {
    await exigirMestre(ctx, campanhaId);
    if (mapaId && (await exigirMapa(ctx, mapaId)).campanhaId !== campanhaId) {
      throw new ConvexError("Este mapa é de outra campanha.");
    }
    if (mapaId && (await ctx.db.get("campanhas", campanhaId))?.encerrada) {
      throw new ConvexError("Esta campanha está encerrada. Reabra para mostrar um mapa.");
    }
    // Quem escolhe um mapa quer ver o mapa: a imagem que estava na TV sai.
    await ctx.db.patch("campanhas", campanhaId, { mapaNaMesa: mapaId, ...(mapaId && { imagemNaTv: undefined }) });
  },
});

export const apagar = mutation({
  args: { mapaId: v.id("mapas") },
  handler: async (ctx, { mapaId }) => {
    const mapa = await exigirMapa(ctx, mapaId);
    const campanha = await ctx.db.get("campanhas", mapa.campanhaId);
    if (campanha?.mapaNaMesa === mapaId) {
      await ctx.db.patch("campanhas", mapa.campanhaId, { mapaNaMesa: undefined });
    }
    await apagarMapa(ctx, mapa);
  },
});

/** O mapa, os desenhos e a imagem dele. */
export async function apagarMapa(ctx: MutationCtx, mapa: Doc<"mapas">) {
  await apagarDesenhosDo(ctx, mapa._id);
  await ctx.storage.delete(mapa.arquivoId);
  await ctx.db.delete("mapas", mapa._id);
}

/**
 * As miniaturas de quem está no combate, no mapa da mesa. A TV recebe o mesmo que um
 * jogador, mesmo com a conta do mestre, para não mostrar os escondidos.
 */
export const miniaturas = query({
  args: { campanhaId: v.id("campanhas"), paraTv: v.optional(v.boolean()) },
  handler: async (ctx, { campanhaId, paraTv }) => {
    const { papel, usuarioId } = await exigirParticipacao(ctx, campanhaId);
    const mestre = papel === "mestre" && !paraTv;
    const campanha = await ctx.db.get("campanhas", campanhaId);
    const mapa = campanha?.mapaNaMesa && (await ctx.db.get("mapas", campanha.mapaNaMesa));
    const naTv = campanha?.miniaturasNaTv ?? true;
    const combate = await combateDa(ctx, campanhaId);
    if (!combate || !mapa || (paraTv && !naTv)) return { combate: !!combate, rodando: false, vezDe: [], naTv, lista: [] };

    const criaturas = new Map<string, Doc<"criaturas"> | undefined>();
    const criaturaDe = async (chave: string | undefined) => {
      if (!chave) return undefined;
      if (!criaturas.has(chave)) criaturas.set(chave, await lerCriatura(ctx, campanhaId, chave));
      return criaturas.get(chave);
    };

    const lista = [];
    const vezDe: string[] = []; // vazio, para o jogador, é a vez do mestre
    const combatentes = await combatentesDe(ctx, combate._id);
    for (const c of combatentes) {
      // Se o grid mudou e o quadrado não existe mais, ela volta para fora do mapa.
      const posto = c.lugares?.find((l) => l.mapaId === mapa._id);
      const casa = posto && { coluna: posto.coluna, linha: posto.linha };
      const personagem = c.personagemId && (await ctx.db.get("personagens", c.personagemId));
      const meu = c.usuarioId === usuarioId && !paraTv;
      const criatura = await criaturaDe(personagem ? personagem.forma?.criatura : c.criatura);
      const casas = c.casas ?? casasDoTamanho(criatura?.tamanho);
      const grade = gradeDe(mapa);
      // Uma criatura que cresceu perto da borda recua para caber.
      const lugar =
        casa && casaVale(mapa, grade, casa)
          ? casaEm(mapa, grade, centroDa(grade, casa, casas), casas)
          : null;
      // Até agir, o inimigo à vista aparece sem nome, como na lista do combate.
      const semNome = !mestre && c.tipo === "inimigo" && !conhecido(c);
      const naVez = combate.estado === "rodando" && c.grupo === combate.vez && !semNome;
      if (naVez) vezDe.push(personagem ? personagem.nome : c.nome);
      if (!mestre && (c.escondido || (!lugar && !meu))) continue;
      const movel = mestre || meu;
      const caminho = naVez && c.caminho?.rodada === combate.rodada ? c.caminho : undefined;
      lista.push({
        id: c._id,
        nome: personagem ? personagem.nome : semNome ? null : c.nome,
        inimigo: c.tipo === "inimigo",
        grupo: mestre ? c.grupo : null,
        meu,
        movel,
        casas,
        escondido: !!c.escondido,
        caido: personagem ? c.morto || personagem.pvAtual === 0 : c.pv === 0,
        naVez,
        lugar,
        caminho: lugar && caminho?.mapaId === mapa._id ? caminho.casas : [],
        andou: movel ? andado(caminho) : 0,
        // Só quem pode mover recebe o que diz quanto ainda dá para andar.
        passo:
          naVez && movel
            ? {
                personagemId: c.personagemId ?? null,
                // O do animal ou monstro, o maior entre andar e voar. O da ficha é lido na tela.
                metros: criatura
                  ? deslocamentoComExaustao(
                      Math.max(criatura.deslocamento.andar, criatura.deslocamento.voar ?? 0),
                      personagem ? (personagem.exaustao ?? 0) : 0,
                    )
                  : null,
                parado: estaParado(personagem ? personagem.condicoes : c.condicoes),
                correu: correu(c, combatentes),
              }
            : null,
      });
    }
    return { combate: true, rodando: combate.estado === "rodando", vezDe, naTv, lista };
  },
});

type Um = Awaited<ReturnType<typeof combatentesDe>>[number];

/** Quantas vezes correu no turno. A ordem ao companheiro de patrulha fica com o dono. */
function correu(c: Um, todos: Um[]) {
  const mandado = c.fonte === "patrulha" ? todos.find((x) => x.personagemId === c.donoId) : undefined;
  const nome = mandado ? mandouCorrer(c.nome) : "Correr";
  const { usou } = mandado ?? c;
  return [usou?.acao, usou?.bonus].filter((u) => u?.nome === nome).length;
}

/** O mestre mexe em qualquer uma; o jogador, só na dele e nas dos companheiros dele. */
async function exigirMiniatura(ctx: QueryCtx, combatenteId: Id<"combatentes">) {
  const combatente = await ctx.db.get("combatentes", combatenteId);
  const combate = combatente && (await ctx.db.get("combates", combatente.combateId));
  if (!combate) throw new ConvexError("Esta miniatura não está mais no combate.");
  const { papel, usuarioId } = await exigirParticipacao(ctx, combate.campanhaId);
  if (papel !== "mestre") {
    const dono = combatente.personagemId ?? combatente.donoId;
    const ficha =
      dono && (await ctx.db.get("personagens", dono));
    if (!ficha || ficha.donoId !== usuarioId) {
      throw new ConvexError("Você só pode mover a sua miniatura.");
    }
  }
  return { combatente, combate, papel };
}

const andado = (caminho: Doc<"combatentes">["caminho"]) =>
  caminho ? caminho.metros + comprimento(caminho.casas) : 0;

type Lugar = NonNullable<Doc<"combatentes">["lugares"]>[number];

/** Troca o lugar no mapa e mantém os dos outros mapas. */
function lugaresCom(combatente: Doc<"combatentes">, mapaId: Id<"mapas">, novo?: Lugar) {
  const outros = (combatente.lugares ?? []).filter((l) => l.mapaId !== mapaId);
  return [...outros.slice(1 - MAPAS_LEMBRADOS), ...(novo ? [novo] : [])];
}

/** A qualquer momento, sem travar pela distância. Sem casa, ela sai do mapa. */
export const moverMiniatura = mutation({
  args: { combatenteId: v.id("combatentes"), mapaId: v.id("mapas"), casa: v.optional(vCasa) },
  handler: async (ctx, { combatenteId, mapaId, casa }) => {
    const { combatente, combate } = await exigirMiniatura(ctx, combatenteId);
    const campanha = await ctx.db.get("campanhas", combate.campanhaId);
    const mapa = await ctx.db.get("mapas", mapaId);
    if (!mapa || campanha?.mapaNaMesa !== mapaId) {
      throw new ConvexError("O mapa da mesa mudou. Confira antes de mover.");
    }
    if (casa && !casaVale(mapa, gradeDe(mapa), casa)) {
      throw new ConvexError("Este quadrado fica fora do mapa.");
    }
    const antes = combatente.lugares?.find((l) => l.mapaId === mapaId);
    if (casa && antes?.coluna === casa.coluna && antes.linha === casa.linha) return;

    // Só o que anda no próprio turno conta para o deslocamento.
    const { rodada } = combate;
    const deAgora = combatente.caminho?.rodada === rodada ? combatente.caminho : undefined;
    const noTurno = combate.estado === "rodando" && combate.vez === combatente.grupo;
    let caminho;
    if (noTurno && casa && antes) {
      const neste = deAgora?.mapaId === mapaId && deAgora.casas.length > 0 ? deAgora : undefined;
      const casas = neste?.casas ?? [{ coluna: antes.coluna, linha: antes.linha }];
      if (casas.length > PASSOS_LEMBRADOS) {
        throw new ConvexError("Foram movimentos demais neste turno. Desfaça alguns.");
      }
      caminho = { mapaId, rodada, casas: [...casas, casa], metros: neste?.metros ?? andado(deAgora) };
    } else if (deAgora) {
      // Colocada de novo, ou movida por outra pessoa: o traço recomeça, e o que andou fica.
      caminho = { mapaId, rodada, casas: [], metros: andado(deAgora) };
    }
    await ctx.db.patch("combatentes", combatenteId, {
      lugares: lugaresCom(combatente, mapaId, casa && { mapaId, ...casa }),
      caminho,
    });
  },
});

/** Volta um movimento do turno, e o que ele gastou. */
export const desfazerMovimento = mutation({
  args: { combatenteId: v.id("combatentes") },
  handler: async (ctx, { combatenteId }) => {
    const { combatente, combate } = await exigirMiniatura(ctx, combatenteId);
    const { caminho } = combatente;
    const anterior = caminho?.casas.at(-2);
    if (!caminho || !anterior || caminho.rodada !== combate.rodada) throw new ConvexError("Não há movimento para desfazer.");
    await ctx.db.patch("combatentes", combatenteId, {
      lugares: lugaresCom(combatente, caminho.mapaId, { mapaId: caminho.mapaId, ...anterior }),
      caminho: { ...caminho, casas: caminho.casas.slice(0, -1) },
    });
  },
});

/** Para o inimigo sem criatura do catálogo, ou para quem mudou de tamanho por magia. */
export const mudarTamanho = mutation({
  args: { combatenteId: v.id("combatentes"), casas: v.number() },
  handler: async (ctx, { combatenteId, casas }) => {
    const { papel } = await exigirMiniatura(ctx, combatenteId);
    if (papel !== "mestre") throw new ConvexError("Só o mestre muda o tamanho.");
    if (!Number.isInteger(casas) || casas < 1 || casas > MAXIMO_DE_CASAS) {
      throw new ConvexError(`O tamanho vai de 1 a ${MAXIMO_DE_CASAS} quadrados.`);
    }
    await ctx.db.patch("combatentes", combatenteId, { casas });
  },
});

export const mostrarNaTv = mutation({
  args: { campanhaId: v.id("campanhas"), ligadas: v.boolean() },
  handler: async (ctx, { campanhaId, ligadas }) => {
    await exigirMestre(ctx, campanhaId);
    await ctx.db.patch("campanhas", campanhaId, { miniaturasNaTv: ligadas });
  },
});
