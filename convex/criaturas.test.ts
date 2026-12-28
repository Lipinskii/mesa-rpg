/// <reference types="vite/client" />
import type { Auth } from "convex/server";
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { criaturas } from "./dados/criaturas";
import { nomeDoDesafio, problemaDaCriatura, resumoDaCriatura, textoDoDeslocamento } from "./regras/criaturas";
import schema from "./schema";

vi.mock("@convex-dev/auth/server", () => ({
  getAuthUserId: async (ctx: { auth: Auth }) =>
    (await ctx.auth.getUserIdentity())?.subject ?? null,
}));

test("as criaturas prontas passam na mesma conferência das criadas, sem repetir chave nem nome", () => {
  expect(criaturas).toHaveLength(166);
  for (const { chave, nome, resumo, ...dados } of criaturas) {
    expect([chave, problemaDaCriatura(nome, dados)]).toEqual([chave, ""]);
    expect(resumo).toBe(resumoDaCriatura(dados as never));
  }
  expect(new Set(criaturas.map((c) => c.chave)).size).toBe(166);
  expect(new Set(criaturas.map((c) => c.nome)).size).toBe(166);
});

test("textos", () => {
  expect(nomeDoDesafio(0.125)).toBe("1/8");
  expect(textoDoDeslocamento({ andar: 3, voar: 18 })).toBe("3 m, voo 18 m");
  expect(textoDoDeslocamento({ andar: 0, nadar: 12 })).toBe("natação 12 m");
});

test("o mestre cria, muda e usa no combate; o jogador só vê animais", async () => {
  const t = convexTest(schema, import.meta.glob("./**/*.{ts,js}"));
  await t.mutation(internal.catalogo.semear, {});
  const pessoa = async (nome: string) =>
    t.withIdentity({ subject: await t.run((ctx) => ctx.db.insert("users", { nome })) });
  const [ana, bia] = [await pessoa("Ana"), await pessoa("Bia")];
  const campanhaId = await ana.mutation(api.campanhas.criar, { nome: "Costa" });
  const outra = await bia.mutation(api.campanhas.criar, { nome: "Outra" });
  const { codigo } = await ana.query(api.campanhas.ver, { campanhaId });
  await bia.mutation(api.campanhas.entrar, { codigo: codigo! });

  const { chave, nome, resumo, ...lobo } = criaturas.find((c) => c.chave === "wolf")!;
  void [chave, nome, resumo];
  const args = { campanhaId, nome: "  Lobo  cinzento ", dados: lobo };
  await expect(bia.mutation(api.criaturas.salvar, args)).rejects.toThrow("Só o mestre");
  await expect(ana.mutation(api.criaturas.salvar, { ...args, dados: { ...lobo, pv: 0 } })).rejects.toThrow("pontos de vida");
  await expect(
    ana.mutation(api.criaturas.salvar, { ...args, dados: { ...lobo, acoes: [{ nome: "Mordida", dano: "2d6+" }] } }),
  ).rejects.toThrow("1d6 + 2");
  await ana.mutation(api.criaturas.salvar, args);
  const minha = async () =>
    (await ana.query(api.criaturas.listar, { campanhaId })).find((c) => c.campanhaId === campanhaId);
  const criada = (await minha())!;
  expect(criada).toMatchObject({ nome: "Lobo cinzento", pv: 11, fonte: "Mestre" });
  await ana.mutation(api.criaturas.salvar, { ...args, criaturaId: criada._id, nome: "Lobo velho", dados: { ...lobo, pv: 9 } });
  expect(await minha()).toMatchObject({ _id: criada._id, chave: criada.chave, nome: "Lobo velho", pv: 9 });
  await expect(
    bia.mutation(api.criaturas.salvar, { campanhaId: outra, criaturaId: criada._id, nome: "X", dados: lobo }),
  ).rejects.toThrow("não é da campanha");

  const vistas = await bia.query(api.criaturas.listar, { campanhaId });
  expect(vistas.some((c) => c.nome === "Lobo velho")).toBe(true);
  expect(vistas.some((c) => c.nome === "Goblin")).toBe(false);
  expect((await bia.query(api.criaturas.listar, {})).some((c) => c.nome === "Lobo velho")).toBe(false);

  await ana.mutation(api.combate.comecar, { campanhaId });
  const { combate } = (await ana.query(api.combate.doMestre, { campanhaId }))!;
  const inimigo = { combateId: combate._id, nome: "Lobo", quantidade: 2, pv: 9, juntos: true, escondido: false };
  await expect(ana.mutation(api.combate.adicionarInimigos, { ...inimigo, criatura: "nada" })).rejects.toThrow("não está mais");
  await ana.mutation(api.combate.adicionarInimigos, { ...inimigo, criatura: criada.chave });
  const { combatentes } = (await ana.query(api.combate.doMestre, { campanhaId }))!;
  expect(combatentes.map((c) => [c.nome, c.criatura, c.bonus])).toEqual([
    ["Lobo 1", criada.chave, 2], ["Lobo 2", criada.chave, 2],
  ]);

  await expect(bia.mutation(api.criaturas.arquivar, { criaturaId: criada._id, arquivado: true })).rejects.toThrow("Só o mestre");
  await ana.mutation(api.criaturas.arquivar, { criaturaId: criada._id, arquivado: true });
  expect(await minha()).toBeUndefined();
});
