/// <reference types="vite/client" />
import type { Auth } from "convex/server";
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import { MAXIMO_DO_TRACO, ateOTraco, escreverTraco, lerTraco, simplificar, tracoVale } from "./regras/desenho";
import schema from "./schema";

vi.mock("@convex-dev/auth/server", () => ({
  getAuthUserId: async (ctx: { auth: Auth }) =>
    (await ctx.auth.getUserIdentity())?.subject ?? null,
}));

const medidas = { largura: 2400, altura: 1200 };

async function mesa() {
  const t = convexTest(schema, import.meta.glob("./**/*.{ts,js}"));
  const pessoa = async (nome: string) =>
    t.withIdentity({ subject: await t.run((ctx) => ctx.db.insert("users", { nome })) });
  const [ana, bia, caio, rui] = [await pessoa("Ana"), await pessoa("Bia"), await pessoa("Caio"), await pessoa("Rui")];
  const campanhaId = await ana.mutation(api.campanhas.criar, { nome: "Costa" });
  const { codigo } = await ana.query(api.campanhas.ver, { campanhaId });
  for (const p of [bia, caio]) await p.mutation(api.campanhas.entrar, { codigo: codigo! });
  const novoMapa = async () =>
    (await ana.mutation(api.mapas.salvar, {
      campanhaId, nome: "Cripta", miniatura: "data:image/webp;base64,AAAA", ...medidas,
      arquivoId: await t.run((ctx) => ctx.storage.store(new Blob(["x"], { type: "image/webp" }))),
    }))!;
  const mapaId = await novoMapa();
  await ana.mutation(api.mapas.porNaMesa, { campanhaId, mapaId });
  const riscar = (quem: typeof ana, traco = "1 1 50 50", cor = "azul", em = mapaId) =>
    quem.mutation(api.desenhos.riscar, { mapaId: em, cor, traco });
  const ver = (quem: typeof ana, em = mapaId) => quem.query(api.desenhos.doMapa, { mapaId: em });
  return { t, ana, bia, caio, rui, campanhaId, mapaId, novoMapa, riscar, ver };
}

test("todos riscam, e cada um apaga só o seu", async () => {
  const { ana, bia, caio, rui, mapaId, riscar, ver } = await mesa();
  await riscar(ana, "1 1 2 2");
  await riscar(bia, "3 3 4 4");
  await riscar(bia, "5 5 6 6");
  await riscar(caio, "7 7 8 8");
  expect((await ver(bia)).map((d) => d.meu)).toEqual([false, true, true, false]);
  await expect(riscar(rui)).rejects.toThrow("não participa");
  const daAna = (await ver(bia))[0]._id;
  await expect(bia.mutation(api.desenhos.apagar, { desenhoId: daAna })).rejects.toThrow("só pode apagar os seus");
  await expect(bia.mutation(api.desenhos.limpar, { mapaId, deTodos: true })).rejects.toThrow("Só o mestre");
  await bia.mutation(api.desenhos.desfazer, { mapaId });
  expect((await ver(ana)).map((d) => d.traco)).toEqual(["1 1 2 2", "3 3 4 4", "7 7 8 8"]);
  await bia.mutation(api.desenhos.limpar, { mapaId });
  await bia.mutation(api.desenhos.desfazer, { mapaId }); // nada para desfazer não é erro
  expect(await ver(ana)).toHaveLength(2);
  const doCaio = (await ver(ana))[1]._id;
  await ana.mutation(api.desenhos.apagar, { desenhoId: doCaio });
  await caio.mutation(api.desenhos.apagar, { desenhoId: doCaio }); // já tinha sumido
  await ana.mutation(api.desenhos.limpar, { mapaId, deTodos: true });
  expect(await ver(ana)).toEqual([]);
});

test("o mestre prepara antes; o jogador só alcança o mapa da mesa", async () => {
  const { t, ana, bia, campanhaId, novoMapa, riscar, ver } = await mesa();
  const outro = await novoMapa();
  await riscar(ana, "1 1 2 2", "verde", outro);
  await expect(riscar(bia, "1 1 2 2", "verde", outro)).rejects.toThrow("mudou");
  expect(await ver(bia, outro)).toEqual([]);
  const lista = await ana.query(api.mapas.listar, { campanhaId });
  expect(lista.map((m) => [m._id === outro, m.desenhado])).toEqual([[true, true], [false, false]]);
  await ana.mutation(api.mapas.apagar, { mapaId: outro });
  expect(await t.run((ctx) => ctx.db.query("desenhos").collect())).toEqual([]);
});

test("risco estragado, cor inventada e desenhos demais são recusados", async () => {
  const { t, ana, mapaId, riscar } = await mesa();
  for (const traco of ["", "1 1", "1 1 2", "1 1 -2 2", "a b c d", "1 1 2401 5", "1 1" + " 9 9".repeat(800)])
    await expect(riscar(ana, traco)).rejects.toThrow("não pôde");
  await expect(riscar(ana, "1 1 2 2", "#fff")).rejects.toThrow("não pôde");
  await t.run(async (ctx) => {
    const autorId = await ctx.db.insert("users", { nome: "X" });
    for (let i = 0; i < 200; i++) await ctx.db.insert("desenhos", { mapaId, autorId, cor: "azul", traco: "1 1 2 2" });
  });
  await expect(riscar(ana)).rejects.toThrow("demais");
});

test("as contas do risco", () => {
  const reta = Array.from({ length: 50 }, (_, x) => ({ x, y: 10 }));
  expect(simplificar(reta, 1)).toEqual([reta[0], reta[49]]);
  expect(simplificar([{ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 20, y: 0 }], 1)).toHaveLength(3);
  expect(escreverTraco([{ x: 5.4, y: -3 }], medidas, 1)).toBe("5 0 5 0");
  const rabisco = Array.from({ length: 5000 }, (_, i) => ({ x: (i * 37) % 2400, y: (i * 91) % 1200 }));
  const texto = escreverTraco(rabisco, medidas, 1);
  expect(texto.length).toBeLessThanOrEqual(MAXIMO_DO_TRACO);
  expect(tracoVale(texto, medidas)).toBe(true);
  expect(lerTraco("1 2 3 4")).toEqual([{ x: 1, y: 2 }, { x: 3, y: 4 }]);
  expect(ateOTraco({ x: 5, y: 8 }, "0 0 10 0")).toBe(8);
});
