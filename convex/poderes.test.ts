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

/** Ana é a mestra. A Nim, de 24 PV, é da Bia. O Caio também joga. */
async function mesa(escolhas: Escolhas) {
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
  await bia.mutation(api.personagens.salvar, { personagemId, mudancas: escolhas });
  await bia.mutation(api.personagens.concluir, { personagemId });
  await bia.mutation(api.personagens.ligar, { personagemId, campanhaId });

  const ver = () => bia.query(api.fichas.ver, { personagemId });
  const magia = async (chave: string) => (await ver()).magias.find((m) => m.magia === chave)!;
  const gastar = (recurso: string, quantos: 1 | -1 = 1, quem = bia) =>
    quem.mutation(api.poderes.mudarGasto, { personagemId, recurso, quantos });
  /** Um descanso longo, que libera a troca das preparadas. */
  const descansar = () =>
    bia.mutation(api.descansos.descansar, {
      personagemId, tipo: "longo", dados: 0, soma: 0, alimentado: true,
    });
  return { t, ana, bia, caio, campanhaId, personagemId, ver, magia, gastar, descansar };
}

test("conjurar gasta o espaço escolhido, a partir do círculo da magia", async () => {
  const { bia, magia, ver } = await mesa(druida);
  const conjurar = async (chave: string, circulo: number) =>
    bia.mutation(api.poderes.conjurar, { magiaId: (await magia(chave))._id, circulo });
  await conjurar("curar-ferimentos", 1);
  await conjurar("curar-ferimentos", 2);
  await conjurar("raio-lunar", 2);
  expect((await ver()).personagem.gastos).toEqual({ "espaco:1": 1, "espaco:2": 2 });
  await expect(conjurar("raio-lunar", 2)).rejects.toThrow("Espaços do 2º círculo: acabou.");
  await expect(conjurar("raio-lunar", 1)).rejects.toThrow("pede um espaço do 2º círculo");
  await expect(conjurar("curar-ferimentos", 3)).rejects.toThrow("não tem esse recurso");
  await expect(conjurar("luz", 1)).rejects.toThrow("não gasta espaço");
});

test("sem preparo ou sem foco não conjura", async () => {
  const { bia, personagemId, magia, ver, descansar } = await mesa(druida);
  const conjurar = async (chave: string) =>
    bia.mutation(api.poderes.conjurar, { magiaId: (await magia(chave))._id, circulo: 2 });
  await descansar();
  await bia.mutation(api.poderes.preparar, { personagemId, magias: ["curar-ferimentos"] });
  expect(await magia("raio-lunar")).toBeUndefined(); // desmarcada, sai da ficha
  await bia.mutation(api.poderes.adicionarMagia, {
    personagemId, magia: "raio-lunar", fonte: "Outra",
  });
  await expect(conjurar("raio-lunar")).rejects.toThrow("Raio lunar não está preparada hoje.");

  // Pele de árvore é sempre preparada e pede material: serve o totem.
  await conjurar("pele-de-arvore");
  const totem = (await ver()).itens.find((i) => i.item === "totem")!;
  await bia.mutation(api.mochila.remover, { itemId: totem._id });
  await expect(conjurar("pele-de-arvore")).rejects.toThrow("Falta um foco");
  await conjurar("curar-ferimentos"); // não usa material
});

test("preparar respeita o limite, a lista da classe e não mexe nas do terreno", async () => {
  const { bia, personagemId, ver, descansar } = await mesa(druida);
  const preparar = async (...magias: string[]) => {
    await descansar();
    await bia.mutation(api.poderes.preparar, { personagemId, magias });
  };
  await preparar("salto", "enredar", "bom-fruto", "raio-lunar", "falar-com-animais");
  const com = async (preparada: string) =>
    (await ver()).magias.filter((m) => m.preparada === preparada).map((m) => m.magia).sort();
  expect(await com("sim")).toEqual(["bom-fruto", "enredar", "falar-com-animais", "raio-lunar", "salto"]);
  expect(await com("sempre")).toContain("patas-de-aranha");
  await expect(
    preparar("salto", "enredar", "bom-fruto", "raio-lunar", "curar-ferimentos", "amizade-animal"),
  ).rejects.toThrow("São 6 magias, e o limite é 5.");
  await expect(preparar("misseis-magicos")).rejects.toThrow("não é da sua classe");
  await expect(preparar("pele-de-arvore")).rejects.toThrow("não é da sua classe"); // já é sempre
});

test("usos de habilidade contam pelo nível e podem ser devolvidos", async () => {
  const { bia, caio, ver, gastar } = await mesa(barbaro);
  for (let i = 0; i < 3; i++) await gastar("habilidade:furia");
  await expect(gastar("habilidade:furia")).rejects.toThrow("Usos de Fúria: acabou.");
  await gastar("habilidade:furia", -1);
  expect((await ver()).personagem.gastos).toEqual({ "habilidade:furia": 2 });
  for (const errado of ["habilidade:forma-selvagem", "habilidade:frenesi", "espaco:1", "x"]) {
    await expect(gastar(errado)).rejects.toThrow("não tem esse recurso");
  }
  await expect(gastar("habilidade:furia", 1, caio)).rejects.toThrow(NEGADA);
  void bia;
});

test("magia fora da classe entra com o motivo, e o mestre vê a marca", async () => {
  const { ana, bia, campanhaId, personagemId, magia } = await mesa(ladina);
  const adicionar = (chave: string, fonte = "Talento") =>
    bia.mutation(api.poderes.adicionarMagia, { personagemId, magia: chave, fonte });
  expect((await ana.query(api.fichas.daCampanha, { campanhaId }))[0].foraDasRegras).toBe(false);
  await adicionar("raio-de-fogo");
  expect(await magia("raio-de-fogo")).toMatchObject({
    fonte: "Talento", preparada: "sempre", foraDasRegras: "Fora da sua classe: é de Feiticeiro e Mago.",
  });
  expect((await ana.query(api.fichas.daCampanha, { campanhaId }))[0].foraDasRegras).toBe(true);
  await expect(adicionar("raio-de-fogo")).rejects.toThrow("já está na ficha");
  await expect(adicionar("luz", "Invenção")).rejects.toThrow("de onde vem");
});

test("magia da própria classe entra sem estar preparada e sem marca", async () => {
  const { bia, personagemId, magia } = await mesa(druida);
  await bia.mutation(api.poderes.adicionarMagia, { personagemId, magia: "salto", fonte: "Outra" });
  await expect(
    bia.mutation(api.poderes.adicionarMagia, { personagemId, magia: "druidismo", fonte: "Outra" }),
  ).resolves.toBeNull();
  expect((await magia("druidismo")).foraDasRegras).toBe(
    "Você já tem os 3 truques da sua classe neste nível.",
  );
  const salto = await magia("salto");
  expect(salto).toMatchObject({ fonte: "Druida", preparada: "nao" });
  expect(salto.foraDasRegras).toBeUndefined();
});

test("magia removida volta, mas não passa do limite de preparadas", async () => {
  const { bia, personagemId, magia, descansar } = await mesa(druida);
  const magiaId = (await magia("raio-lunar"))._id;
  await bia.mutation(api.poderes.removerMagia, { magiaId });
  expect(await magia("raio-lunar")).toBeUndefined();
  await descansar();
  await bia.mutation(api.poderes.preparar, {
    personagemId,
    magias: ["salto", "enredar", "bom-fruto", "curar-ferimentos", "falar-com-animais"],
  });
  await bia.mutation(api.poderes.devolverMagia, { magiaId });
  expect((await magia("raio-lunar")).preparada).toBe("nao");
});

test("habilidade da classe pode sair e voltar, e a de outra classe entra marcada", async () => {
  const { bia, personagemId, ver, gastar } = await mesa(ladina);
  const alvo = { personagemId };
  await bia.mutation(api.poderes.removerHabilidade, { ...alvo, chave: "ataque-furtivo" });
  expect((await ver()).personagem.habilidadesRemovidas).toEqual(["ataque-furtivo"]);
  await bia.mutation(api.poderes.devolverHabilidade, { ...alvo, chave: "ataque-furtivo" });
  expect((await ver()).personagem.habilidadesRemovidas).toEqual([]);

  const adicionar = (habilidade: string) =>
    bia.mutation(api.poderes.adicionarHabilidade, { ...alvo, habilidade, fonte: "Outra" });
  await expect(adicionar("ataque-furtivo")).rejects.toThrow("já está na ficha");
  await adicionar("furia");
  const [furia] = (await ver()).habilidades;
  expect(furia).toMatchObject({ foraDasRegras: "Fora da sua classe: é de Bárbaro, nível 1." });
  await gastar("habilidade:furia"); // com ela na ficha, os usos passam a valer
  await bia.mutation(api.poderes.removerHabilidade, { ...alvo, chave: furia._id });
  await expect(gastar("habilidade:furia")).rejects.toThrow("não tem esse recurso");
  await bia.mutation(api.poderes.devolverHabilidade, { ...alvo, chave: furia._id });
  await gastar("habilidade:furia");
});

test("habilidade personalizada com usos", async () => {
  const { bia, personagemId, ver, gastar } = await mesa(ladina);
  const criar = (nome: string, usos?: number) =>
    bia.mutation(api.poderes.adicionarHabilidadePropria, {
      personagemId, fonte: "Talento", habilidade: { nome, resumo: "", usos, voltaNo: "curto" },
    });
  await criar("Bênção da maré", 2);
  const recurso = `propria:${(await ver()).habilidades[0]._id}`;
  await gastar(recurso);
  await gastar(recurso);
  await expect(gastar(recurso)).rejects.toThrow("acabou");
  await expect(criar(" ")).rejects.toThrow("Dê um nome");
  await expect(criar("X", 0)).rejects.toThrow("de 1 a 99");
});

test("varinhas têm cargas próprias, e a de sintonia só funciona sintonizada", async () => {
  const { bia, personagemId, ver } = await mesa(ladina);
  const adicionar = (item: string) =>
    bia.mutation(api.mochila.adicionar, { personagemId, item, quantidade: 1 });
  await adicionar("varinha-de-misseis-magicos");
  await adicionar("varinha-de-misseis-magicos");
  await adicionar("varinha-da-teia");
  const varinhas = async () => (await ver()).itens.filter((i) => i.item.startsWith("varinha"));
  const [primeira, , teia] = await varinhas();
  expect(await varinhas()).toHaveLength(3);
  const cargas = (itemId: typeof teia._id, diferenca: number) =>
    bia.mutation(api.mochila.mudarCargas, { itemId, diferenca });
  await cargas(primeira._id, -3);
  expect((await varinhas()).map((i) => i.cargasGastas)).toEqual([3, undefined, undefined]);
  await expect(cargas(primeira._id, -5)).rejects.toThrow("só tem 4 de 7 cargas");
  await expect(
    bia.mutation(api.mochila.mudarQuantidade, { itemId: teia._id, diferenca: 1 }),
  ).rejects.toThrow("as suas cargas");
  await expect(cargas(teia._id, -1)).rejects.toThrow("Sintonize");
});
