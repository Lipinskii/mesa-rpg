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