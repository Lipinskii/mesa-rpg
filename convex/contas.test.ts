/// <reference types="vite/client" />
import passwordTest from "@convex-dev/auth/components/password/test";
import usernameTest from "@convex-dev/auth/components/username/test";
import authTest from "@convex-dev/auth/test";
import { convexTest } from "convex-test";
import { beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { arrumarUsuario } from "./contas";
import schema from "./schema";

const SENHA = "cavalo bateria grampo";
const OUTRA = "lanterna azul marinho";

beforeEach(() => {
  vi.stubEnv("SITE_URL", "http://localhost:5173");
  vi.stubEnv("CONVEX_CLOUD_URL", "https://teste.convex.cloud");
});

function preparar() {
  const t = convexTest(schema, import.meta.glob("./**/*.{ts,js}"));
  authTest.registerCore(t);
  passwordTest.registerPassword(t);
  usernameTest.registerUsername(t);

  const criar = (username: string, password = SENHA) =>
    t.mutation(api.contas.criarConta, { username, password });
  const entrar = (username: string, password: string) =>
    t.mutation(api.auth.signInWithUsernamePassword, { username, password });
  /** Quem acabou de entrar, já com a sessão aberta. */
  const sessao = (resultado: Awaited<ReturnType<typeof criar | typeof entrar>>) => {
    if (resultado.status !== "complete") throw new Error(JSON.stringify(resultado));
    return t.withIdentity(authTest.sessionIdentity(resultado.tokens));
  };
  return { t, criar, entrar, sessao };
}

test("a conta nova já entra, com o usuário como nome e sem e-mail", async () => {
  const { t, criar, entrar, sessao } = preparar();
  const ana = sessao(await criar("  Ana  Souza "));
  expect(await ana.query(api.users.eu)).toEqual({
    nome: "Ana Souza",
    entraComSenha: true,
    senhaProvisoria: false,
  });
  const [guardada] = await t.run((ctx) => ctx.db.query("users").take(5));
  expect(guardada.email).toBeUndefined();

  // Maiúsculas não importam na entrada, e a senha precisa ser a certa.
  sessao(await entrar("ana souza", SENHA));
  expect(await entrar("Ana Souza", OUTRA)).toMatchObject({
    userError: { error: "INVALID_CREDENTIALS" },
  });
  expect(await entrar("Bia", SENHA)).toMatchObject({ userError: { error: "USER_NOT_FOUND" } });
});

test("recusa usuário repetido, senha curta e senha comum, sem deixar conta pela metade", async () => {
  const { t, criar, sessao } = preparar();
  sessao(await criar("Ana"));
  expect(await criar("ANA")).toMatchObject({ userError: { error: "USERNAME_TAKEN" } });
  expect(await criar("Bia", "curta")).toMatchObject({ userError: { error: "PASSWORD_TOO_SHORT" } });
  expect(await criar("Bia", "1234567890")).toMatchObject({
    userError: { error: "PASSWORD_TOO_COMMON" },
  });
  await expect(criar("dragaozinho", "Dragaozinho")).rejects.toThrow("igual ao usuário");
  expect(await t.run((ctx) => ctx.db.query("users").take(5))).toHaveLength(1);
});

test("arruma e confere o nome de usuário", () => {
  expect(arrumarUsuario(" João  do Bar ")).toBe("João do Bar");
  for (const ruim of ["ab", "a".repeat(31), "ana@x.com", "ana<b>", "   ", "...", ".Ana"]) {
    expect(() => arrumarUsuario(ruim)).toThrow();
  }
});

test("trocar a senha pede a atual e sai dos outros aparelhos", async () => {
  const { criar, entrar, sessao } = preparar();
  const celular = sessao(await criar("Ana"));
  const notebook = sessao(await entrar("Ana", SENHA));

  expect(await celular.mutation(api.contas.trocarSenha, { atual: OUTRA, nova: "mesa de carvalho" }))
    .toMatchObject({ success: false, userError: { error: "INVALID_CREDENTIALS" } });
  expect(await celular.mutation(api.contas.trocarSenha, { atual: SENHA, nova: SENHA }))
    .toMatchObject({ success: false, userError: { error: "MESMA_SENHA" } });
  expect(await celular.mutation(api.contas.trocarSenha, { atual: SENHA, nova: OUTRA }))
    .toEqual({ success: true });

  expect(await celular.query(api.users.eu)).not.toBeNull();
  expect(await notebook.query(api.users.eu)).toBeNull();
  expect(await entrar("Ana", SENHA)).toMatchObject({ status: "error" });
  sessao(await entrar("Ana", OUTRA));
});

test("a senha nova tira a pessoa de todos os aparelhos e pede a troca na entrada", async () => {
  const { t, criar, entrar, sessao } = preparar();
  const antes = sessao(await criar("Ana"));
  const { senhaProvisoria } = await t.mutation(internal.contas.novaSenha, { usuario: "ana" });
  expect(senhaProvisoria).toMatch(/^[a-z2-9]{4}-[a-z2-9]{4}-[a-z2-9]{4}$/);

  expect(await antes.query(api.users.eu)).toBeNull();
  expect(await entrar("Ana", SENHA)).toMatchObject({ status: "error" });

  const depois = sessao(await entrar("Ana", senhaProvisoria));
  expect(await depois.query(api.users.eu)).toMatchObject({ nome: "Ana", senhaProvisoria: true });
  await depois.mutation(api.contas.trocarSenha, { atual: senhaProvisoria, nova: OUTRA });
  expect(await depois.query(api.users.eu)).toMatchObject({ senhaProvisoria: false });

  await expect(t.mutation(internal.contas.novaSenha, { usuario: "Bia" })).rejects.toThrow(
    "Não existe conta",
  );
});

test("freia quem tenta adivinhar, também pela troca de senha", async () => {
  const { criar, entrar, sessao } = preparar();
  const ana = sessao(await criar("Ana"));
  for (let i = 0; i < 3; i++) await entrar("Ana", OUTRA);
  for (let i = 0; i < 2; i++) {
    await ana.mutation(api.contas.trocarSenha, { atual: OUTRA, nova: "mesa de carvalho" });
  }
  expect(await entrar("Ana", SENHA)).toMatchObject({ userError: { error: "RATE_LIMITED" } });
});
