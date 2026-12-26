/// <reference types="vite/client" />
import type { Auth } from "convex/server";
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { barbaro, druida, ladina } from "./regras/exemplos";
import type { Escolhas } from "./regras/ficha";
import schema from "./schema";

vi.mock("@convex-dev/auth/server", () => ({
  getAuthUserId: async (ctx: { auth: Auth }) =>
    (await ctx.auth.getUserIdentity())?.subject ?? null,
}));

const NEGADA = "Esta ficha não existe ou não é sua.";

/** Ana é mestra da campanha. Bia e Caio jogam nela. A ficha é da Bia. */
async function mesaComFicha() {
  const t = convexTest(schema, import.meta.glob("./**/*.{ts,js}"));
  const pessoa = async (nome: string) => {
    const id = await t.run((ctx) => ctx.db.insert("users", { nome }));
    return t.withIdentity({ subject: id });
  };
  const ana = await pessoa("Ana");
  const bia = await pessoa("Bia");
  const caio = await pessoa("Caio");

  const campanhaId = await ana.mutation(api.campanhas.criar, { nome: "Costa" });
  const { codigo } = await ana.query(api.campanhas.ver, { campanhaId });
  await bia.mutation(api.campanhas.entrar, { codigo: codigo! });
  await caio.mutation(api.campanhas.entrar, { codigo: codigo! });

  const personagemId = await bia.mutation(api.personagens.comecar, {});
  return { t, ana, bia, caio, campanhaId, personagemId };
}

test("o rascunho nasce sem campanha e guarda o que foi salvo", async () => {
  const { bia, personagemId } = await mesaComFicha();
  await bia.mutation(api.personagens.salvar, { personagemId, mudancas: { nome: "Nim" } });
  await bia.mutation(api.personagens.salvar, {
    personagemId,
    mudancas: { nivel: 3, respostas: { "raca-idioma": ["Anão"] } },
  });
  await bia.mutation(api.personagens.salvar, {
    personagemId,
    mudancas: { respostas: { subclasse: ["ladrao"] } },
  });

  const ficha = await bia.query(api.personagens.verRascunho, { personagemId });
  expect(ficha).toMatchObject({
    nome: "Nim",
    nivel: 3,
    respostas: { "raca-idioma": ["Anão"], subclasse: ["ladrao"] },
  });
  expect(ficha.campanhaId).toBeUndefined();
});

test("outro jogador da mesma campanha não vê nem salva a ficha", async () => {
  const { bia, caio, campanhaId, personagemId } = await mesaComFicha();
  await bia.mutation(api.personagens.ligar, { personagemId, campanhaId });
  await expect(caio.query(api.personagens.verRascunho, { personagemId })).rejects.toThrow(NEGADA);
  await expect(
    caio.mutation(api.personagens.salvar, { personagemId, mudancas: { nome: "X" } }),
  ).rejects.toThrow(NEGADA);
  expect(await caio.query(api.personagens.meus, {})).toEqual([]);
});

test("o mestre só vê a ficha enquanto ela está ligada à campanha dele", async () => {
  const { ana, bia, campanhaId, personagemId } = await mesaComFicha();
  const ver = () => ana.query(api.personagens.verRascunho, { personagemId });

  await expect(ver()).rejects.toThrow(NEGADA);
  await bia.mutation(api.personagens.ligar, { personagemId, campanhaId });
  expect((await ver())._id).toBe(personagemId);
  await bia.mutation(api.personagens.desligar, { personagemId });
  await expect(ver()).rejects.toThrow(NEGADA);
});

test("a ficha fica em uma campanha por vez, e só em uma da qual a pessoa participa", async () => {
  const { ana, bia, campanhaId, personagemId } = await mesaComFicha();
  const alheia = await ana.mutation(api.campanhas.criar, { nome: "Outra" });
  await expect(
    bia.mutation(api.personagens.ligar, { personagemId, campanhaId: alheia }),
  ).rejects.toThrow("Você não participa desta campanha.");

  await bia.mutation(api.personagens.ligar, { personagemId, campanhaId });
  const propria = await bia.mutation(api.campanhas.criar, { nome: "Da Bia" });
  await expect(
    bia.mutation(api.personagens.ligar, { personagemId, campanhaId: propria }),
  ).rejects.toThrow("já está em outra campanha");
});

test("quem sai da campanha leva a ficha", async () => {
  const { ana, bia, campanhaId, personagemId } = await mesaComFicha();
  await bia.mutation(api.personagens.ligar, { personagemId, campanhaId });
  await bia.mutation(api.campanhas.sair, { campanhaId });
  expect(await bia.query(api.personagens.meus, {})).toMatchObject([
    { id: personagemId, campanha: null },
  ]);
  await expect(ana.query(api.personagens.verRascunho, { personagemId })).rejects.toThrow(NEGADA);
});

test("a tela não consegue trocar o dono, a campanha nem o estado", async () => {
  const { bia, campanhaId, personagemId } = await mesaComFicha();
  for (const proibida of [{ donoId: "x" }, { campanhaId }, { estado: "pronto" }]) {
    await expect(
      bia.mutation(api.personagens.salvar, { personagemId, mudancas: proibida as object }),
    ).rejects.toThrow();
  }
});

test("recusa nível impossível e endereço inventado", async () => {
  const { bia, personagemId } = await mesaComFicha();
  for (const nivel of [0, 21, 1.5]) {
    await expect(
      bia.mutation(api.personagens.salvar, { personagemId, mudancas: { nivel } }),
    ).rejects.toThrow("O nível vai de 1 a 20.");
  }
  await expect(bia.query(api.personagens.verRascunho, { personagemId: "abc" })).rejects.toThrow(NEGADA);
});

async function fichaDe(escolhas: Escolhas) {
  const mesa = await mesaComFicha();
  await mesa.t.mutation(internal.catalogo.semear, {});
  await mesa.bia.mutation(api.personagens.salvar, {
    personagemId: mesa.personagemId,
    mudancas: escolhas,
  });
  const itens = () =>
    mesa.t.run((ctx) =>
      ctx.db
        .query("itensDoPersonagem")
        .withIndex("por_personagem", (q) => q.eq("personagemId", mesa.personagemId))
        .collect(),
    );
  const magias = () =>
    mesa.t.run((ctx) =>
      ctx.db
        .query("magiasDoPersonagem")
        .withIndex("por_personagem", (q) => q.eq("personagemId", mesa.personagemId))
        .collect(),
    );
  return { ...mesa, itens, magias };
}

test("concluir grava a ficha, os itens e as magias, e o segundo toque não duplica", async () => {
  const { bia, personagemId, itens, magias } = await fichaDe(druida);
  await bia.mutation(api.personagens.concluir, { personagemId });
  await bia.mutation(api.personagens.concluir, { personagemId });

  const ficha = await bia.query(api.personagens.verRascunho, { personagemId });
  expect(ficha).toMatchObject({ estado: "pronto", pvAtual: 24, dinheiro: { ouro: 15 } });

  const guardados = await itens();
  const quantos = (item: string) => guardados.filter((i) => i.item === item);
  expect(quantos("racao")).toMatchObject([{ quantidade: 10 }]); // veio de dentro do pacote
  expect(quantos("bordao")).toMatchObject([{ quantidade: 1 }]);
  expect(quantos("pacote-de-aventureiro")).toEqual([]);

  const conhecidas = await magias();
  expect(conhecidas.filter((m) => m.preparada === "sim")).toHaveLength(4);
  expect(conhecidas.find((m) => m.magia === "luz")).toMatchObject({ fonte: "Alto elfo" });
  expect(conhecidas.find((m) => m.magia === "pele-de-arvore")).toMatchObject({
    fonte: "Círculo da Terra",
    preparada: "sempre",
  });

  await expect(
    bia.mutation(api.personagens.salvar, { personagemId, mudancas: { nivel: 1 } }),
  ).rejects.toThrow("já foi concluída");
  await expect(bia.mutation(api.personagens.descartar, { personagemId })).rejects.toThrow(
    "Só dá para descartar um rascunho.",
  );
});

test("ficha incompleta não é concluída, e nada é gravado pela metade", async () => {
  const { bia, personagemId, itens } = await fichaDe({ ...ladina, nome: "  " });
  await expect(bia.mutation(api.personagens.concluir, { personagemId })).rejects.toThrow(
    "Dê um nome ao personagem.",
  );
  expect(await itens()).toEqual([]);
});

test("a lista mostra raça e classe, e um rascunho pode ser descartado só pelo dono", async () => {
  const { bia, caio, personagemId } = await fichaDe(barbaro);
  expect(await bia.query(api.personagens.meus, {})).toMatchObject([
    { nome: "Kor", raca: "Humano", classe: "Bárbaro", estado: "rascunho" },
  ]);
  await expect(caio.mutation(api.personagens.descartar, { personagemId })).rejects.toThrow(NEGADA);
  await bia.mutation(api.personagens.descartar, { personagemId });
  expect(await bia.query(api.personagens.meus, {})).toEqual([]);
});
