/// <reference types="vite/client" />
import type { Auth } from "convex/server";
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { itens } from "./dados/itens";
import { druida } from "./regras/exemplos";
import { montarFicha } from "./regras/ficha";
import { numerosDaMesa } from "./regras/mesa";
import schema from "./schema";

vi.mock("@convex-dev/auth/server", () => ({
  getAuthUserId: async (ctx: { auth: Auth }) =>
    (await ctx.auth.getUserIdentity())?.subject ?? null,
}));

test("os custos citam magias do item, e a base é uma arma que existe", () => {
  for (const item of itens) {
    for (const [magia, { cargas }] of Object.entries(item.custos ?? {})) {
      expect(item.magias, item.nome).toContain(magia);
      expect(cargas, item.nome).toBeLessThanOrEqual(item.cargas!.total);
    }
    if (item.raridade && item.categoria.startsWith("armas-")) {
      expect(itens.find((i) => i.chave === item.base)?.categoria, item.nome).toBe(item.categoria);
    }
  }
});

async function ficha(escolhas: object) {
  const t = convexTest(schema, import.meta.glob("./**/*.{ts,js}"));
  await t.mutation(internal.catalogo.semear, {});
  const bia = t.withIdentity({ subject: await t.run((ctx) => ctx.db.insert("users", { nome: "Bia" })) });
  const personagemId = await bia.mutation(api.personagens.comecar, {});
  await bia.mutation(api.personagens.salvar, { personagemId, mudancas: escolhas });
  await bia.mutation(api.personagens.concluir, { personagemId });
  const catalogo = await bia.query(api.catalogo.paraCriacao, {});
  const pegar = async (item: string) => {
    await bia.mutation(api.mochila.adicionar, { personagemId, item, quantidade: 1 });
    return (await bia.query(api.fichas.ver, { personagemId })).itens.find((i) => i.item === item)!._id;
  };
  const numeros = async () => {
    const { personagem, itens: meus } = await bia.query(api.fichas.ver, { personagemId });
    const montada = montarFicha(personagem, catalogo);
    return { ...numerosDaMesa(personagem, montada, meus, catalogo), pv: montada.pv! };
  };
  return { bia, personagemId, pegar, numeros };
}

test("o que fixa um atributo vale em uso e com sintonia, e sai quando se tira", async () => {
  const { bia, pegar, numeros } = await ficha(druida);
  const antes = await numeros();
  const forca = async () => (await numeros()).atributos.find((a) => a.chave === "forca")!;
  const cinto = await pegar("cinto-de-forca-do-gigante-da-colina");
  await bia.mutation(api.mochila.usar, { itemId: cinto, quantas: 1 });
  expect((await forca()).valor).toBe(antes.atributos[0].valor);
  await bia.mutation(api.mochila.sintonizar, { itemId: cinto, sintonizado: true });
  expect(await forca()).toMatchObject({ valor: 21, mod: 5, origem: expect.stringContaining("item em uso") });
  await bia.mutation(api.mochila.remover, { itemId: cinto });
  expect((await forca()).valor).toBe(antes.atributos[0].valor);
  await bia.mutation(api.mochila.devolver, { itemId: cinto });
  expect((await forca()).valor).toBe(21);

  const amuleto = await pegar("amuleto-da-saude");
  await bia.mutation(api.mochila.usar, { itemId: amuleto, quantas: 1 });
  await bia.mutation(api.mochila.sintonizar, { itemId: amuleto, sintonizado: true });
  const con = antes.atributos.find((a) => a.chave === "constituicao")!.mod;
  expect((await numeros()).pv).toBe(antes.pv + (4 - con) * druida.nivel);
  await bia.mutation(api.mochila.usar, { itemId: amuleto, quantas: 0 });
  expect((await numeros()).pv).toBe(antes.pv);
});

test("a arma mágica usa a proficiência da arma comum, e o bônus espera a sintonia", async () => {
  const { bia, personagemId, pegar, numeros } = await ficha(druida);
  for (const i of (await bia.query(api.fichas.ver, { personagemId })).itens.filter((x) => x.emUso)) {
    await bia.mutation(api.mochila.usar, { itemId: i._id, quantas: 0 });
  }
  const itemId = await pegar("cimitarra-da-velocidade");
  const comum = await pegar("cimitarra");
  const acerto = async (qual: string) => Number((await numeros()).ataques.find((a) => a.nome.startsWith(qual))!.acerto.replace("−", "-"));
  await bia.mutation(api.mochila.usar, { itemId: comum, quantas: 1 });
  const base = await acerto("Cimitarra");
  await bia.mutation(api.mochila.usar, { itemId: comum, quantas: 0 });
  await bia.mutation(api.mochila.usar, { itemId, quantas: 1 });
  expect(await acerto("Cimitarra da velocidade")).toBe(base);
  await bia.mutation(api.mochila.sintonizar, { itemId, sintonizado: true });
  expect(await acerto("Cimitarra da velocidade")).toBe(base + 2);
});
