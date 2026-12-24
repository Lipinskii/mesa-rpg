/// <reference types="vite/client" />
import type { Auth } from "convex/server";
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import { gerarCodigo, normalizarCodigo } from "./codigo";
import schema from "./schema";

vi.mock("@convex-dev/auth/server", () => ({
  getAuthUserId: async (ctx: { auth: Auth }) =>
    (await ctx.auth.getUserIdentity())?.subject ?? null,
}));

async function mesa() {
  const t = convexTest(schema, import.meta.glob("./**/*.{ts,js}"));
  const pessoa = async (nome: string) => {
    const id = await t.run((ctx) => ctx.db.insert("users", { nome }));
    return t.withIdentity({ subject: id });
  };
  return { t, ana: await pessoa("Ana"), bia: await pessoa("Bia"), caio: await pessoa("Caio") };
}

test("quem cria é o mestre", async () => {
  const { ana, bia } = await mesa();
  const id = await ana.mutation(api.campanhas.criar, { nome: "  Costa  " });
  expect(await ana.query(api.campanhas.minhas, {})).toEqual([
    { id, nome: "Costa", papel: "mestre" },
  ]);
  expect(await bia.query(api.campanhas.minhas, {})).toEqual([]);
});

test("recusa nome vazio, nome longo e quem não entrou", async () => {
  const { t, ana } = await mesa();
  await expect(ana.mutation(api.campanhas.criar, { nome: "   " })).rejects.toThrow("até 60 letras");
  await expect(ana.mutation(api.campanhas.criar, { nome: "a".repeat(61) })).rejects.toThrow("até 60 letras");
  await expect(t.mutation(api.campanhas.criar, { nome: "X" })).rejects.toThrow("Entre com a sua conta");
});

test("o código evita letras parecidas e aceita digitação solta", () => {
  expect(gerarCodigo()).toMatch(/^[2-9A-HJKMNP-Z]{6}$/);
  expect(normalizarCodigo(" k7m-2pq ")).toBe("K7M2PQ");
});