/// <reference types="vite/client" />
import type { Auth } from "convex/server";
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Combatente } from "./regras/combate";
import { nomeDoTurno, nomesDoGrupo, ordemDoCombate, vezAnterior, vezSeguinte } from "./regras/combate";
import { barbaro, ladina } from "./regras/exemplos";
import schema from "./schema";

vi.mock("@convex-dev/auth/server", () => ({
  getAuthUserId: async (ctx: { auth: Auth }) =>
    (await ctx.auth.getUserIdentity())?.subject ?? null,
}));

const um = (grupo: number, iniciativa: number | undefined, resto: Partial<Combatente> = {}) =>
  ({ tipo: "inimigo", nome: `N${grupo}`, bonus: 0, grupo, iniciativa, pv: 5, pvMaximo: 5, ...resto }) as Combatente;

test("a ordem vai pela iniciativa, depois pelo bônus; sem iniciativa fica fora", () => {
  const ordem = ordemDoCombate([um(0, 12), um(1, undefined), um(2, 15), um(3, 12, { bonus: 3 }), um(2, 15)]);
  expect(ordem.map((t) => [t.grupo, t.membros.length])).toEqual([[2, 2], [3, 1], [0, 1]]);
});

test("a vez pula inimigos caídos, mas não personagens, e vira a rodada", () => {
  const ordem = ordemDoCombate([um(0, 20), um(1, 15, { pv: 0 }), um(2, 10, { tipo: "personagem", pv: undefined })]);
  expect(vezSeguinte(ordem, { vez: 0, rodada: 1 })).toEqual({ vez: 2, rodada: 1 });
  expect(vezSeguinte(ordem, { vez: 2, rodada: 1 })).toEqual({ vez: 0, rodada: 2 });
  expect(vezAnterior(ordem, { vez: 0, rodada: 2 })).toEqual({ vez: 2, rodada: 1 });
  expect(vezAnterior(ordem, { vez: 0, rodada: 1 })).toEqual({ vez: 0, rodada: 1 });
  const mortos = ordemDoCombate([um(0, 20, { pv: 0 }), um(1, 15, { pv: 0 })]);
  expect(vezSeguinte(mortos, { vez: 0, rodada: 3 })).toEqual({ vez: 0, rodada: 3 });
});

test("nomes de grupo", () => {
  expect(nomesDoGrupo("Lobo", 1, [])).toEqual(["Lobo"]);
  expect(nomesDoGrupo("Lobo", 2, ["Lobo 1", "Lobo 2", "Lobo atroz 7"])).toEqual(["Lobo 3", "Lobo 4"]);
  expect(nomeDoTurno(["Lobo 1", "Lobo 2", "Lobo 3"])).toBe("Lobo 1 a 3");
  expect(nomeDoTurno(["Lobo 1", "Lobo 3"])).toBe("Lobo 1 e 3");
  expect(nomeDoTurno(["Nim"])).toBe("Nim");
});

/** Ana é a mestra; Bia tem a Nim e Caio, o Kor. */
async function mesa() {
  const t = convexTest(schema, import.meta.glob("./**/*.{ts,js}"));
  await t.mutation(internal.catalogo.semear, {});
  const pessoa = async (nome: string) =>
    t.withIdentity({ subject: await t.run((ctx) => ctx.db.insert("users", { nome })) });
  const [ana, bia, caio] = [await pessoa("Ana"), await pessoa("Bia"), await pessoa("Caio")];
  const campanhaId = await ana.mutation(api.campanhas.criar, { nome: "Costa" });
  const { codigo } = await ana.query(api.campanhas.ver, { campanhaId });
  const fichas = [];
  for (const [quem, dados] of [[bia, ladina], [caio, barbaro]] as const) {
    await quem.mutation(api.campanhas.entrar, { codigo: codigo! });
    const personagemId = await quem.mutation(api.personagens.comecar, {});
    await quem.mutation(api.personagens.salvar, { personagemId, mudancas: dados });
    await quem.mutation(api.personagens.concluir, { personagemId });
    await quem.mutation(api.personagens.ligar, { personagemId, campanhaId });
    fichas.push(personagemId);
  }
  await ana.mutation(api.combate.comecar, { campanhaId });
  const mestre = async () => (await ana.query(api.combate.doMestre, { campanhaId }))!;
  const ve = async (quem: typeof bia) => (await quem.query(api.combate.doJogador, { campanhaId }))!;
  const { combate, combatentes } = await mestre();
  const combateId = combate._id;
  const [nim, kor] = fichas.map((f) => combatentes.find((c) => c.personagemId === f)!._id);
  const inimigos = (nome: string, quantidade: number, iniciativa?: number, escondido = false) =>
    ana.mutation(api.combate.adicionarInimigos, {
      combateId, nome, quantidade, pv: 7, ca: 15, iniciativa, juntos: true, escondido,
    });
  const passar = async (quem: typeof bia) => {
    const { vez, rodada } = (await mestre()).combate;
    await quem.mutation(api.combate.passar, { combateId, vez, rodada });
  };
  const achar = async (nome: string) => (await mestre()).combatentes.find((c) => c.nome === nome)!;
  return { ana, bia, caio, campanhaId, combateId, nim, kor, fichas, mestre, ve, inimigos, passar, achar };
}

test("a primeira rodada só mostra quem já agiu", async () => {
  const { ana, bia, caio, combateId, nim, kor, ve, inimigos, passar, mestre, achar } = await mesa();
  await bia.mutation(api.combate.rolar, { combatenteId: nim, d20: 15 }); // 18
  await caio.mutation(api.combate.rolar, { combatenteId: kor, d20: 2 });
  await inimigos("Goblin", 3, 17);
  await inimigos("Vulto", 1, 16, true);
  expect((await ve(bia)).lista).toEqual([]);
  await ana.mutation(api.combate.iniciar, { combateId });

  let v = await ve(bia);
  expect(v.agindo).toMatch(/^Nim/);
  expect(v.lista.map((l) => l.nome)).toHaveLength(1);
  expect(v.meus[0].vez).not.toBeNull();
  expect((await ve(caio)).meus[0]).toMatchObject({ vez: null, proximo: false });
  await expect(passar(caio)).rejects.toThrow("Não é a sua vez");

  await passar(bia); // os goblins agem, ainda sem nome
  v = await ve(bia);
  expect(v.agindo).toBeNull();
  expect(v.lista).toHaveLength(1);
  expect(JSON.stringify(v)).not.toContain("Goblin");
  await expect(passar(bia)).rejects.toThrow("Não é a sua vez");

  await passar(ana); // o vulto, escondido
  v = await ve(caio);
  expect(v.agindo).toBeNull();
  expect(v.lista.map((l) => l.nome)).toEqual([expect.stringMatching(/^Nim/), "Goblin 1", "Goblin 2", "Goblin 3"]);
  expect(v.meus[0].proximo).toBe(true);
  expect(JSON.stringify(v)).not.toMatch(/Vulto|"pv"|"ca"|iniciativa":1[67]/);

  await passar(ana);
  await passar(caio);
  v = await ve(caio);
  expect(v.rodada).toBe(2);
  expect(v.lista).toHaveLength(5);

  // Revelar coloca na lista na hora.
  await ana.mutation(api.combate.esconder, { combatenteId: (await achar("Vulto"))._id, escondido: false, grupoTodo: false });
  expect((await ve(caio)).lista).toHaveLength(6);
  expect((await mestre()).combate.rodada).toBe(2);
});

test("toque duplo não pula ninguém e voltar desfaz", async () => {
  const { ana, combateId, inimigos, mestre } = await mesa();
  await inimigos("A", 1, 10);
  await inimigos("B", 1, 5);
  await ana.mutation(api.combate.iniciar, { combateId });
  const { vez, rodada } = (await mestre()).combate;
  await ana.mutation(api.combate.passar, { combateId, vez, rodada });
  await expect(ana.mutation(api.combate.passar, { combateId, vez, rodada })).rejects.toThrow("já mudou");
  const agora = (await mestre()).combate;
  await ana.mutation(api.combate.voltar, { combateId, vez: agora.vez, rodada: agora.rodada });
  expect((await mestre()).combate).toMatchObject({ vez, rodada });
});

test("cada um rola só o seu d20, e o jogador não mexe no combate", async () => {
  const { ana, bia, caio, campanhaId, combateId, nim, inimigos, achar } = await mesa();
  await expect(caio.mutation(api.combate.rolar, { combatenteId: nim, d20: 10 })).rejects.toThrow("não é sua");
  await expect(bia.mutation(api.combate.rolar, { combatenteId: nim, d20: 21 })).rejects.toThrow("de 1 a 20");
  await bia.mutation(api.combate.rolar, { combatenteId: nim, d20: 10 });
  await inimigos("Orc", 1, 1);
  const orc = (await achar("Orc"))._id;
  await expect(bia.query(api.combate.doMestre, { campanhaId })).rejects.toThrow("Só o mestre");
  await expect(bia.mutation(api.combate.comecar, { campanhaId })).rejects.toThrow("Só o mestre");
  await expect(bia.mutation(api.combate.mudarVida, { combatenteId: orc, acao: "dano", quantidade: 1 })).rejects.toThrow("Só o mestre");
  await expect(bia.mutation(api.combate.encerrar, { combateId })).rejects.toThrow("Só o mestre");
  await ana.mutation(api.combate.iniciar, { combateId });
  await expect(bia.mutation(api.combate.rolar, { combatenteId: nim, d20: 12 })).rejects.toThrow("peça ao mestre");
});

test("vida do inimigo, separar o grupo e tirar quem está na vez", async () => {
  const { ana, combateId, inimigos, mestre, achar, ve, bia } = await mesa();
  await inimigos("Goblin", 3, 12);
  await inimigos("Orc", 1, 5);
  const g1 = await achar("Goblin 1");
  await ana.mutation(api.combate.mudarVida, { combatenteId: g1._id, acao: "dano", quantidade: 50 });
  expect((await achar("Goblin 1")).pv).toBe(0);
  await ana.mutation(api.combate.mudarVida, { combatenteId: g1._id, acao: "cura", quantidade: 50 });
  expect((await achar("Goblin 1")).pv).toBe(7);

  await ana.mutation(api.combate.separar, { combateId, grupo: g1.grupo });
  expect(ordemDoCombate((await mestre()).combatentes).map((t) => t.membros[0].nome)).toEqual([
    "Goblin 1", "Goblin 2", "Goblin 3", "Orc",
  ]);
  await ana.mutation(api.combate.iniciar, { combateId });
  await ana.mutation(api.combate.remover, { combatenteId: g1._id });
  expect((await mestre()).combate.vez).toBe((await achar("Goblin 2")).grupo);

  for (const nome of ["Goblin 2", "Goblin 3", "Orc"]) {
    await ana.mutation(api.combate.remover, { combatenteId: (await achar(nome))._id });
  }
  expect((await mestre()).combate.vez).toBeUndefined();
  expect((await ve(bia)).agindo).toBeNull();
});

test("ficha que sai da campanha sai do combate, e pode ser trazida de volta", async () => {
  const { ana, bia, campanhaId, combateId, fichas, mestre } = await mesa();
  await bia.mutation(api.personagens.desligar, { personagemId: fichas[0] });
  expect((await mestre()).combatentes).toHaveLength(1);
  await bia.mutation(api.personagens.ligar, { personagemId: fichas[0], campanhaId });
  expect((await mestre()).fora).toHaveLength(1);
  await ana.mutation(api.combate.trazer, { combateId, personagemId: fichas[0] });
  await ana.mutation(api.combate.trazer, { combateId, personagemId: fichas[0] });
  expect((await mestre()).combatentes).toHaveLength(2);
  await bia.mutation(api.campanhas.sair, { campanhaId });
  expect((await mestre()).combatentes).toHaveLength(1);
  await ana.mutation(api.combate.encerrar, { combateId });
  expect(await ana.query(api.combate.doMestre, { campanhaId })).toBeNull();
  expect(await ana.query(api.combate.doJogador, { campanhaId })).toBeNull();
});
