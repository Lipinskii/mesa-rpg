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

async function mesa() {
  const t = convexTest(schema, import.meta.glob("./**/*.{ts,js}"));
  await t.mutation(internal.catalogo.semear, {});
  const pessoa = async (nome: string) => {
    const id = await t.run((ctx) => ctx.db.insert("users", { nome }));
    return t.withIdentity({ subject: id });
  };
  const [ana, bia] = [await pessoa("Ana"), await pessoa("Bia")];
  const campanhaId = await ana.mutation(api.campanhas.criar, { nome: "Costa" });
  const { codigo } = await ana.query(api.campanhas.ver, { campanhaId });
  await bia.mutation(api.campanhas.entrar, { codigo: codigo! });
  const personagemId = await bia.mutation(api.personagens.comecar, {});
  await bia.mutation(api.personagens.salvar, { personagemId, mudancas: ladina });
  await bia.mutation(api.personagens.concluir, { personagemId });
  await bia.mutation(api.personagens.ligar, { personagemId, campanhaId });
  return { t, ana, bia, campanhaId, personagemId };
}

test("a cópia leva itens, magias, habilidades e anotações, e nasce sem campanha", async () => {
  const { ana, bia, personagemId } = await mesa();
  const alvo = { personagemId };
  await bia.mutation(api.poderes.adicionarMagia, { ...alvo, magia: "luz", fonte: "Talento" });
  await bia.mutation(api.poderes.adicionarHabilidadePropria, {
    ...alvo, fonte: "Talento", habilidade: { nome: "Sorte", resumo: "", usos: 3 },
  });
  const nota = await bia.mutation(api.anotacoes.criar, alvo);
  void nota;
  const antes = await bia.query(api.fichas.ver, alvo);
  const sorte = `propria:${antes.habilidades[0]._id}`;
  const rapieira = antes.itens.find((i) => i.item === "rapieira")!;
  await bia.mutation(api.poderes.mudarGasto, { ...alvo, recurso: sorte, quantos: 1 });
  await bia.mutation(api.ajustes.adicionar, {
    ...alvo, alvo: `arma:${rapieira._id}`, valor: 1, onde: "dano", motivo: "óleo",
  });
  await bia.mutation(api.descansos.descansar, { ...alvo, tipo: "curto", dados: 0, soma: 0, alimentado: true });

  await expect(ana.mutation(api.personagens.duplicar, alvo)).rejects.toThrow(NEGADA);
  const copiaId = await bia.mutation(api.personagens.duplicar, alvo);
  const copia = await bia.query(api.fichas.ver, { personagemId: copiaId });
  expect(copia.personagem).toMatchObject({ nome: "Nim Folhaseca (cópia)", nivel: 3, estado: "pronto" });
  expect(copia.campanha).toBeNull();
  expect(copia.personagem.descanso).toBeUndefined();
  expect(copia.itens).toHaveLength(antes.itens.length);
  expect(copia.magias.map((m) => m.magia)).toEqual(antes.magias.map((m) => m.magia));
  // Gastos e ajustes apontam para os itens e as habilidades da própria cópia.
  expect(copia.personagem.gastos).toEqual({ [`propria:${copia.habilidades[0]._id}`]: 1 });
  const nova = copia.itens.find((i) => i.item === "rapieira")!;
  expect(copia.personagem.ajustes).toMatchObject([{ alvo: `arma:${nova._id}`, motivo: "óleo" }]);
  expect(await bia.query(api.anotacoes.listar, { personagemId: copiaId })).toHaveLength(1);

  // Uma não mexe na outra.
  await bia.mutation(api.fichas.mudarVida, { personagemId: copiaId, acao: "dano", quantidade: 5 });
  expect((await bia.query(api.fichas.ver, alvo)).personagem.pvAtual).toBe(24);
  const outra = await bia.mutation(api.personagens.duplicar, { personagemId: copiaId });
  expect((await bia.query(api.fichas.ver, { personagemId: outra })).personagem.nome).toBe(
    "Nim Folhaseca (cópia 2)",
  );
});

test("apagar é só para o dono e leva tudo o que é da ficha", async () => {
  vi.useFakeTimers();
  const { t, ana, bia, campanhaId, personagemId } = await mesa();
  const copiaId = await bia.mutation(api.personagens.duplicar, { personagemId });
  await t.run(async (ctx) => {
    for (let i = 0; i < 700; i++) {
      await ctx.db.insert("mudancasDoMestre", { personagemId, campo: "x", de: "1", para: "2", quando: i });
    }
  });
  await expect(ana.mutation(api.personagens.apagar, { personagemId })).rejects.toThrow(NEGADA);
  await bia.mutation(api.personagens.apagar, { personagemId });
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  vi.useRealTimers();
  await expect(bia.query(api.fichas.ver, { personagemId })).rejects.toThrow(NEGADA);
  expect(await ana.query(api.fichas.daCampanha, { campanhaId })).toEqual([]);
  const sobra = await t.run(async (ctx) => [
    ...(await ctx.db.query("mudancasDoMestre").take(10)),
    ...(await ctx.db.query("itensDoPersonagem").take(500)).filter((i) => i.personagemId === personagemId),
  ]);
  expect(sobra).toEqual([]);
  expect((await bia.query(api.personagens.meus)).map((p) => p.id)).toEqual([copiaId]);
});
