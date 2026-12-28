/// <reference types="vite/client" />
import type { Auth } from "convex/server";
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { druida, ladina } from "./regras/exemplos";
import schema from "./schema";

vi.mock("@convex-dev/auth/server", () => ({
  getAuthUserId: async (ctx: { auth: Auth }) =>
    (await ctx.auth.getUserIdentity())?.subject ?? null,
}));

const USOS = "habilidade:forma-selvagem";

test("escolher, virar, apanhar, curar e voltar, dentro e fora do combate", async () => {
  const t = convexTest(schema, import.meta.glob("./**/*.{ts,js}"));
  await t.mutation(internal.catalogo.semear, {});
  const pessoa = async (nome: string) =>
    t.withIdentity({ subject: await t.run((ctx) => ctx.db.insert("users", { nome })) });
  const [ana, caio] = [await pessoa("Ana"), await pessoa("Caio")];
  const campanhaId = await ana.mutation(api.campanhas.criar, { nome: "Costa" });
  const { codigo } = await ana.query(api.campanhas.ver, { campanhaId });
  await caio.mutation(api.campanhas.entrar, { codigo: codigo! });
  const criar = async (mudancas: typeof druida) => {
    const personagemId = await caio.mutation(api.personagens.comecar, {});
    await caio.mutation(api.personagens.salvar, { personagemId, mudancas });
    await caio.mutation(api.personagens.concluir, { personagemId });
    await caio.mutation(api.personagens.ligar, { personagemId, campanhaId });
    return personagemId;
  };
  const nim = await criar(ladina);
  const lia = await criar(druida);
  const ficha = async () => (await caio.query(api.fichas.ver, { personagemId: lia })).personagem;
  const vida = (acao: "dano" | "cura", quantidade: number) =>
    ana.mutation(api.fichas.mudarVida, { personagemId: lia, acao, quantidade });
  const virar = (criatura: string, personagemId = lia) =>
    caio.mutation(api.formas.virar, { personagemId, criatura });

  await expect(caio.mutation(api.formas.escolher, { personagemId: lia, criatura: "nada", escolhida: true })).rejects.toThrow("não está mais");
  await caio.mutation(api.formas.escolher, { personagemId: lia, criatura: "wolf", escolhida: true });
  await caio.mutation(api.formas.escolher, { personagemId: lia, criatura: "wolf", escolhida: true });
  expect((await ficha()).formas).toEqual(["wolf"]);
  expect(await caio.query(api.criaturas.varias, { campanhaId, chaves: ["wolf", "goblin"] })).toHaveLength(1);

  await expect(virar("brown-bear")).rejects.toThrow("desafio 1");
  await expect(virar("wolf", nim)).rejects.toThrow("não tem forma selvagem");
  await virar("wolf");
  expect(await ficha()).toMatchObject({ forma: { nome: "Lobo", pv: 11 }, gastos: { [USOS]: 1 } });
  await expect(virar("wolf")).rejects.toThrow("já está na forma");

  const pv = (await ficha()).pvAtual!;
  await vida("dano", 5);
  await vida("cura", 2);
  expect(await ficha()).toMatchObject({ forma: { pv: 8 }, pvAtual: pv });
  await vida("dano", 11);
  expect((await ficha()).forma).toBeUndefined();
  expect((await ficha()).pvAtual).toBe(pv - 3);

  // No combate, gasta a ação e o uso; desfazer devolve os dois.
  await ana.mutation(api.combate.comecar, { campanhaId });
  const { combate, combatentes } = (await ana.query(api.combate.doMestre, { campanhaId }))!;
  const combatenteId = combatentes.find((c) => c.personagemId === lia)!._id;
  await caio.mutation(api.combate.rolar, { combatenteId, d20: 20 });
  await ana.mutation(api.combate.iniciar, { combateId: combate._id });
  const opcao = { combatenteId, gasto: "acao" as const, nome: "Virar Lobo", forma: "wolf" };
  await caio.mutation(api.combate.usar, opcao);
  expect(await ficha()).toMatchObject({ forma: { nome: "Lobo" }, gastos: { [USOS]: 2 } });
  const vista = (await caio.query(api.combate.doJogador, { campanhaId }))!;
  expect(vista.agindo).toContain("(Lobo)");
  await caio.mutation(api.combate.desfazer, { combatenteId, gasto: "acao" });
  expect(await ficha()).toMatchObject({ gastos: { [USOS]: 1 } });
  expect((await ficha()).forma).toBeUndefined();
  await caio.mutation(api.combate.usar, opcao);
  await caio.mutation(api.combate.usar, { combatenteId, gasto: "bonus", nome: "Voltar", voltar: true });
  await caio.mutation(api.combate.desfazer, { combatenteId, gasto: "bonus" });
  expect(await ficha()).toMatchObject({ forma: { nome: "Lobo", pv: 11 } });
  const magias = (await caio.query(api.fichas.ver, { personagemId: lia })).magias;
  const cura = magias.find((m) => m.magia === "curar-ferimentos")!;
  await expect(caio.mutation(api.poderes.conjurar, { magiaId: cura._id, circulo: 1 })).rejects.toThrow("Na forma de Lobo");
  await caio.mutation(api.combate.usar, { combatenteId, gasto: "bonus", nome: "Voltar", voltar: true });
  await expect(caio.mutation(api.combate.desfazer, { combatenteId, gasto: "acao" })).rejects.toThrow("não dá mais");
  expect((await ficha()).forma).toBeUndefined();
  await expect(virar("wolf")).rejects.toThrow("acabou");
  expect((await ficha()).forma).toBeUndefined(); // nada muda quando falta uso

  // Um golpe que atravessa o animal pode derrubar a pessoa.
  await caio.mutation(api.poderes.mudarGasto, { personagemId: lia, recurso: USOS, quantos: -1 });
  await virar("wolf");
  await vida("dano", 11 + pv - 3);
  expect(await ficha()).toMatchObject({ pvAtual: 0, morte: { sucessos: 0, falhas: 0 } });
});
