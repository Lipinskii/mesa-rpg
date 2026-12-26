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

async function mesaComCampanha() {
  const pessoas = await mesa();
  const id = await pessoas.ana.mutation(api.campanhas.criar, { nome: "Costa" });
  const { codigo } = await pessoas.ana.query(api.campanhas.ver, { campanhaId: id });
  return { ...pessoas, id, codigo: codigo! };
}

test("entrar duas vezes não duplica, e o mestre continua mestre", async () => {
  const { ana, bia, id, codigo } = await mesaComCampanha();
  expect(await bia.mutation(api.campanhas.entrar, { codigo: ` ${codigo.toLowerCase()} ` })).toBe(id);
  await bia.mutation(api.campanhas.entrar, { codigo });
  await ana.mutation(api.campanhas.entrar, { codigo });

  const vista = await ana.query(api.campanhas.ver, { campanhaId: id });
  expect(vista.participantes).toEqual([
    { nome: "Ana", papel: "mestre" },
    { nome: "Bia", papel: "jogador" },
  ]);
});

test("só o mestre recebe o código", async () => {
  const { ana, bia, id, codigo } = await mesaComCampanha();
  await bia.mutation(api.campanhas.entrar, { codigo });
  expect((await ana.query(api.campanhas.ver, { campanhaId: id })).codigo).toBe(codigo);
  expect((await bia.query(api.campanhas.ver, { campanhaId: id })).codigo).toBeNull();
});

test("quem não participa não vê, nem com endereço inventado", async () => {
  const { caio, id } = await mesaComCampanha();
  const recusa = "Você não participa desta campanha.";
  await expect(caio.query(api.campanhas.ver, { campanhaId: id })).rejects.toThrow(recusa);
  await expect(caio.query(api.campanhas.ver, { campanhaId: "abc" })).rejects.toThrow(recusa);
});

test("código errado ou vazio é recusado", async () => {
  const { bia } = await mesaComCampanha();
  const recusa = "Nenhuma campanha tem esse código";
  await expect(bia.mutation(api.campanhas.entrar, { codigo: "" })).rejects.toThrow(recusa);
  await expect(bia.mutation(api.campanhas.entrar, { codigo: "AAAAAAA" })).rejects.toThrow(recusa);
});

test("o jogador sai da campanha e pode voltar com o código", async () => {
  const { bia, id, codigo } = await mesaComCampanha();
  await bia.mutation(api.campanhas.entrar, { codigo });
  await bia.mutation(api.campanhas.sair, { campanhaId: id });
  expect(await bia.query(api.campanhas.minhas, {})).toEqual([]);

  await bia.mutation(api.campanhas.entrar, { codigo });
  expect(await bia.query(api.campanhas.minhas, {})).toHaveLength(1);
});

test("o mestre não sai, e quem não participa é recusado", async () => {
  const { ana, caio, id } = await mesaComCampanha();
  await expect(ana.mutation(api.campanhas.sair, { campanhaId: id })).rejects.toThrow(
    "O mestre não pode sair da própria campanha.",
  );
  await expect(caio.mutation(api.campanhas.sair, { campanhaId: id })).rejects.toThrow(
    "Você não participa desta campanha.",
  );
});