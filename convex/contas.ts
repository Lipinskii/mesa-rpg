import type {
  ChangePasswordResult,
  SignUpResult,
} from "@convex-dev/auth/methods/username-password/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { api, components } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalMutation, mutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import { exigirQuemCuida } from "./permissoes";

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

const vSenhaNova = v.object({ usuario: v.string(), senhaProvisoria: v.string() });

const arrumarBusca = (usuario: string) => usuario.trim().replace(/ +/g, " ");

const acharUsuario = async (ctx: MutationCtx, usuario: string) =>
  await ctx.runQuery(components.authUsername.public.getUserIdByUsername, { username: usuario });

/** Sai de todos os aparelhos, e o app pede uma senha nova na próxima entrada. */
async function sortearPara(ctx: MutationCtx, digitado: string) {
  const usuario = arrumarBusca(digitado);
  const userId = usuario ? await acharUsuario(ctx, usuario) : null;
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
}

/**
 * Para quem esqueceu a senha. É interna: só quem administra o projeto no Convex
 * consegue rodar, pelo painel ou por
 *   npx convex run contas:novaSenha "{usuario:'Ana'}" --prod
 */
export const novaSenha = internalMutation({
  args: { usuario: v.string() },
  returns: vSenhaNova,
  handler: async (ctx, { usuario }) => await sortearPara(ctx, usuario),
});

/** O mesmo, pela tela de quem cuida do catálogo dos livros. */
export const sortearNovaSenha = mutation({
  args: { usuario: v.string() },
  returns: vSenhaNova,
  handler: async (ctx, { usuario }) => {
    await exigirQuemCuida(ctx);
    return await sortearPara(ctx, usuario);
  },
});

/**
 * Libera a tela "Catálogo dos livros" para uma conta, pelo e-mail do Google ou pelo usuário:
 *   npx convex run contas:cuidarDoCatalogo "{quem:'ana@exemplo.com'}" --prod
 * Com "sim:false", tira.
 */
export const cuidarDoCatalogo = internalMutation({
  args: { quem: v.string(), sim: v.optional(v.boolean()) },
  returns: v.string(),
  handler: async (ctx, { quem, sim = true }) => {
    const busca = arrumarBusca(quem);
    let id: Id<"users"> | null = null;
    if (busca.includes("@")) {
      const contas = (await ctx.db.query("users").take(2000)).filter(
        (u) => u.email?.toLowerCase() === busca.toLowerCase(),
      );
      if (contas.length > 1) throw new ConvexError("Há mais de uma conta com esse e-mail.");
      id = contas[0]?._id ?? null;
    } else if (busca) id = (await acharUsuario(ctx, busca)) as Id<"users"> | null;
    if (!id) throw new ConvexError(`Não achei a conta "${busca}". Entre no app com ela uma vez e tente de novo.`);
    await ctx.db.patch("users", id, { cuidaDoCatalogo: sim || undefined });
    return sim ? "Pronto: a conta já vê o Catálogo dos livros." : "Pronto: a conta não vê mais o Catálogo dos livros.";
  },
});
