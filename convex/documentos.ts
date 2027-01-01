/** Cartas, pistas e imagens que o mestre entrega. Cada pessoa só vê o que recebeu. */
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { exigirParticipacao } from "./permissoes";
import {
  ANEXOS_POR_DOCUMENTO,
  BYTES_DO_PDF,
  MAXIMO_DE_DOCUMENTOS,
  TEXTO_MAXIMO,
  TITULO_MAXIMO,
} from "./regras/documentos";
import { BYTES_MAXIMOS } from "./regras/mapa";

const MAXIMO_DE_PESSOAS = 50;
const NEGADO = "Este documento não está com você. O mestre pode ter pegado de volta.";

async function exigirMestre(ctx: QueryCtx, campanhaId: Id<"campanhas">) {
  const { papel } = await exigirParticipacao(ctx, campanhaId);
  if (papel !== "mestre") throw new ConvexError("Só o mestre pode mexer nos documentos.");
}

const entregaDe = (ctx: QueryCtx, documentoId: Id<"documentos">, usuarioId: Id<"users">) =>
  ctx.db
    .query("entregas")
    .withIndex("por_documento", (q) => q.eq("documentoId", documentoId).eq("usuarioId", usuarioId))
    .first();

const entregasDo = (ctx: QueryCtx, documentoId: Id<"documentos">) =>
  ctx.db
    .query("entregas")
    .withIndex("por_documento", (q) => q.eq("documentoId", documentoId))
    .take(MAXIMO_DE_PESSOAS);

const anexosDo = (ctx: QueryCtx, documentoId: Id<"documentos">) =>
  ctx.db
    .query("anexos")
    .withIndex("por_documento", (q) => q.eq("documentoId", documentoId))
    .take(ANEXOS_POR_DOCUMENTO);

const documentosDa = (ctx: QueryCtx, campanhaId: Id<"campanhas">) =>
  ctx.db
    .query("documentos")
    .withIndex("por_campanha", (q) => q.eq("campanhaId", campanhaId))
    .order("desc")
    .take(MAXIMO_DE_DOCUMENTOS);

/** O documento, para o mestre ou para quem recebeu. */
async function exigirDocumento(ctx: QueryCtx, idRecebido: string) {
  const id = ctx.db.normalizeId("documentos", idRecebido);
  const documento = id && (await ctx.db.get("documentos", id));
  if (!documento) throw new ConvexError(NEGADO);
  const { papel, usuarioId } = await exigirParticipacao(ctx, documento.campanhaId);
  const mestre = papel === "mestre";
  const entrega = mestre ? null : await entregaDe(ctx, documento._id, usuarioId);
  if (!mestre && !entrega) throw new ConvexError(NEGADO);
  return { documento, mestre, usuarioId, entrega };
}

async function exigirDoMestre(ctx: QueryCtx, documentoId: Id<"documentos">) {
  const { documento, mestre } = await exigirDocumento(ctx, documentoId);
  if (!mestre) throw new ConvexError("Só o mestre pode mexer nos documentos.");
  return documento;
}

/** Os jogadores da campanha, com os personagens de cada um. */
export const pessoas = query({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, { campanhaId }) => {
    const eu = await exigirParticipacao(ctx, campanhaId);
    const participacoes = await ctx.db
      .query("participacoes")
      .withIndex("por_campanha_e_usuario", (q) => q.eq("campanhaId", campanhaId))
      .take(MAXIMO_DE_PESSOAS);
    const fichas = await ctx.db
      .query("personagens")
      .withIndex("por_campanha", (q) => q.eq("campanhaId", campanhaId))
      .take(200);
    const lista = [];
    for (const p of participacoes) {
      if (p.papel === "mestre") continue;
      const usuario = await ctx.db.get("users", p.usuarioId);
      lista.push({
        id: p.usuarioId,
        nome: usuario?.nome ?? "Jogador",
        eu: p.usuarioId === eu.usuarioId,
        personagens: fichas
          .filter((f) => f.donoId === p.usuarioId && f.estado !== "rascunho" && f.nome.trim() !== "")
          .map((f) => f.nome.trim()),
      });
    }
    return lista;
  },
});

export const doMestre = query({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, { campanhaId }) => {
    await exigirMestre(ctx, campanhaId);
    const lista = [];
    for (const { _id, titulo, texto } of await documentosDa(ctx, campanhaId)) {
      const anexos = await anexosDo(ctx, _id);
      const pdfs = anexos.filter((a) => a.paginas !== undefined).length;
      lista.push({
        _id,
        titulo,
        temTexto: texto !== "",
        imagens: anexos.length - pdfs,
        pdfs,
        com: (await entregasDo(ctx, _id)).map((e) => ({ usuarioId: e.usuarioId, visto: e.visto })),
      });
    }
    return lista;
  },
});

/** O que a pessoa recebeu, do mais novo para o mais antigo. */
export const meus = query({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, { campanhaId }) => {
    const { usuarioId } = await exigirParticipacao(ctx, campanhaId);
    const entregas = await ctx.db
      .query("entregas")
      .withIndex("por_campanha_e_usuario", (q) =>
        q.eq("campanhaId", campanhaId).eq("usuarioId", usuarioId),
      )
      .take(MAXIMO_DE_DOCUMENTOS);
    const lista = [];
    for (const e of entregas.sort((a, b) => b._creationTime - a._creationTime)) {
      const documento = await ctx.db.get("documentos", e.documentoId);
      if (documento) lista.push({ _id: documento._id, titulo: documento.titulo, visto: e.visto });
    }
    return lista;
  },
});

/** Para o aviso: o que chegou e a pessoa ainda não abriu. */
export const novos = query({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, { campanhaId }) => {
    const { usuarioId } = await exigirParticipacao(ctx, campanhaId);
    const entregas = await ctx.db
      .query("entregas")
      .withIndex("por_campanha_e_usuario", (q) =>
        q.eq("campanhaId", campanhaId).eq("usuarioId", usuarioId).eq("visto", false),
      )
      .order("desc")
      .take(20);
    const lista = [];
    for (const e of entregas) {
      const documento = await ctx.db.get("documentos", e.documentoId);
      if (documento) lista.push({ _id: documento._id, titulo: documento.titulo });
    }
    return lista;
  },
});

export const ver = query({
  args: { documentoId: v.string() },
  handler: async (ctx, { documentoId }) => {
    const { documento, mestre, entrega } = await exigirDocumento(ctx, documentoId);
    const campanha = await ctx.db.get("campanhas", documento.campanhaId);
    const anexos = [];
    for (const a of await anexosDo(ctx, documento._id)) {
      anexos.push({
        _id: a._id,
        largura: a.largura,
        altura: a.altura,
        paginas: a.paginas ?? null,
        nome: a.nome ?? null,
        url: await ctx.storage.getUrl(a.arquivoId),
        naTv: mestre && campanha?.imagemNaTv === a._id,
      });
    }
    const quemMostrou = entrega?.por && (await ctx.db.get("users", entrega.por));
    return {
      _id: documento._id,
      campanhaId: documento.campanhaId,
      titulo: documento.titulo,
      texto: documento.texto,
      anexos,
      mestre,
      visto: entrega?.visto ?? true,
      de: quemMostrou ? quemMostrou.nome : null,
      // Quem já abriu é assunto só do mestre.
      com: (await entregasDo(ctx, documento._id)).map((e) => ({
        usuarioId: e.usuarioId,
        visto: mestre ? e.visto : null,
      })),
    };
  },
});

export const abriu = mutation({
  args: { documentoId: v.id("documentos") },
  handler: async (ctx, { documentoId }) => {
    const { entrega } = await exigirDocumento(ctx, documentoId);
    if (entrega && !entrega.visto) await ctx.db.patch("entregas", entrega._id, { visto: true });
  },
});

function lerConteudo({ titulo, texto }: { titulo: string; texto: string }) {
  const limpo = { titulo: titulo.trim(), texto: texto.trim() };
  if (limpo.titulo === "" || limpo.titulo.length > TITULO_MAXIMO) {
    throw new ConvexError(`Dê ao documento um título de até ${TITULO_MAXIMO} letras.`);
  }
  if (limpo.texto.length > TEXTO_MAXIMO) {
    throw new ConvexError(`O texto passou de ${TEXTO_MAXIMO} letras. Divida em dois documentos.`);
  }
  return limpo;
}

/** Nasce guardado: só o mestre vê até entregar. */
export const criar = mutation({
  args: { campanhaId: v.id("campanhas"), titulo: v.string(), texto: v.string() },
  handler: async (ctx, { campanhaId, ...conteudo }) => {
    await exigirMestre(ctx, campanhaId);
    if ((await documentosDa(ctx, campanhaId)).length >= MAXIMO_DE_DOCUMENTOS) {
      throw new ConvexError(`A campanha já tem ${MAXIMO_DE_DOCUMENTOS} documentos. Apague um para criar outro.`);
    }
    return await ctx.db.insert("documentos", { campanhaId, ...lerConteudo(conteudo) });
  },
});

export const mudar = mutation({
  args: { documentoId: v.id("documentos"), titulo: v.string(), texto: v.string() },
  handler: async (ctx, { documentoId, ...conteudo }) => {
    await exigirDoMestre(ctx, documentoId);
    await ctx.db.patch("documentos", documentoId, lerConteudo(conteudo));
  },
});

export const pedirEnvio = mutation({
  args: { documentoId: v.id("documentos") },
  handler: async (ctx, { documentoId }) => {
    await exigirDoMestre(ctx, documentoId);
    if ((await anexosDo(ctx, documentoId)).length >= ANEXOS_POR_DOCUMENTO) {
      throw new ConvexError(`Cada documento leva até ${ANEXOS_POR_DOCUMENTO} arquivos.`);
    }
    return await ctx.storage.generateUploadUrl();
  },
});

/** Devolve falso quando o arquivo não serve. Um erro aqui desfaria a limpeza dele. */
export const anexar = mutation({
  args: {
    documentoId: v.id("documentos"),
    arquivoId: v.id("_storage"),
    largura: v.number(),
    altura: v.number(),
    paginas: v.optional(v.number()),
    nome: v.optional(v.string()),
  },
  handler: async (ctx, { documentoId, arquivoId, largura, altura, paginas, nome }) => {
    await exigirDoMestre(ctx, documentoId);
    const arquivo = await ctx.db.system.get("_storage", arquivoId);
    if (!arquivo || (await arquivoEmUso(ctx, arquivoId))) {
      throw new ConvexError("O envio não terminou. Tente de novo.");
    }
    const medida = (n: number) => Number.isInteger(n) && n > 0 && n <= 10_000;
    const tipo = arquivo.contentType ?? "";
    const serve =
      (paginas === undefined
        ? /^image\/(webp|jpeg|png)$/.test(tipo) && arquivo.size <= BYTES_MAXIMOS
        : tipo === "application/pdf" && arquivo.size <= BYTES_DO_PDF && medida(paginas)) &&
      medida(largura) &&
      medida(altura) &&
      (await anexosDo(ctx, documentoId)).length < ANEXOS_POR_DOCUMENTO;
    if (!serve) {
      await ctx.storage.delete(arquivoId);
      return false;
    }
    await ctx.db.insert("anexos", {
      documentoId, arquivoId, largura, altura, paginas, nome: nome?.slice(0, 100),
    });
    return true;
  },
});

/** Um arquivo pertence a um lugar só, para apagar um não estragar outro. */
async function arquivoEmUso(ctx: QueryCtx, arquivoId: Id<"_storage">) {
  const anexo = await ctx.db
    .query("anexos")
    .withIndex("por_arquivo", (q) => q.eq("arquivoId", arquivoId))
    .first();
  const mapa = await ctx.db
    .query("mapas")
    .withIndex("por_arquivo", (q) => q.eq("arquivoId", arquivoId))
    .first();
  return anexo !== null || mapa !== null;
}

async function tirarAnexo(ctx: MutationCtx, anexo: Doc<"anexos">) {
  await ctx.storage.delete(anexo.arquivoId);
  await ctx.db.delete("anexos", anexo._id);
}

export const desanexar = mutation({
  args: { anexoId: v.id("anexos") },
  handler: async (ctx, { anexoId }) => {
    const anexo = await ctx.db.get("anexos", anexoId);
    if (!anexo) return;
    await exigirDoMestre(ctx, anexo.documentoId);
    await tirarAnexo(ctx, anexo);
  },
});

/** O mestre entrega; quem recebeu também pode mostrar a outras pessoas. */
export const entregar = mutation({
  args: { documentoId: v.id("documentos"), para: v.array(v.id("users")) },
  handler: async (ctx, { documentoId, para }) => {
    const { documento, mestre, usuarioId } = await exigirDocumento(ctx, documentoId);
    for (const pessoa of new Set(para.slice(0, MAXIMO_DE_PESSOAS))) {
      const participacao = await ctx.db
        .query("participacoes")
        .withIndex("por_campanha_e_usuario", (q) =>
          q.eq("campanhaId", documento.campanhaId).eq("usuarioId", pessoa),
        )
        .unique();
      if (participacao?.papel !== "jogador") {
        throw new ConvexError("Uma das pessoas não joga mais nesta campanha.");
      }
      if (await entregaDe(ctx, documentoId, pessoa)) continue;
      await ctx.db.insert("entregas", {
        documentoId,
        campanhaId: documento.campanhaId,
        usuarioId: pessoa,
        visto: false,
        por: mestre ? undefined : usuarioId,
      });
    }
  },
});

/** Some da lista da pessoa. */
export const recolher = mutation({
  args: { documentoId: v.id("documentos"), de: v.array(v.id("users")) },
  handler: async (ctx, { documentoId, de }) => {
    await exigirDoMestre(ctx, documentoId);
    for (const pessoa of de.slice(0, MAXIMO_DE_PESSOAS)) {
      const entrega = await entregaDe(ctx, documentoId, pessoa);
      if (entrega) await ctx.db.delete("entregas", entrega._id);
    }
  },
});

export const apagar = mutation({
  args: { documentoId: v.id("documentos") },
  handler: async (ctx, { documentoId }) => {
    await exigirDoMestre(ctx, documentoId);
    await apagarDocumento(ctx, documentoId);
  },
});

/** O documento, os arquivos e as entregas dele. */
export async function apagarDocumento(ctx: MutationCtx, documentoId: Id<"documentos">) {
  for (const a of await anexosDo(ctx, documentoId)) await tirarAnexo(ctx, a);
  for (const e of await entregasDo(ctx, documentoId)) await ctx.db.delete("entregas", e._id);
  await ctx.db.delete("documentos", documentoId);
}

/** Quem sai da campanha deixa o que recebeu. */
export async function tirarEntregas(ctx: MutationCtx, campanhaId: Id<"campanhas">, usuarioId: Id<"users">) {
  const entregas = await ctx.db
    .query("entregas")
    .withIndex("por_campanha_e_usuario", (q) =>
      q.eq("campanhaId", campanhaId).eq("usuarioId", usuarioId),
    )
    .take(MAXIMO_DE_DOCUMENTOS);
  for (const e of entregas) await ctx.db.delete("entregas", e._id);
}

/** O que a TV mostra no lugar do mapa. O nome do documento vai só para o mestre. */
export const naTv = query({
  args: { campanhaId: v.id("campanhas") },
  handler: async (ctx, { campanhaId }) => {
    const { papel } = await exigirParticipacao(ctx, campanhaId);
    const campanha = await ctx.db.get("campanhas", campanhaId);
    const anexo = campanha?.imagemNaTv && (await ctx.db.get("anexos", campanha.imagemNaTv));
    if (!anexo) return null;
    const documento = papel === "mestre" ? await ctx.db.get("documentos", anexo.documentoId) : null;
    return {
      _id: anexo._id,
      largura: anexo.largura,
      altura: anexo.altura,
      url: await ctx.storage.getUrl(anexo.arquivoId),
      titulo: documento?.titulo ?? null,
    };
  },
});

/** Sem anexo, a TV volta para o mapa. Não entrega o documento a ninguém. */
export const mostrarNaTv = mutation({
  args: { campanhaId: v.id("campanhas"), anexoId: v.optional(v.id("anexos")) },
  handler: async (ctx, { campanhaId, anexoId }) => {
    await exigirMestre(ctx, campanhaId);
    if (anexoId) {
      const anexo = await ctx.db.get("anexos", anexoId);
      if (!anexo) throw new ConvexError("Esta imagem não existe mais.");
      const documento = await exigirDoMestre(ctx, anexo.documentoId);
      if (documento.campanhaId !== campanhaId) throw new ConvexError("Esta imagem é de outra campanha.");
      // O endereço do PDF daria todas as páginas a quem só devia ver uma.
      if (anexo.paginas !== undefined) throw new ConvexError("A TV mostra só imagens.");
    }
    await ctx.db.patch("campanhas", campanhaId, { imagemNaTv: anexoId });
  },
});
