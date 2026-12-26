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
async function mesa({ ligada = true } = {}) {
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
  if (ligada) await bia.mutation(api.personagens.ligar, { personagemId, campanhaId });

  type Pessoa = typeof bia;
  const vida = (quem: Pessoa, acao: "dano" | "cura" | "temporarios", quantidade: number) =>
    quem.mutation(api.fichas.mudarVida, { personagemId, acao, quantidade });
  const pv = async () => {
    const { personagem } = await bia.query(api.fichas.ver, { personagemId });
    return [personagem.pvAtual, personagem.pvTemporario];
  };
  const item = async (chave: string) =>
    (await bia.query(api.fichas.ver, { personagemId })).itens.find((i) => i.item === chave)!;
  return { t, ana, bia, caio, campanhaId, personagemId, vida, pv, item };
}

test("dano tira primeiro os temporários e para em zero; a cura para no máximo", async () => {
  const { bia, vida, pv } = await mesa();
  await vida(bia, "temporarios", 5);
  await expect(vida(bia, "temporarios", 3)).rejects.toThrow("fica o maior valor");
  expect(await pv()).toEqual([24, 5]);
  await vida(bia, "dano", 7);
  expect(await pv()).toEqual([22, 0]);
  await vida(bia, "temporarios", 4);
  await vida(bia, "temporarios", 0);
  expect(await pv()).toEqual([22, 0]);
  await vida(bia, "dano", 100);
  expect(await pv()).toEqual([0, 0]);
  await vida(bia, "cura", 100);
  expect(await pv()).toEqual([24, 0]);
  for (const errado of [0, -3, 1.5, 1000]) {
    await expect(vida(bia, "dano", errado)).rejects.toThrow("de 1 a 999");
  }
});

test("o mestre muda a vida ao vivo, e a mudança fica anotada em uma linha", async () => {
  const { ana, bia, personagemId, vida } = await mesa();
  await vida(bia, "dano", 2); // do próprio jogador: não anota
  await vida(ana, "dano", 1);
  await vida(ana, "dano", 4);
  const ficha = await bia.query(api.fichas.ver, { personagemId });
  expect(ficha.personagem.pvAtual).toBe(17);
  expect(ficha.visaoDoMestre).toBe(false);
  expect(ficha.mudancas).toMatchObject([{ campo: "Pontos de vida", de: "22", para: "17" }]);
  expect((await ana.query(api.fichas.ver, { personagemId })).visaoDoMestre).toBe(true);

  await vida(ana, "cura", 5); // outro sentido: outra linha
  expect((await bia.query(api.fichas.ver, { personagemId })).mudancas).toMatchObject([
    { de: "17", para: "22" },
    { de: "22", para: "17" },
  ]);
});

test("outro jogador não vê nem mexe, e o mestre só enquanto a ficha está ligada", async () => {
  const { ana, bia, caio, campanhaId, personagemId, vida, item } = await mesa();
  const { _id: itemId } = await item("adaga");
  await expect(caio.query(api.fichas.ver, { personagemId })).rejects.toThrow(NEGADA);
  await expect(vida(caio, "dano", 1)).rejects.toThrow(NEGADA);
  await expect(caio.mutation(api.fichas.usarItem, { itemId, quantas: 1 })).rejects.toThrow(NEGADA);
  await expect(caio.query(api.fichas.daCampanha, { campanhaId })).rejects.toThrow("Só o mestre");

  await bia.mutation(api.personagens.desligar, { personagemId });
  await expect(vida(ana, "dano", 1)).rejects.toThrow(NEGADA);
  expect(await ana.query(api.fichas.daCampanha, { campanhaId })).toEqual([]);
});

test("o grupo mostra só o estado, sem nenhum número de vida", async () => {
  const { bia, caio, campanhaId, vida } = await mesa();
  const estado = async () => (await caio.query(api.fichas.grupo, { campanhaId }))[0];
  expect(await estado()).toMatchObject({ nome: "Nim Folhaseca", classe: "Ladino", estado: "bem" });
  await vida(bia, "dano", 12);
  expect((await estado()).estado).toBe("ferido");
  await vida(bia, "dano", 12);
  expect((await estado()).estado).toBe("caido");
  expect(JSON.stringify(await estado())).not.toMatch(/pv/i);
  expect(await bia.query(api.fichas.grupo, { campanhaId })).toEqual([]); // a própria não aparece
});

test("começa vestida e armada, e as mãos têm limite", async () => {
  const { bia, item } = await mesa();
  const usar = async (chave: string, quantas: number, guardarOResto?: boolean) =>
    bia.mutation(api.fichas.usarItem, { itemId: (await item(chave))._id, quantas, guardarOResto });

  expect((await item("armadura-de-couro")).emUso).toBe(true);
  expect((await item("rapieira")).emUso).toBe(true);
  expect((await item("adaga")).emUso).toBe(false);

  await usar("adaga", 1);
  await expect(usar("arco-curto", 1)).rejects.toThrow(
    "Faltam mãos: Arco curto ocupa as duas, e você já segura",
  );
  expect((await item("arco-curto")).emUso).toBe(false);
  await usar("arco-curto", 1, true);
  expect((await item("arco-curto")).emUso).toBe(true);
  expect((await item("rapieira")).emUso).toBe(false);
  expect((await item("armadura-de-couro")).emUso).toBe(true); // o corpo não conta como mão

  await usar("arco-curto", 0);
  await usar("adaga", 2);
  expect(await item("adaga")).toMatchObject({ emUso: true, naMao: 2 });
  await usar("rapieira", 1, true); // basta guardar uma das duas
  expect(await item("rapieira")).toMatchObject({ emUso: true });
  expect((await item("adaga")).emUso).toBe(true);
  expect((await item("adaga")).naMao).toBeUndefined();
  await expect(usar("adaga", 3)).rejects.toThrow("suficiente");
  await expect(usar("flecha", 1)).rejects.toThrow("não se veste nem se empunha");
});

test("vestir uma armadura guarda a outra", async () => {
  const { t, bia, personagemId, item } = await mesa();
  await t.run((ctx) =>
    ctx.db.insert("itensDoPersonagem", {
      personagemId, item: "couro-batido", quantidade: 1, emUso: false,
    }),
  );
  await bia.mutation(api.fichas.usarItem, { itemId: (await item("couro-batido"))._id, quantas: 1 });
  expect((await item("couro-batido")).emUso).toBe(true);
  expect((await item("armadura-de-couro")).emUso).toBe(false);
});

test("rascunho não abre como ficha", async () => {
  const { bia } = await mesa();
  const personagemId = await bia.mutation(api.personagens.comecar, {});
  await expect(bia.query(api.fichas.ver, { personagemId })).rejects.toThrow("Conclua a criação");
});
