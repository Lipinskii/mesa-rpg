/// <reference types="vite/client" />
import type { Auth } from "convex/server";
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { criaturas } from "./dados/criaturas";
import { motivoDoCompanheiro, numerosDoCompanheiro, quantosConvoca } from "./regras/companheiros";
import { barbaro, druida, ladina } from "./regras/exemplos";
import schema from "./schema";

vi.mock("@convex-dev/auth/server", () => ({
  getAuthUserId: async (ctx: { auth: Auth }) =>
    (await ctx.auth.getUserIdentity())?.subject ?? null,
}));

const animal = (chave: string) => criaturas.find((c) => c.chave === chave)!;

test("o companheiro de patrulha soma a proficiência e tem vida pelo nível", () => {
  const lobo = numerosDoCompanheiro(animal("wolf"), "patrulha", 5);
  expect(lobo).toMatchObject({ ca: 16, pv: 20, percepcaoPassiva: 16, pericias: { percepcao: 6, furtividade: 7 } });
  expect(lobo.acoes[0]).toMatchObject({ acerto: 7, dano: "2d4 + 5" });
  expect(numerosDoCompanheiro(animal("wolf"), "patrulha", 2).pv).toBe(11);
  expect(numerosDoCompanheiro(animal("wolf"), "familiar", 5).ca).toBe(13);
  const rato = numerosDoCompanheiro(animal("rat"), "patrulha", 3);
  expect(rato.acoes[0].dano).toBe("3");
});

test("quem serve para cada um", () => {
  const serve = (chave: string, oferta: Parameters<typeof motivoDoCompanheiro>[1]) =>
    motivoDoCompanheiro(animal(chave), oferta) === "";
  expect(serve("wolf", { fonte: "patrulha" })).toBe(true);
  expect(serve("elk", { fonte: "patrulha" })).toBe(false); // grande
  expect(serve("black-bear", { fonte: "patrulha" })).toBe(false); // 1/2
  expect(serve("owl", { fonte: "familiar" })).toBe(true);
  expect(serve("imp", { fonte: "familiar" })).toBe(false);
  for (const c of ["imp", "pseudodragon", "quasit", "sprite"]) expect(serve(c, { fonte: "familiar", corrente: true })).toBe(true);
  expect(serve("elk", { fonte: "montaria" })).toBe(true);
  expect(serve("dryad", { fonte: "convocado", magia: "conjurar-seres-da-floresta" })).toBe(true);
  expect(serve("dryad", { fonte: "convocado", magia: "conjurar-animais" })).toBe(false);
  expect([0.25, 0.5, 1, 2, 3].map((nd) => quantosConvoca("conjurar-animais", nd, 3))).toEqual([8, 4, 2, 1, 0]);
  expect([5, 7, 9].map((c) => quantosConvoca("conjurar-animais", 0.25, c))).toEqual([16, 24, 32]);
  expect(quantosConvoca("conjurar-elemental", 6, 5)).toBe(0);
  expect(quantosConvoca("conjurar-elemental", 6, 6)).toBe(1);
  expect(quantosConvoca("conjurar-celestial", 5, 8)).toBe(0);
  // Os que a regra cita existem no catálogo.
  const chaves = ["bat", "cat", "crab", "frog", "hawk", "lizard", "octopus", "owl", "poisonous-snake", "quipper", "rat", "raven", "sea-horse", "spider", "weasel"];
  for (const c of chaves) expect(serve(c, { fonte: "familiar" }), c).toBe(true);
  for (const c of ["warhorse", "pony", "camel", "elk", "mastiff"]) expect(serve(c, { fonte: "montaria" }), c).toBe(true);
});

/** Ana é a mestra; Bia tem a Nim; Caio, a Lia e o Kor. */
async function mesa() {
  const t = convexTest(schema, import.meta.glob("./**/*.{ts,js}"));
  await t.mutation(internal.catalogo.semear, {});
  const pessoa = async (nome: string) =>
    t.withIdentity({ subject: await t.run((ctx) => ctx.db.insert("users", { nome })) });
  const [ana, bia, caio] = [await pessoa("Ana"), await pessoa("Bia"), await pessoa("Caio")];
  const campanhaId = await ana.mutation(api.campanhas.criar, { nome: "Costa" });
  const { codigo } = await ana.query(api.campanhas.ver, { campanhaId });
  for (const p of [bia, caio]) await p.mutation(api.campanhas.entrar, { codigo: codigo! });
  const fichas = [];
  for (const [quem, mudancas] of [[bia, ladina], [caio, druida], [caio, barbaro]] as const) {
    const personagemId = await quem.mutation(api.personagens.comecar, {});
    await quem.mutation(api.personagens.salvar, { personagemId, mudancas });
    await quem.mutation(api.personagens.concluir, { personagemId });
    await quem.mutation(api.personagens.ligar, { personagemId, campanhaId });
    fichas.push(personagemId);
  }
  const [nim, lia, kor] = fichas;
  await bia.mutation(api.poderes.adicionarHabilidade, { personagemId: nim, habilidade: "companheiro-de-patrulha", fonte: "Classe" });
  await bia.mutation(api.poderes.adicionarMagia, { personagemId: nim, magia: "convocar-familiar", fonte: "Classe" });
  await caio.mutation(api.poderes.adicionarMagia, { personagemId: lia, magia: "conjurar-animais", fonte: "Classe" });
  const de = (quem: typeof bia, personagemId: typeof nim) => quem.query(api.companheiros.daFicha, { personagemId });
  const mestre = async () => (await ana.query(api.combate.doMestre, { campanhaId }))!;
  const ve = async (quem: typeof bia) => (await quem.query(api.combate.doJogador, { campanhaId }))!;
  const passar = async (quem: typeof bia) => {
    const { _id, vez, rodada } = (await mestre()).combate;
    await quem.mutation(api.combate.passar, { combateId: _id, vez, rodada });
  };
  return { t, ana, bia, caio, campanhaId, nim, lia, kor, de, mestre, ve, passar };
}

test("quem oferece, quem adiciona e a troca do familiar", async () => {
  const { ana, bia, caio, campanhaId, nim, kor, de, mestre } = await mesa();
  expect((await de(bia, nim)).ofertas.map((o) => o.fonte)).toEqual(["patrulha", "familiar"]);
  expect((await de(caio, kor)).ofertas).toEqual([]);
  expect((await de(ana, kor)).ofertas.map((o) => o.fonte)).toEqual(["mestre"]);
  await expect(de(caio, nim)).rejects.toThrow();

  const familiar = (criatura: string, nome: string) =>
    bia.mutation(api.companheiros.adicionar, { personagemId: nim, fonte: "familiar", criatura, nome, quantos: 1 });
  await expect(familiar("wolf", "Cinza")).rejects.toThrow("algumas formas");
  await expect(familiar("owl", " ")).rejects.toThrow("nome");
  await familiar("owl", "Bruma");
  await familiar("cat", "Mia");
  let { lista } = await de(bia, nim);
  expect(lista.map((c) => c.nome)).toEqual(["Mia"]);
  const escolha = await bia.query(api.companheiros.paraEscolher, { personagemId: nim, fonte: "familiar" });
  expect(escolha).toHaveLength(15);

  // Com 0 de vida o familiar some, e volta com a vida cheia.
  await bia.mutation(api.companheiros.mudarVida, { companheiroId: lista[0]._id, acao: "dano", quantidade: 50 });
  expect((await de(bia, nim)).lista[0]).toMatchObject({ fora: true, nome: "Mia" });
  await expect(bia.mutation(api.companheiros.mudarVida, { companheiroId: lista[0]._id, acao: "cura", quantidade: 1 })).rejects.toThrow("não está aqui");
  await bia.mutation(api.companheiros.voltar, { companheiroId: lista[0]._id });
  ({ lista } = await de(bia, nim));
  expect(lista[0]).toMatchObject({ pv: 2, pvMaximo: 2 });
  expect(lista[0].fora).toBeUndefined();

  // O mestre dá qualquer uma; o jogador, não.
  const dar = { personagemId: kor, fonte: "mestre" as const, criatura: "goblin", nome: "Zig", quantos: 1 };
  await expect(caio.mutation(api.companheiros.adicionar, dar)).rejects.toThrow("não pode ter");
  await ana.mutation(api.companheiros.adicionar, dar);
  const [zig] = (await de(caio, kor)).lista;
  await ana.mutation(api.companheiros.mudarVida, { companheiroId: zig._id, acao: "dano", quantidade: 50 });
  expect((await de(caio, kor)).lista[0]).toMatchObject({ pv: 0 }); // caído, não some
  await expect(bia.mutation(api.companheiros.tirar, { companheiroId: zig._id })).rejects.toThrow();
  // Caído não entra no combate; curado, entra.
  await ana.mutation(api.combate.comecar, { campanhaId });
  expect((await mestre()).combatentes.some((c) => c.nome === "Zig")).toBe(false);
  await caio.mutation(api.companheiros.mudarVida, { companheiroId: zig._id, acao: "cura", quantidade: 2 });
  expect((await mestre()).combatentes.find((c) => c.nome === "Zig")).toMatchObject({ pv: 2 });
});

test("o de patrulha age na vez do dono; o familiar tem a própria", async () => {
  const { ana, bia, caio, campanhaId, nim, lia, kor, mestre, ve, passar, de } = await mesa();
  const add = (fonte: "patrulha" | "familiar", criatura: string, nome: string) =>
    bia.mutation(api.companheiros.adicionar, { personagemId: nim, fonte, criatura, nome, quantos: 1 });
  await add("patrulha", "wolf", "Cinza");
  await ana.mutation(api.combate.comecar, { campanhaId });
  await add("familiar", "owl", "Bruma"); // chega com o combate aberto
  const { combate, combatentes } = await mestre();
  const por = (nome: string) => combatentes.find((c) => c.nome.startsWith(nome))!;
  expect(combatentes).toHaveLength(5);
  expect(por("Cinza")).toMatchObject({ tipo: "aliado", grupo: por("Nim").grupo, pv: 12, pvMaximo: 12, ca: 15, donoNome: "Nim Folhaseca" });
  expect(por("Bruma").grupo).not.toBe(por("Nim").grupo);

  await bia.mutation(api.combate.rolar, { combatenteId: por("Nim")._id, d20: 20 });
  await bia.mutation(api.combate.rolar, { combatenteId: por("Bruma")._id, d20: 15 }); // +1 da coruja
  await expect(caio.mutation(api.combate.rolar, { combatenteId: por("Bruma")._id, d20: 5 })).rejects.toThrow();
  const inic = (await mestre()).combatentes;
  expect(inic.find((c) => c.nome === "Cinza")!.iniciativa).toBe(inic.find((c) => c.personagemId === nim)!.iniciativa);
  expect(inic.find((c) => c.nome === "Bruma")!.iniciativa).toBe(16);
  await ana.mutation(api.combate.definirIniciativa, { combatenteId: por("Lia")._id, total: 2 });
  await ana.mutation(api.combate.definirIniciativa, { combatenteId: por("Kor")._id, total: 1 });
  await ana.mutation(api.combate.iniciar, { combateId: combate._id });

  expect((await ve(bia)).agindo).toBe("Nim Folhaseca e Cinza");
  expect((await ve(bia)).aliados.map((a) => [a.nome, a.vez !== null])).toEqual([["Cinza", true], ["Bruma", false]]);
  expect((await ve(caio)).aliados).toEqual([]);
  await expect(bia.mutation(api.companheiros.agir, { combatenteId: por("Cinza")._id, gasto: "acao", nome: "Atacar" })).rejects.toThrow("sua ação");
  await expect(bia.mutation(api.companheiros.agir, { combatenteId: por("Bruma")._id, gasto: "acao", nome: "Ajudar" })).rejects.toThrow("Espere a vez");
  await bia.mutation(api.combate.usar, { combatenteId: por("Nim")._id, gasto: "acao", nome: "Mandar Cinza atacar" });
  await bia.mutation(api.companheiros.agir, { combatenteId: por("Bruma")._id, gasto: "reacao", nome: "Reação" });

  await passar(bia);
  expect((await ve(bia)).agindo).toBe("Bruma");
  expect((await ve(bia)).aliados.find((a) => a.nome === "Bruma")!.usou).toEqual({}); // a reação voltou
  await bia.mutation(api.companheiros.agir, { combatenteId: por("Bruma")._id, gasto: "acao", nome: "Ajudar" });
  await expect(bia.mutation(api.companheiros.agir, { combatenteId: por("Bruma")._id, gasto: "acao", nome: "Correr" })).rejects.toThrow("já usou");
  await expect(passar(caio)).rejects.toThrow("Não é a sua vez");

  // Sumiu na própria vez: a vez passa sozinha, e ela sai da ordem.
  const bruma = (await de(bia, nim)).lista.find((c) => c.nome === "Bruma")!;
  await bia.mutation(api.companheiros.mudarVida, { companheiroId: bruma._id, acao: "dano", quantidade: 9 });
  expect((await ve(caio)).meus.find((m) => m.personagemId === lia)!.vez).not.toBeNull();
  expect((await mestre()).combatentes).toHaveLength(4);

  // Tirar o dono tira quem age com ele; trazer traz os dois.
  await ana.mutation(api.combate.remover, { combatenteId: por("Nim")._id });
  expect((await mestre()).combatentes.map((c) => c.personagemId)).toEqual([lia, kor]);
  await ana.mutation(api.combate.trazer, { combateId: combate._id, personagemId: nim });
  expect((await mestre()).combatentes).toHaveLength(4);
  const cinza = (await mestre()).combatentes.find((c) => c.nome === "Cinza")!;
  await ana.mutation(api.combate.remover, { combatenteId: cinza._id });
  expect((await mestre()).fora).toEqual([{ personagemId: nim, companheiroId: cinza.companheiroId, nome: "Cinza, de Nim Folhaseca," }]);
  await ana.mutation(api.companheiros.trazer, { companheiroId: cinza.companheiroId! });

  // A ficha apagada leva os companheiros.
  await bia.mutation(api.personagens.apagar, { personagemId: nim });
  expect((await mestre()).combatentes).toHaveLength(2);
});

test("convocados: só com a concentração, em um grupo, e somem com ela", async () => {
  const { t, ana, caio, campanhaId, lia, de, mestre, ve } = await mesa();
  const trazer = (criatura: string, quantos: number) =>
    caio.mutation(api.companheiros.adicionar, {
      personagemId: lia, fonte: "convocado", magia: "conjurar-animais", criatura, nome: "Lobo", quantos,
    });
  const concentrar = (magia?: string) => caio.mutation(api.estados.concentrar, { personagemId: lia, magia });
  await expect(trazer("wolf", 2)).rejects.toThrow("Conjure a magia antes");
  await ana.mutation(api.combate.comecar, { campanhaId });
  await concentrar("conjurar-animais");
  await expect(trazer("wolf", 9)).rejects.toThrow("até 8");
  await expect(trazer("polar-bear", 2)).rejects.toThrow("um de cada vez");
  await trazer("wolf", 3);
  await trazer("wolf", 1);
  await expect(trazer("wolf", 8)).rejects.toThrow("Com os 4");
  await expect(trazer("polar-bear", 1)).rejects.toThrow("Com os 4");
  const lobos = (await mestre()).combatentes.filter((c) => c.fonte === "convocado");
  expect(lobos.map((c) => c.nome)).toEqual(["Lobo 1", "Lobo 2", "Lobo 3", "Lobo 4"]);
  expect(new Set(lobos.map((c) => c.grupo)).size).toBe(1);

  await caio.mutation(api.combate.rolar, { combatenteId: lobos[0]._id, d20: 10 });
  expect((await ve(caio)).aliados.map((a) => a.iniciativa)).toEqual([12, 12, 12, 12]);
  await ana.mutation(api.combate.iniciar, { combateId: lobos[0].combateId });
  await caio.mutation(api.companheiros.agir, { combatenteId: lobos[1]._id, gasto: "acao", nome: "Atacar" });
  expect((await ve(caio)).aliados.every((a) => a.usou.acao?.nome === "Atacar")).toBe(true);

  await caio.mutation(api.companheiros.mudarVida, { companheiroId: lobos[0].companheiroId!, acao: "dano", quantidade: 11 });
  expect((await de(caio, lia)).lista).toHaveLength(3);
  // Cair acaba com a concentração.
  await caio.mutation(api.fichas.mudarVida, { personagemId: lia, acao: "dano", quantidade: 30 });
  expect((await de(caio, lia)).lista).toEqual([]);
  expect((await mestre()).combatentes).toHaveLength(3);
  expect(await t.run((ctx) => ctx.db.query("companheiros").collect())).toEqual([]);

  await caio.mutation(api.fichas.mudarVida, { personagemId: lia, acao: "cura", quantidade: 30 });
  await concentrar("conjurar-animais");
  await trazer("wolf", 2);
  await concentrar("conjurar-animais"); // conjurou de novo
  expect((await de(caio, lia)).lista).toEqual([]);
  await trazer("wolf", 2);
  await concentrar();
  expect((await de(caio, lia)).lista).toEqual([]);
  // Nenhum descanso cabe na 1 hora da magia.
  for (const tipo of ["curto", "longo"] as const) {
    await concentrar("conjurar-animais");
    await trazer("wolf", 2);
    await caio.mutation(api.descansos.descansar, { personagemId: lia, tipo, dados: 0, soma: 0, alimentado: true });
    expect((await de(caio, lia)).lista).toEqual([]);
    expect((await caio.query(api.fichas.ver, { personagemId: lia })).personagem.concentracao).toBeUndefined();
  }
});

test("o descanso longo cura, o desfazer devolve, e a cópia leva os que ficam", async () => {
  const { t, bia, ana, caio, nim, de, campanhaId } = await mesa();
  await bia.mutation(api.companheiros.adicionar, { personagemId: nim, fonte: "patrulha", criatura: "wolf", nome: "Cinza", quantos: 1 });
  const [{ _id }] = (await de(bia, nim)).lista;
  await bia.mutation(api.companheiros.mudarVida, { companheiroId: _id, acao: "dano", quantidade: 5 });
  await bia.mutation(api.descansos.descansar, { personagemId: nim, tipo: "longo", dados: 0, soma: 0, alimentado: true });
  expect((await de(bia, nim)).lista[0].pv).toBe(12);
  await bia.mutation(api.descansos.desfazer, { personagemId: nim });
  expect((await de(bia, nim)).lista[0].pv).toBe(7);
  const copia = await bia.mutation(api.personagens.duplicar, { personagemId: nim });
  expect((await de(bia, copia)).lista.map((c) => [c.nome, c.pv])).toEqual([["Cinza", 7]]);

  // No mapa, a miniatura é do dono, e a ordem de correr conta para o lobo.
  await ana.mutation(api.combate.comecar, { campanhaId });
  const linhas = (await ana.query(api.combate.doMestre, { campanhaId }))!.combatentes;
  const nimC = linhas.find((c) => c.personagemId === nim)!;
  await bia.mutation(api.combate.rolar, { combatenteId: nimC._id, d20: 20 });
  await ana.mutation(api.combate.iniciar, { combateId: nimC.combateId });
  await bia.mutation(api.combate.usar, { combatenteId: nimC._id, gasto: "acao", nome: "Mandar Cinza correr" });
  const mapaId = await t.run(async (ctx) => {
    const arquivoId = await ctx.storage.store(new Blob(["x"]));
    const id = await ctx.db.insert("mapas", {
      campanhaId, nome: "Mata", arquivoId, miniatura: "", largura: 1000, altura: 1000,
    });
    await ctx.db.patch("campanhas", campanhaId, { mapaNaMesa: id });
    return id;
  });
  const lobo = linhas.find((c) => c.nome === "Cinza")!;
  await bia.mutation(api.mapas.moverMiniatura, { combatenteId: lobo._id, mapaId, casa: { coluna: 1, linha: 1 } });
  await expect(caio.mutation(api.mapas.moverMiniatura, { combatenteId: lobo._id, mapaId })).rejects.toThrow("só pode mover");
  const { lista } = await bia.query(api.mapas.miniaturas, { campanhaId });
  expect(lista.find((m) => m.nome === "Cinza")).toMatchObject({ meu: true, inimigo: false, naVez: true, passo: { metros: 12, correu: 1 } });
  expect((await caio.query(api.mapas.miniaturas, { campanhaId })).lista.find((m) => m.nome === "Cinza")).toMatchObject({ meu: false, movel: false });
});
