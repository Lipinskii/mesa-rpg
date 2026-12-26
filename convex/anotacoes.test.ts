/// <reference types="vite/client" />
import type { Auth } from "convex/server";
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { ladina } from "./regras/exemplos";
import schema from "./schema";

vi.mock("@convex-dev/auth/server", () => ({
  getAuthUserId: async (ctx: { auth: Auth }) =>
    (await ctx.auth.getUserIdentity())?.subject ?? null,
}));

const NEGADA = "Esta ficha não existe ou não é sua.";

/** Ana é a mestra. A Nim, de 24 PV, é da Bia. O Caio também joga. */
async function mesa() {
  const t = convexTest(schema, import.meta.glob("./**/*.{ts,js}"));
  await t.mutation(internal.catalogo.semear, {});
  const pessoa = async (nome: string) => {
    const id = await t.run((ctx) => ctx.db.insert("users", { nome }));
    return t.withIdentity({ subject: id });
  };
  const [ana, bia, caio] = [await pessoa("Ana"), await pessoa("Bia"), await pessoa("Caio")];
  const campanhaId = await ana.mutation(api.campanhas.criar, { nome: "Costa" });
  const { codigo } = await ana.query(api.campanhas.ver, { campanhaId });
  await bia.mutation(api.campanhas.entrar, { codigo: codigo! });
  await caio.mutation(api.campanhas.entrar, { codigo: codigo! });

  const personagemId = await bia.mutation(api.personagens.comecar, {});
  await bia.mutation(api.personagens.salvar, { personagemId, mudancas: ladina });
  await bia.mutation(api.personagens.concluir, { personagemId });
  await bia.mutation(api.personagens.ligar, { personagemId, campanhaId });

  const item = async (chave: string) =>
    (await bia.query(api.fichas.ver, { personagemId })).itens.find((i) => i.item === chave)!;
  return { t, ana, bia, caio, campanhaId, personagemId, item };
}

test("anotações são só do dono, mesmo para o mestre", async () => {
  const { ana, bia, caio, personagemId } = await mesa();
  const id = await bia.mutation(api.anotacoes.criar, { personagemId });
  await bia.mutation(api.anotacoes.salvar, { anotacaoId: id, titulo: "Pistas" });
  await bia.mutation(api.anotacoes.salvar, { anotacaoId: id, texto: "A chave de bronze" });
  expect(await bia.query(api.anotacoes.listar, { personagemId })).toMatchObject([
    { titulo: "Pistas", texto: "A chave de bronze" },
  ]);
  for (const intruso of [ana, caio]) {
    await expect(intruso.query(api.anotacoes.listar, { personagemId })).rejects.toThrow(NEGADA);
    await expect(intruso.mutation(api.anotacoes.criar, { personagemId })).rejects.toThrow(NEGADA);
    await expect(
      intruso.mutation(api.anotacoes.salvar, { anotacaoId: id, texto: "li tudo" }),
    ).rejects.toThrow(NEGADA);
    await expect(intruso.mutation(api.anotacoes.remover, { anotacaoId: id })).rejects.toThrow(NEGADA);
  }
  // A ficha que o mestre recebe não traz nada do que foi anotado.
  const ficha = await ana.query(api.fichas.ver, { personagemId });
  expect(JSON.stringify(ficha)).not.toContain("bronze");
});

test("remover pode ser desfeito, e os limites são respeitados", async () => {
  const { bia, personagemId } = await mesa();
  const anotacaoId = await bia.mutation(api.anotacoes.criar, { personagemId });
  await bia.mutation(api.anotacoes.remover, { anotacaoId });
  expect(await bia.query(api.anotacoes.listar, { personagemId })).toEqual([]);
  await bia.mutation(api.anotacoes.devolver, { anotacaoId });
  expect(await bia.query(api.anotacoes.listar, { personagemId })).toHaveLength(1);
  await expect(
    bia.mutation(api.anotacoes.salvar, { anotacaoId, texto: "a".repeat(20001) }),
  ).rejects.toThrow("20.000");
});
