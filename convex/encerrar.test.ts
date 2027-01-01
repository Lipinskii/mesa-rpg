/// <reference types="vite/client" />
import type { Auth } from "convex/server";
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

vi.mock("@convex-dev/auth/server", () => ({
  getAuthUserId: async (ctx: { auth: Auth }) =>
    (await ctx.auth.getUserIdentity())?.subject ?? null,
}));

async function mesa() {
  const t = convexTest(schema, import.meta.glob("./**/*.{ts,js}"));
  const pessoa = async (nome: string) =>
    t.withIdentity({ subject: await t.run((ctx) => ctx.db.insert("users", { nome })) });
  const [ana, bia, caio] = [await pessoa("Ana"), await pessoa("Bia"), await pessoa("Caio")];
  const campanhaId = await ana.mutation(api.campanhas.criar, { nome: "Costa" });
  const { codigo } = await ana.query(api.campanhas.ver, { campanhaId });
  await bia.mutation(api.campanhas.entrar, { codigo: codigo! });
  const documentoId = await ana.mutation(api.documentos.criar, { campanhaId, titulo: "Carta", texto: "Oi" } as never);
  return { t, ana, bia, caio, campanhaId, codigo: codigo!, documentoId };
}

test("passar o papel de mestre troca os dois e leva tudo junto", async () => {
  const { t, ana, bia, campanhaId } = await mesa();
  expect((await bia.query(api.campanhas.ver, { campanhaId })).jogadores).toEqual([]);
  const { jogadores } = await ana.query(api.campanhas.ver, { campanhaId });
  expect(jogadores).toMatchObject([{ nome: "Bia" }]);
  const passar = (quem: typeof ana, para = jogadores[0].id) =>
    quem.mutation(api.campanhas.passarMestre, { campanhaId, para });
  await expect(passar(bia)).rejects.toThrow("Só o mestre");
  const outra = await bia.mutation(api.campanhas.criar, { nome: "Outra" });
  await expect(bia.mutation(api.campanhas.passarMestre, { campanhaId: outra, para: jogadores[0].id })).rejects.toThrow("não está mais");

  const ficha = await ana.mutation(api.personagens.comecar, { campanhaId });
  await passar(ana);
  expect(await bia.query(api.campanhas.ver, { campanhaId })).toMatchObject({ papel: "mestre", codigo: expect.any(String), jogadores: [{ nome: "Ana" }] });
  expect(await ana.query(api.campanhas.ver, { campanhaId })).toMatchObject({ papel: "jogador", codigo: null });
  await expect(ana.query(api.fichas.daCampanha, { campanhaId })).rejects.toThrow("Só o mestre");
  expect(await bia.query(api.fichas.daCampanha, { campanhaId })).toEqual([]);
  // A ficha continua da Ana, e a nova mestre a vê.
  expect(await bia.query(api.personagens.verRascunho, { personagemId: ficha })).toMatchObject({ _id: ficha });
  await expect(passar(ana)).rejects.toThrow("Só o mestre");
  await ana.mutation(api.campanhas.sair, { campanhaId });
  const mestres = (await t.run((ctx) => ctx.db.query("participacoes").collect())).filter((p) => p.campanhaId === campanhaId && p.papel === "mestre");
  expect(mestres).toHaveLength(1);
});

test("encerrar deixa para consulta, e reabrir volta ao normal", async () => {
  const { ana, bia, caio, campanhaId, codigo } = await mesa();
  const ficha = await bia.mutation(api.personagens.comecar, { campanhaId });
  await ana.mutation(api.combate.comecar, { campanhaId });
  await expect(bia.mutation(api.campanhas.encerrar, { campanhaId })).rejects.toThrow("Só o mestre");
  await expect(ana.mutation(api.campanhas.apagar, { campanhaId })).rejects.toThrow("Encerre a campanha antes");
  await ana.mutation(api.campanhas.encerrar, { campanhaId });
  expect(await bia.query(api.campanhas.minhas, {})).toMatchObject([{ nome: "Costa", encerrada: true }]);
  await expect(caio.mutation(api.campanhas.entrar, { codigo })).rejects.toThrow("foi encerrada");
  await expect(ana.mutation(api.combate.comecar, { campanhaId })).rejects.toThrow("está encerrada");
  await expect(bia.mutation(api.personagens.comecar, { campanhaId })).rejects.toThrow("está encerrada");
  expect(await ana.query(api.documentos.doMestre, { campanhaId })).toHaveLength(1);

  // A ficha pode ir para outra campanha sem sair desta antes.
  const nova = await bia.mutation(api.campanhas.criar, { nome: "Nova" });
  await bia.mutation(api.personagens.ligar, { personagemId: ficha, campanhaId: nova });
  await expect(bia.mutation(api.personagens.ligar, { personagemId: ficha, campanhaId })).rejects.toThrow("está encerrada");
  await ana.mutation(api.campanhas.reabrir, { campanhaId });
  await expect(bia.mutation(api.personagens.ligar, { personagemId: ficha, campanhaId })).rejects.toThrow("outra campanha");
  await caio.mutation(api.campanhas.entrar, { codigo });
});

test("apagar de vez some com mapas e documentos, e deixa as fichas", async () => {
  vi.useFakeTimers();
  const { t, ana, bia, campanhaId } = await mesa();
  const ficha = await bia.mutation(api.personagens.comecar, { campanhaId });
  await t.run(async (ctx) => {
    const arquivoId = await ctx.storage.store(new Blob(["x"]));
    await ctx.db.insert("mapas", { campanhaId, nome: "Cripta", arquivoId, miniatura: "", largura: 10, altura: 10 });
  });
  await ana.mutation(api.campanhas.encerrar, { campanhaId });
  await ana.mutation(api.campanhas.apagar, { campanhaId });
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  vi.useRealTimers();
  await t.run(async (ctx) => {
    for (const tabela of ["campanhas", "participacoes", "mapas", "documentos", "entregas"] as const) {
      expect([tabela, (await ctx.db.query(tabela).collect()).length]).toEqual([tabela, 0]);
    }
    expect(await ctx.db.system.query("_storage").collect()).toEqual([]);
  });
  expect(await bia.query(api.personagens.meus, {})).toMatchObject([{ id: ficha, campanha: null }]);
  expect(await ana.query(api.campanhas.minhas, {})).toEqual([]);
});
