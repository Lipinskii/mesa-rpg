/// <reference types="vite/client" />
import type { Auth } from "convex/server";
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { ajusteDaGrade, gradeDoAjuste, gradeVale, linhasDaGrade, quadradosDe } from "./regras/mapa";
import schema from "./schema";

vi.mock("@convex-dev/auth/server", () => ({
  getAuthUserId: async (ctx: { auth: Auth }) =>
    (await ctx.auth.getUserIdentity())?.subject ?? null,
}));

const mini = "data:image/webp;base64,AAAA";

async function mesa() {
  const t = convexTest(schema, import.meta.glob("./**/*.{ts,js}"));
  const pessoa = async (nome: string) =>
    t.withIdentity({ subject: await t.run((ctx) => ctx.db.insert("users", { nome })) });
  const [ana, bia, rui] = [await pessoa("Ana"), await pessoa("Bia"), await pessoa("Rui")];
  const campanhaId = await ana.mutation(api.campanhas.criar, { nome: "Costa" });
  const { codigo } = await ana.query(api.campanhas.ver, { campanhaId });
  await bia.mutation(api.campanhas.entrar, { codigo: codigo! });
  const guardar = (tipo = "image/webp", bytes = 10) =>
    t.run((ctx) => ctx.storage.store(new Blob([new Uint8Array(bytes)], { type: tipo })));
  const enviar = async (nome = "Cripta", arquivoId?: Id<"_storage">) =>
    ana.mutation(api.mapas.salvar, {
      campanhaId, nome, miniatura: mini, largura: 2400, altura: 1200, arquivoId: arquivoId ?? (await guardar()),
    });
  const existe = (id: Id<"_storage">) => t.run(async (ctx) => (await ctx.db.system.get("_storage", id)) !== null);
  return { ana, bia, rui, campanhaId, guardar, enviar, existe };
}

test("o jogador só vê o mapa que está na mesa", async () => {
  const { ana, bia, rui, campanhaId, enviar } = await mesa();
  const mapaId = (await enviar())!;
  expect(await bia.query(api.mapas.daMesa, { campanhaId })).toBeNull();
  await expect(bia.query(api.mapas.listar, { campanhaId })).rejects.toThrow("Só o mestre");
  await expect(bia.query(api.mapas.ver, { mapaId })).rejects.toThrow("Só o mestre");
  await ana.mutation(api.mapas.porNaMesa, { campanhaId, mapaId });
  const visto = await bia.query(api.mapas.daMesa, { campanhaId });
  expect(visto).toMatchObject({ nome: "Cripta", largura: 2400 });
  expect(visto!.url).toContain("http");
  await expect(rui.query(api.mapas.daMesa, { campanhaId })).rejects.toThrow("não participa");
  await ana.mutation(api.mapas.porNaMesa, { campanhaId });
  expect(await bia.query(api.mapas.daMesa, { campanhaId })).toBeNull();
});

test("só o mestre envia, muda, troca e apaga", async () => {
  const { bia, campanhaId, guardar, enviar } = await mesa();
  const mapaId = (await enviar())!;
  const arquivoId = await guardar();
  for (const pedido of [
    bia.mutation(api.mapas.pedirEnvio, { campanhaId }),
    bia.mutation(api.mapas.salvar, { campanhaId, arquivoId, nome: "X", miniatura: mini, largura: 1, altura: 1 }),
    bia.mutation(api.mapas.mudar, { mapaId, nome: "X" }),
    bia.mutation(api.mapas.porNaMesa, { campanhaId, mapaId }),
    bia.mutation(api.mapas.apagar, { mapaId }),
  ]) await expect(pedido).rejects.toThrow("Só o mestre");
});

test("o arquivo que não serve é recusado e some do espaço", async () => {
  const { enviar, guardar, existe } = await mesa();
  for (const arquivoId of [await guardar("application/pdf"), await guardar("image/webp", 3_000_001)]) {
    expect(await enviar("Ruim", arquivoId)).toBeNull();
    expect(await existe(arquivoId)).toBe(false);
  }
  const bom = await guardar();
  await enviar("Bom", bom);
  await expect(enviar("De novo", bom)).rejects.toThrow("envio");
});

test("apagar tira da mesa e libera o espaço; há um limite de mapas", async () => {
  const { ana, campanhaId, guardar, enviar, existe } = await mesa();
  const arquivoId = await guardar();
  const mapaId = (await enviar("Cripta", arquivoId))!;
  await ana.mutation(api.mapas.porNaMesa, { campanhaId, mapaId });
  await ana.mutation(api.mapas.apagar, { mapaId });
  expect(await existe(arquivoId)).toBe(false);
  expect(await ana.query(api.mapas.daMesa, { campanhaId })).toBeNull();
  for (let i = 0; i < 30; i++) await enviar(`Mapa ${i}`);
  await expect(ana.mutation(api.mapas.pedirEnvio, { campanhaId })).rejects.toThrow("30 mapas");
  expect(await enviar("A mais")).toBeNull();
});

test("um mapa de outra campanha não entra na mesa", async () => {
  const { ana, enviar } = await mesa();
  const mapaId = (await enviar())!;
  const outra = await ana.mutation(api.campanhas.criar, { nome: "Outra" });
  await expect(ana.mutation(api.mapas.porNaMesa, { campanhaId: outra, mapaId })).rejects.toThrow("outra campanha");
});

test("o grid salva, muda e sai; valores impossíveis são recusados", async () => {
  const { ana, enviar } = await mesa();
  const mapaId = (await enviar())!;
  const grade = { lado: 100, x: 10, y: -20 };
  await ana.mutation(api.mapas.mudar, { mapaId, nome: " Cripta 2 ", grade });
  expect(await ana.query(api.mapas.ver, { mapaId })).toMatchObject({ nome: "Cripta 2", grade });
  await ana.mutation(api.mapas.mudar, { mapaId, nome: "Cripta" });
  expect((await ana.query(api.mapas.ver, { mapaId }))!.grade).toBeUndefined();
  for (const lado of [0, -5, 2, 9999, Infinity])
    await expect(ana.mutation(api.mapas.mudar, { mapaId, nome: "C", grade: { lado, x: 0, y: 0 } })).rejects.toThrow("quadrados");
});

test("as contas do grid", () => {
  const m = { largura: 2400, altura: 1200 };
  const grade = gradeDoAjuste(m, { colunas: 24, tamanho: 0, x: 0.1, y: -0.2 });
  expect(grade).toEqual({ lado: 100, x: 10, y: -20 });
  expect(quadradosDe(m, grade)).toEqual({ colunas: 24, linhas: 12 });
  const a = { colunas: 23, tamanho: 1.5, x: -0.25, y: 0.4 };
  const volta = ajusteDaGrade(m, gradeDoAjuste(m, a));
  for (const k of ["colunas", "tamanho", "x", "y"] as const) expect(volta[k]).toBeCloseTo(a[k]);
  const { verticais, horizontais } = linhasDaGrade(m, grade);
  expect([verticais[0], verticais.length, horizontais[0], horizontais.length]).toEqual([10, 24, 80, 12]);
  expect(gradeVale(m, grade)).toBe(true);
});
