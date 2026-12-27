import type {
  ChangePasswordResult,
  SignUpResult,
} from "@convex-dev/auth/methods/username-password/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { api, components } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalMutation, mutation } from "./_generated/server";

/** Tira espaços sobrando e recusa o que não serve como nome de usuário. */
export function arrumarUsuario(digitado: string): string {
  const usuario = digitado.trim().replace(/ +/g, " ");
  if (usuario.includes("@")) {
    throw new ConvexError("Escolha um nome de usuário, não um e-mail.");
  }
  if (!/^[\p{L}\p{M}\p{N} ._-]*$/u.test(usuario)) {
    throw new ConvexError("No usuário, use só letras, números, espaço, ponto, hífen e _.");
  }
  if ([...usuario].length < 3 || [...usuario].length > 30) {
    throw new ConvexError("O usuário precisa ter de 3 a 30 caracteres.");
  }
  if (!/^[\p{L}\p{N}].*[\p{L}\p{M}\p{N}]$/u.test(usuario)) {
    throw new ConvexError("O usuário precisa começar e terminar com letra ou número.");
  }
  return usuario;
}

export const criarConta = mutation({
  args: { username: v.string(), password: v.string() },
  handler: async (ctx, args): Promise<SignUpResult> => {
    const usuario = arrumarUsuario(args.username);
    if (args.password.toLowerCase() === usuario.toLowerCase()) {
      throw new ConvexError("A senha não pode ser igual ao usuário.");
    }
    const resultado: SignUpResult = await ctx.runMutation(api.auth.signUpWithUsernamePassword, {
      username: usuario,
      password: args.password,
    });
    if (resultado.status === "complete") {
      await ctx.db.patch("users", resultado.tokens.userId as Id<"users">, { nome: usuario });
    }
    return resultado;
  },
});

/**
 * Troca a própria senha e sai dos outros aparelhos.
 * A recusa volta como resultado, e não como erro: um erro desfaria também a
 * contagem de tentativas, que é o freio contra quem tenta adivinhar a senha.
 */
export const trocarSenha = mutation({
  args: { atual: v.string(), nova: v.string() },
  handler: async (
    ctx,
    { atual, nova },
  ): Promise<ChangePasswordResult | { success: false; userError: { error: "MESMA_SENHA" } }> => {
    if (atual === nova) return { success: false, userError: { error: "MESMA_SENHA" } };
    const resultado: ChangePasswordResult = await ctx.runMutation(api.auth.changePassword, {
      currentPassword: atual,
      newPassword: nova,
      signOutOtherSessions: true,
    });
    if (resultado.success) {
      const id = await getAuthUserId(ctx);
      if (id) await ctx.db.patch("users", id, { senhaProvisoria: undefined });
    }
    return resultado;
  },
});

// Sem letras e números que se confundem (0 e o, 1 e l e i).
const LETRAS = "abcdefghjkmnpqrstuvwxyz23456789";

function sortearSenha(): string {
  // Descarta o resto da divisão, para nenhuma letra sair mais que as outras.
  const limite = 256 - (256 % LETRAS.length);
  let letras = "";
  while (letras.length < 12) {
    const [byte] = crypto.getRandomValues(new Uint8Array(1));
    if (byte < limite) letras += LETRAS[byte % LETRAS.length];
  }
  return letras.match(/.{4}/g)!.join("-");
}

/**
 * Para quem esqueceu a senha. É interna: só quem administra o projeto no Convex
 * consegue rodar, pelo painel ou por
 *   npx convex run contas:novaSenha "{usuario:'Ana'}" --prod
 * Sai de todos os aparelhos, e o app pede uma senha nova na próxima entrada.
 */
export const novaSenha = internalMutation({
  args: { usuario: v.string() },
  returns: v.object({ usuario: v.string(), senhaProvisoria: v.string() }),
  handler: async (ctx, args) => {
    const usuario = args.usuario.trim().replace(/ +/g, " ");
    const userId = await ctx.runQuery(components.authUsername.public.getUserIdByUsername, {
      username: usuario,
    });
    if (userId === null) {
      throw new ConvexError(
        `Não existe conta com o usuário "${usuario}". Quem entra com o Google não tem senha aqui.`,
      );
    }

    const senhaProvisoria = sortearSenha();
    const troca = await ctx.runMutation(
      components.authPassword.public._internal_dangerous_setPassword,
      { userId, password: senhaProvisoria, minimumLength: 10 },
    );
    if (!troca.success) throw new Error("A senha sorteada foi recusada. Rode de novo.");

    const sessoes = await ctx.runQuery(components.auth.public.listSessions, { userId });
    await ctx.runMutation(components.auth.public.revokeSessions, {
      sessionIds: sessoes.map((s) => s.sessionId),
    });
    await ctx.db.patch("users", userId as Id<"users">, { senhaProvisoria: true });
    return { usuario, senhaProvisoria };
  },
});
