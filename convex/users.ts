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

/** O nome chega logo depois, em contas.criarConta: aqui ele ainda não é conhecido. */
export const createUserComSenha = internalMutation({
  args: {
    method: v.object({ name: v.literal("usernamePassword"), profile: v.object({}) }),
  },
  returns: v.id("users"),
  handler: async (ctx) =>
    await ctx.db.insert("users", { nome: nomeDaPessoa({}), entraComSenha: true }),
});

export const eu = query({
  args: {},
  returns: v.union(
    v.object({
      nome: v.string(),
      entraComSenha: v.boolean(),
      senhaProvisoria: v.boolean(),
      cuidaDoCatalogo: v.optional(v.boolean()),
    }),
    v.null(),
  ),
  handler: async (ctx) => {
    const id = await getAuthUserId(ctx);
    if (id === null) return null;
    const pessoa = await ctx.db.get("users", id);
    if (!pessoa) return null;
    return {
      nome: pessoa.nome,
      entraComSenha: pessoa.entraComSenha ?? false,
      senhaProvisoria: pessoa.senhaProvisoria ?? false,
      ...(pessoa.cuidaDoCatalogo && { cuidaDoCatalogo: true }),
    };
  },
});
