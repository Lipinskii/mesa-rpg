import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";

export async function exigirUsuario(ctx: QueryCtx): Promise<Id<"users">> {
  const id = await getAuthUserId(ctx);
  if (id === null) {
    throw new ConvexError("Entre com a sua conta para continuar.");
  }
  return id;
}

export async function exigirParticipacao(
  ctx: QueryCtx,
  campanhaId: Id<"campanhas">,
): Promise<Doc<"participacoes">> {
  const usuarioId = await exigirUsuario(ctx);
  const participacao = await ctx.db
    .query("participacoes")
    .withIndex("por_campanha_e_usuario", (q) =>
      q.eq("campanhaId", campanhaId).eq("usuarioId", usuarioId),
    )
    .unique();
  if (!participacao) {
    throw new ConvexError("Você não participa desta campanha.");
  }
  return participacao;
}

const FICHA_NEGADA = "Esta ficha não existe ou não é sua.";

/** A ficha, para o dono ou para o mestre da campanha à qual ela está ligada. */
export async function exigirPersonagem(
  ctx: QueryCtx,
  idRecebido: string,
): Promise<Doc<"personagens">> {
  const usuarioId = await exigirUsuario(ctx);
  const id = ctx.db.normalizeId("personagens", idRecebido);
  const personagem = id && (await ctx.db.get("personagens", id));
  if (!personagem) throw new ConvexError(FICHA_NEGADA);
  if (personagem.donoId === usuarioId) return personagem;

  if (personagem.campanhaId) {
    const campanha = await ctx.db.get("campanhas", personagem.campanhaId);
    if (campanha?.mestreId === usuarioId) return personagem;
  }
  throw new ConvexError(FICHA_NEGADA);
}

/** A ficha, só para o dono. */
export async function exigirDono(
  ctx: QueryCtx,
  idRecebido: string,
): Promise<Doc<"personagens">> {
  const usuarioId = await exigirUsuario(ctx);
  const personagem = await exigirPersonagem(ctx, idRecebido);
  if (personagem.donoId !== usuarioId) throw new ConvexError(FICHA_NEGADA);
  return personagem;
}
