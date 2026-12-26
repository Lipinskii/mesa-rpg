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

test("começa vestida e armada, e as mãos têm limite", async () => {
  const { bia, item } = await mesa();
  const usar = async (chave: string, quantas: number, ...guardar: string[]) =>
    bia.mutation(api.mochila.usar, {
      itemId: (await item(chave))._id,
      quantas,
      guardar: await Promise.all(guardar.map(async (g) => (await item(g))._id)),
    });

  expect((await item("armadura-de-couro")).emUso).toBe(true);
  expect((await item("rapieira")).emUso).toBe(true);
  await usar("adaga", 1);
  await expect(usar("arco-curto", 1)).rejects.toThrow(
    "Faltam mãos: Arco curto ocupa as duas, e você já segura",
  );
  await expect(usar("arco-curto", 1, "adaga")).rejects.toThrow("já segura Rapieira");
  expect((await item("adaga")).emUso).toBe(true); // a recusa desfaz tudo
  await usar("arco-curto", 1, "rapieira", "adaga");
  expect((await item("arco-curto")).emUso).toBe(true);
  expect((await item("rapieira")).emUso).toBe(false);
  expect((await item("armadura-de-couro")).emUso).toBe(true); // o corpo não conta como mão

  await usar("arco-curto", 0);
  await usar("adaga", 2);
  expect(await item("adaga")).toMatchObject({ emUso: true, naMao: 2 });
  await usar("rapieira", 1, "adaga"); // basta guardar uma das duas
  expect((await item("adaga")).emUso).toBe(true);
  expect((await item("adaga")).naMao).toBeUndefined();
  await expect(usar("adaga", 3)).rejects.toThrow("suficiente");
  await expect(usar("flecha", 1)).rejects.toThrow("não se veste nem se empunha");
});

test("adicionar soma ao que já existe, abre pacotes e recusa o que não existe", async () => {
  const { bia, personagemId, item } = await mesa();
  const adicionar = (chave: string, quantidade = 1) =>
    bia.mutation(api.mochila.adicionar, { personagemId, item: chave, quantidade });
  await adicionar("flecha", 5);
  expect((await item("flecha")).quantidade).toBe(25);
  await adicionar("pacote-de-aventureiro");
  expect(await item("pacote-de-aventureiro")).toBeUndefined();
  expect((await item("racao")).quantidade).toBe(15); // 5 do pacote da criação e 10 deste
  await expect(adicionar("nada")).rejects.toThrow("não está no catálogo");
  await expect(adicionar("flecha", 0)).rejects.toThrow("vai de 1");

  await bia.mutation(api.mochila.mudarBonus, { itemId: (await item("adaga"))._id, bonus: 1 });
  await adicionar("adaga"); // a comum não se mistura com a +1
  const { itens } = await bia.query(api.fichas.ver, { personagemId });
  expect(itens.filter((i) => i.item === "adaga").map((i) => [i.quantidade, i.bonus])).toEqual([
    [2, 1],
    [1, undefined],
  ]);
});

test("vestir uma armadura guarda a outra", async () => {
  const { bia, personagemId, item } = await mesa();
  await bia.mutation(api.mochila.adicionar, { personagemId, item: "couro-batido", quantidade: 1 });
  await bia.mutation(api.mochila.usar, { itemId: (await item("couro-batido"))._id, quantas: 1 });
  expect((await item("couro-batido")).emUso).toBe(true);
  expect((await item("armadura-de-couro")).emUso).toBe(false);
});

test("a quantidade para em zero e solta o que estava na mão", async () => {
  const { bia, item } = await mesa();
  const itemId = (await item("adaga"))._id;
  const mudar = (diferenca: number) =>
    bia.mutation(api.mochila.mudarQuantidade, { itemId, diferenca });
  await bia.mutation(api.mochila.usar, {
    itemId, quantas: 2, guardar: [(await item("rapieira"))._id],
  });
  await mudar(-1);
  expect(await item("adaga")).toMatchObject({ quantidade: 1, emUso: true });
  expect((await item("adaga")).naMao).toBeUndefined();
  await mudar(-5);
  expect(await item("adaga")).toMatchObject({ quantidade: 0, emUso: false });
  await expect(bia.mutation(api.mochila.usar, { itemId, quantas: 1 })).rejects.toThrow("suficiente");
  await mudar(3);
  expect((await item("adaga")).quantidade).toBe(3);
});

test("remover tira na hora, e devolver traz de volta como estava", async () => {
  const { bia, item } = await mesa();
  const couro = (await item("armadura-de-couro"))._id;
  const rapieira = (await item("rapieira"))._id;
  await bia.mutation(api.mochila.remover, { itemId: couro });
  await bia.mutation(api.mochila.remover, { itemId: rapieira });
  expect(await item("armadura-de-couro")).toBeUndefined();
  await expect(bia.mutation(api.mochila.usar, { itemId: couro, quantas: 1 })).rejects.toThrow(
    "não está mais na ficha",
  );
  await bia.mutation(api.mochila.devolver, { itemId: couro }); // o primeiro também volta
  expect(await item("armadura-de-couro")).toMatchObject({ emUso: true });

  // As mãos foram ocupadas nesse meio-tempo: a rapieira volta guardada.
  await bia.mutation(api.mochila.usar, { itemId: (await item("arco-curto"))._id, quantas: 1 });
  await bia.mutation(api.mochila.devolver, { itemId: rapieira });
  expect(await item("rapieira")).toMatchObject({ emUso: false });
});

test("item personalizado é conferido, e fica só nesta ficha", async () => {
  const { bia, personagemId } = await mesa();
  const base = { nome: "Lâmina da Costa", resumo: "Brilha perto da água.", categoria: "armas-marciais-corpo" };
  const criar = (item: object, bonus?: number) =>
    bia.mutation(api.mochila.adicionarProprio, {
      personagemId, item: { ...base, ...item }, bonus,
    });
  await criar({ dano: { dados: "1d8", tipo: "corte" }, propriedades: ["acuidade"] }, 2);
  const { itens } = await bia.query(api.fichas.ver, { personagemId });
  expect(itens.at(-1)).toMatchObject({ item: "", bonus: 2, proprio: { nome: "Lâmina da Costa" } });

  await expect(criar({})).rejects.toThrow("Diga o dano");
  await expect(criar({ dano: { dados: "8", tipo: "corte" }, nome: " " })).rejects.toThrow("Dê um nome");
  await expect(criar({ dano: { dados: "d8+1", tipo: "corte" } })).rejects.toThrow("como 1d8");
  await expect(criar({ dano: { dados: "1d8", tipo: "corte" } }, 7)).rejects.toThrow("+1 a +3");
  await expect(criar({ categoria: "escudos", ca: { bonus: 40 } })).rejects.toThrow("de 1 a 10");
  await expect(criar({ categoria: "escudos", ca: { base: 12 } })).rejects.toThrow("categoria");
  await criar({
    categoria: "itens-magicos", vestivel: true, sintonia: true, bonus: { ca: 1 },
  });
  await expect(criar({ categoria: "itens-magicos", bonus: { ca: 9 } })).rejects.toThrow("+1 a +3");
  await expect(criar({ categoria: "geral", vestivel: true })).rejects.toThrow("Só um item mágico");
  await expect(criar({ categoria: "qualquer" })).rejects.toThrow("categoria");
});

test("dinheiro: ganha, gasta e não gasta mais do que tem", async () => {
  const { ana, bia, personagemId } = await mesa();
  const mudar = (moeda: "ouro" | "prata", diferenca: number, quem = bia) =>
    quem.mutation(api.mochila.mudarDinheiro, { personagemId, moeda, diferenca });
  await mudar("prata", 8);
  await mudar("ouro", -5);
  const dinheiro = async () =>
    (await bia.query(api.fichas.ver, { personagemId })).personagem.dinheiro;
  expect(await dinheiro()).toMatchObject({ ouro: 10, prata: 8 });
  await expect(mudar("ouro", -11)).rejects.toThrow("Você só tem 10 de ouro.");
  await expect(mudar("ouro", 1.5)).rejects.toThrow("inteiro");
  await mudar("ouro", 20, ana);
  expect((await bia.query(api.fichas.ver, { personagemId })).mudancas[0]).toMatchObject({
    campo: "Peças de ouro", de: "10", para: "30",
  });
});

test("só o dono e o mestre mexem na mochila", async () => {
  const { ana, caio, personagemId, item } = await mesa();
  const itemId = (await item("sino"))._id;
  for (const tentativa of [
    caio.mutation(api.mochila.remover, { itemId }),
    caio.mutation(api.mochila.mudarQuantidade, { itemId, diferenca: 1 }),
    caio.mutation(api.mochila.adicionar, { personagemId, item: "sino", quantidade: 1 }),
    caio.mutation(api.mochila.mudarDinheiro, { personagemId, moeda: "ouro", diferenca: 1 }),
  ]) {
    await expect(tentativa).rejects.toThrow(NEGADA);
  }
  await ana.mutation(api.mochila.mudarQuantidade, { itemId, diferenca: 1 });
  expect((await item("sino")).quantidade).toBe(2);
});

test("sintonia só em item que pede", async () => {
  const { bia, personagemId, item } = await mesa();
  await bia.mutation(api.mochila.adicionar, { personagemId, item: "capa-de-protecao", quantidade: 1 });
  await bia.mutation(api.mochila.sintonizar, {
    itemId: (await item("capa-de-protecao"))._id, sintonizado: true,
  });
  expect((await item("capa-de-protecao")).sintonizado).toBe(true);
  await expect(
    bia.mutation(api.mochila.sintonizar, { itemId: (await item("sino"))._id, sintonizado: true }),
  ).rejects.toThrow("não precisa de sintonia");
});

test("trocar moedas usa só o que completa, e o valor total não muda", async () => {
  const { bia, caio, personagemId } = await mesa();
  await bia.mutation(api.mochila.mudarDinheiro, { personagemId, moeda: "prata", diferenca: 25 });
  type Moeda = "platina" | "ouro" | "electro" | "prata" | "cobre";
  const trocar = (de: Moeda, para: Moeda, quantidade: number, quem = bia) =>
    quem.mutation(api.mochila.trocarMoedas, { personagemId, de, para, quantidade });
  const dinheiro = async () =>
    (await bia.query(api.fichas.ver, { personagemId })).personagem.dinheiro!;

  await trocar("prata", "ouro", 25);
  expect(await dinheiro()).toMatchObject({ ouro: 17, prata: 5 });
  await trocar("ouro", "cobre", 2);
  expect(await dinheiro()).toMatchObject({ ouro: 15, cobre: 200 });
  await expect(trocar("prata", "ouro", 5)).rejects.toThrow("São precisas 10 de prata para 1 de ouro.");
  await expect(trocar("ouro", "prata", 16)).rejects.toThrow("Você só tem 15 de ouro.");
  await expect(trocar("ouro", "ouro", 1)).rejects.toThrow("diferentes");
  await expect(trocar("ouro", "prata", 1, caio)).rejects.toThrow(NEGADA);
});
