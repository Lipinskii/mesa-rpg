import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";

export async function exigirUsuario(ctx: QueryCtx): Promise<Id<"users">> {
  const id = await getAuthUserId(ctx);
  if (id === null) {
    throw new ConvexError("Entre com a sua conta para continuar.");
  }
  return id;
}