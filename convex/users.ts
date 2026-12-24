import { getAuthUserId } from "@convex-dev/auth/server";
import { vGoogleProfile } from "@convex-dev/auth/methods/google/server";
import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";

export function nomeDaPessoa(perfil: { name?: string; email?: string }): string {
  const nome = perfil.name?.trim();
  const inicioDoEmail = perfil.email?.split("@")[0];
  return nome || inicioDoEmail || "Jogador";
}

export const createUser = internalMutation({
  args: {
    method: v.object({ name: v.literal("google"), profile: vGoogleProfile }),
  },
  returns: v.id("users"),
  handler: async (ctx, args) => {
    const perfil = args.method.profile;
    return await ctx.db.insert("users", {
      nome: nomeDaPessoa(perfil),
      email: perfil.email,
    });
  },
});

export const eu = query({
  args: {},
  returns: v.union(v.object({ nome: v.string() }), v.null()),
  handler: async (ctx) => {
    const id = await getAuthUserId(ctx);
    if (id === null) return null;
    const pessoa = await ctx.db.get(id);
    return pessoa && { nome: pessoa.nome };
  },
});