/// <reference types="vite/client" />
import type { Auth } from "convex/server";
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";

vi.mock("@convex-dev/auth/server", () => ({
  getAuthUserId: async (ctx: { auth: Auth }) =>
    (await ctx.auth.getUserIdentity())?.subject ?? null,
}));

const racaInventada = {
  chave: "raca-da-mesa",
  nome: "Raça da mesa",
  resumo: "Inventada pelo mestre.",
  fonte: "Mesa",
  arquivado: false,
  efeitos: [],
  escolhas: [],
};

async function mestreComDuasCampanhas() {
  const t = convexTest(schema, import.meta.glob("./**/*.{ts,js}"));
  const anaId = await t.run((ctx) => ctx.db.insert("users", { nome: "Ana" }));
  const ana = t.withIdentity({ subject: anaId });
  const a = await ana.mutation(api.campanhas.criar, { nome: "A" });
  const b = await ana.mutation(api.campanhas.criar, { nome: "B" });
  await t.mutation(internal.catalogo.semear, {});
  return { t, ana, a, b };
}

test("semear de novo não duplica", async () => {
  const { t, ana } = await mestreComDuasCampanhas();
  expect(await t.mutation(internal.catalogo.semear, {})).toEqual({ novos: 0 });
  const nomes = (await ana.query(api.catalogo.listarRacas, {})).map((raca) => raca.nome);
  expect(nomes.filter((nome) => nome === "Humano")).toHaveLength(1);
});

test("a raça do mestre aparece só na campanha dele", async () => {
  const { t, ana, a, b } = await mestreComDuasCampanhas();
  await t.run((ctx) => ctx.db.insert("racas", { ...racaInventada, campanhaId: a }));
  const chaves = async (campanhaId?: typeof a) =>
    (await ana.query(api.catalogo.listarRacas, { campanhaId })).map((raca) => raca.chave);
  expect(await chaves(a)).toContain("raca-da-mesa");
  expect(await chaves(b)).not.toContain("raca-da-mesa");
  expect(await chaves()).not.toContain("raca-da-mesa");
});

test("semear não desfaz o que foi editado pela tela", async () => {
  const { t, ana } = await mestreComDuasCampanhas();
  const [humano] = await ana.query(api.catalogo.listarRacas, {});
  await t.run((ctx) => ctx.db.patch(humano._id, { nome: "Corrigido", editado: true }));
  await t.mutation(internal.catalogo.semear, {});
  const nomes = (await ana.query(api.catalogo.listarRacas, {})).map((raca) => raca.nome);
  expect(nomes).toContain("Corrigido");
});

test("quem não entrou não vê o catálogo", async () => {
  const { t } = await mestreComDuasCampanhas();
  await expect(t.query(api.catalogo.listarRacas, {})).rejects.toThrow("Entre com a sua conta");
});