/// <reference types="vite/client" />
import type { Auth } from "convex/server";
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { comQuem, nomeCompleto } from "./regras/documentos";
import schema from "./schema";

vi.mock("@convex-dev/auth/server", () => ({
  getAuthUserId: async (ctx: { auth: Auth }) =>
    (await ctx.auth.getUserIdentity())?.subject ?? null,
}));

async function mesa() {
  const t = convexTest(schema, import.meta.glob("./**/*.{ts,js}"));
  const pessoa = async (nome: string) => {
    const id = await t.run((ctx) => ctx.db.insert("users", { nome }));
    return Object.assign(t.withIdentity({ subject: id }), { id });
  };
  const [ana, bia, caio, rui] = [await pessoa("Ana"), await pessoa("Bia"), await pessoa("Caio"), await pessoa("Rui")];
  const campanhaId = await ana.mutation(api.campanhas.criar, { nome: "Costa" });
  const { codigo } = await ana.query(api.campanhas.ver, { campanhaId });
  for (const p of [bia, caio]) await p.mutation(api.campanhas.entrar, { codigo: codigo! });
  const documentoId = await ana.mutation(api.documentos.criar, { campanhaId, titulo: " Carta ", texto: "Vá sozinha." });
  const guardar = (tipo = "image/webp", bytes = 10) =>
    t.run((ctx) => ctx.storage.store(new Blob([new Uint8Array(bytes)], { type: tipo })));
  const anexar = async (arquivoId?: Id<"_storage">) =>
    ana.mutation(api.documentos.anexar, { documentoId, arquivoId: arquivoId ?? (await guardar()), largura: 800, altura: 600 });
  const existe = (id: Id<"_storage">) => t.run(async (ctx) => (await ctx.db.system.get("_storage", id)) !== null);
  const entregar = (quem: typeof ana, ...para: Id<"users">[]) =>
    quem.mutation(api.documentos.entregar, { documentoId, para });
  return { t, ana, bia, caio, rui, campanhaId, documentoId, guardar, anexar, existe, entregar };
}

test("o documento nasce guardado e só aparece para quem recebeu", async () => {
  const { ana, bia, caio, rui, campanhaId, documentoId, entregar } = await mesa();
  const ver = (quem: typeof ana) => quem.query(api.documentos.ver, { documentoId });
  const novos = (quem: typeof ana) => quem.query(api.documentos.novos, { campanhaId });
  await expect(ver(bia)).rejects.toThrow("não está com você");
  await expect(bia.query(api.documentos.doMestre, { campanhaId })).rejects.toThrow("Só o mestre");
  await entregar(ana, bia.id);
  await entregar(ana, bia.id); // de novo não repete
  expect(await novos(bia)).toEqual([{ _id: documentoId, titulo: "Carta" }]);
  expect(await novos(caio)).toEqual([]);
  await expect(ver(caio)).rejects.toThrow("não está com você");
  await expect(ver(rui)).rejects.toThrow("não participa");
  expect(await ver(bia)).toMatchObject({ titulo: "Carta", texto: "Vá sozinha.", mestre: false, visto: false, de: null });
  await bia.mutation(api.documentos.abriu, { documentoId });
  expect(await novos(bia)).toEqual([]);
  expect(await bia.query(api.documentos.meus, { campanhaId })).toMatchObject([{ titulo: "Carta", visto: true }]);
  expect((await ana.query(api.documentos.doMestre, { campanhaId }))[0]).toMatchObject({ com: [{ usuarioId: bia.id, visto: true }] });
  await ana.mutation(api.documentos.recolher, { documentoId, de: [bia.id] });
  await expect(ver(bia)).rejects.toThrow("não está com você");
});

test("quem recebeu mostra a outros; quem não recebeu, não", async () => {
  const { ana, bia, caio, rui, documentoId, entregar } = await mesa();
  await expect(entregar(bia, caio.id)).rejects.toThrow("não está com você");
  await entregar(ana, bia.id);
  await entregar(bia, caio.id, bia.id);
  const doCaio = await caio.query(api.documentos.ver, { documentoId });
  expect(doCaio.de).toBe("Bia");
  expect(doCaio.com.map((c) => c.visto)).toEqual([null, null]); // quem já abriu só o mestre sabe
  await expect(entregar(bia, rui.id)).rejects.toThrow("não joga mais");
  await expect(entregar(ana, ana.id)).rejects.toThrow("não joga mais");
  for (const pedido of [
    bia.mutation(api.documentos.recolher, { documentoId, de: [caio.id] }),
    bia.mutation(api.documentos.mudar, { documentoId, titulo: "X", texto: "" }),
    bia.mutation(api.documentos.pedirEnvio, { documentoId }),
    bia.mutation(api.documentos.apagar, { documentoId }),
  ]) await expect(pedido).rejects.toThrow("Só o mestre");
});

test("as imagens entram, saem e liberam o espaço", async () => {
  const { ana, bia, documentoId, guardar, anexar, existe } = await mesa();
  const primeiro = await guardar();
  expect(await anexar(primeiro)).toBe(true);
  await expect(anexar(primeiro)).rejects.toThrow("não terminou");
  for (const ruim of [await guardar("text/html"), await guardar("image/webp", 3_000_001)]) {
    expect(await anexar(ruim)).toBe(false);
    expect(await existe(ruim)).toBe(false);
  }
  const { anexos } = await ana.query(api.documentos.ver, { documentoId });
  expect(anexos).toMatchObject([{ largura: 800, altura: 600 }]);
  await expect(bia.mutation(api.documentos.desanexar, { anexoId: anexos[0]._id })).rejects.toThrow("não está com você");
  await ana.mutation(api.documentos.desanexar, { anexoId: anexos[0]._id });
  expect(await existe(primeiro)).toBe(false);
  for (let i = 0; i < 10; i++) await anexar();
  await expect(ana.mutation(api.documentos.pedirEnvio, { documentoId })).rejects.toThrow("até 10");
});

test("apagar limpa tudo, e quem sai da campanha deixa o que recebeu", async () => {
  const { t, ana, bia, caio, campanhaId, documentoId, guardar, anexar, existe, entregar } = await mesa();
  const arquivoId = await guardar();
  await anexar(arquivoId);
  await entregar(ana, bia.id, caio.id);
  await bia.mutation(api.campanhas.sair, { campanhaId });
  expect((await ana.query(api.documentos.doMestre, { campanhaId }))[0].com).toHaveLength(1);
  await ana.mutation(api.documentos.apagar, { documentoId });
  expect(await existe(arquivoId)).toBe(false);
  for (const tabela of ["documentos", "anexos", "entregas"] as const)
    expect(await t.run((ctx) => ctx.db.query(tabela).collect())).toEqual([]);
});

test("título e texto têm limites", async () => {
  const { ana, campanhaId } = await mesa();
  const criar = (titulo: string, texto = "") => ana.mutation(api.documentos.criar, { campanhaId, titulo, texto });
  await expect(criar("  ")).rejects.toThrow("título");
  await expect(criar("a".repeat(81))).rejects.toThrow("título");
  await expect(criar("Livro", "a".repeat(10_001))).rejects.toThrow("10000 letras");
});

test("os nomes de quem recebeu", () => {
  const p = [{ id: "b", nome: "Bia", personagens: ["Nim"] }, { id: "c", nome: "Caio", personagens: ["Lia", "Kor"] }, { id: "d", nome: "Davi", personagens: [] }];
  expect(p.map(nomeCompleto)).toEqual(["Nim (Bia)", "Lia e Kor (Caio)", "Davi"]);
  const com = (...ids: string[]) => comQuem(p, ids.map((usuarioId) => ({ usuarioId })));
  expect([com(), com("b"), com("b", "d"), com("b", "c", "d")]).toEqual(["Guardado, só você vê", "Com Nim", "Com Nim e Davi", "Com todo o grupo"]);
});

test("o PDF entra com as páginas, até 5 MB", async () => {
  const { ana, documentoId, campanhaId, guardar, existe } = await mesa();
  const anexar = (arquivoId: Id<"_storage">, paginas?: number) =>
    ana.mutation(api.documentos.anexar, { documentoId, arquivoId, largura: 600, altura: 800, paginas, nome: "diario.pdf" });
  expect(await anexar(await guardar("application/pdf", 4_000_000), 4)).toBe(true);
  for (const [tipo, bytes, paginas] of [["application/pdf", 5_000_001, 2], ["image/webp", 10, 2], ["application/pdf", 10, 0], ["application/pdf", 10, undefined]] as const) {
    const ruim = await guardar(tipo, bytes);
    expect(await anexar(ruim, paginas)).toBe(false);
    expect(await existe(ruim)).toBe(false);
  }
  const { anexos } = await ana.query(api.documentos.ver, { documentoId });
  expect(anexos).toMatchObject([{ paginas: 4, nome: "diario.pdf" }]);
  expect((await ana.query(api.documentos.doMestre, { campanhaId }))[0]).toMatchObject({ imagens: 0, pdfs: 1 });
  await expect(ana.mutation(api.documentos.mostrarNaTv, { campanhaId, anexoId: anexos[0]._id })).rejects.toThrow("só imagens");
});

test("a imagem vai para a TV sem entregar o documento, e o mapa a tira", async () => {
  const { t, ana, bia, rui, campanhaId, documentoId, anexar } = await mesa();
  await anexar();
  const naTv = (quem: typeof ana) => quem.query(api.documentos.naTv, { campanhaId });
  const [{ _id: anexoId }] = (await ana.query(api.documentos.ver, { documentoId })).anexos;
  await expect(bia.mutation(api.documentos.mostrarNaTv, { campanhaId, anexoId })).rejects.toThrow("Só o mestre");
  await ana.mutation(api.documentos.mostrarNaTv, { campanhaId, anexoId });
  expect(await naTv(ana)).toMatchObject({ titulo: "Carta", largura: 800 });
  expect(await naTv(bia)).toMatchObject({ titulo: null, largura: 800 });
  await expect(naTv(rui)).rejects.toThrow("não participa");
  await expect(bia.query(api.documentos.ver, { documentoId })).rejects.toThrow("não está com você");
  const outra = await ana.mutation(api.campanhas.criar, { nome: "Outra" });
  await expect(ana.mutation(api.documentos.mostrarNaTv, { campanhaId: outra, anexoId })).rejects.toThrow("outra campanha");
  const mapaId = (await ana.mutation(api.mapas.salvar, {
    campanhaId, nome: "Cripta", miniatura: "data:image/webp;base64,AAAA", largura: 100, altura: 100,
    arquivoId: await t.run((ctx) => ctx.storage.store(new Blob(["x"], { type: "image/webp" }))),
  }))!;
  await ana.mutation(api.mapas.porNaMesa, { campanhaId, mapaId });
  expect(await naTv(ana)).toBeNull();
  await ana.mutation(api.documentos.mostrarNaTv, { campanhaId, anexoId });
  await ana.mutation(api.documentos.desanexar, { anexoId });
  expect(await naTv(ana)).toBeNull();
});
