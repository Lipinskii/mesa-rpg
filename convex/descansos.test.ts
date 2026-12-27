/// <reference types="vite/client" />
import type { Auth } from "convex/server";
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { barbaro, druida, ladina } from "./regras/exemplos";
import type { Escolhas } from "./regras/ficha";
import { montarFicha } from "./regras/ficha";
import { catalogoDeTeste as catalogo } from "./regras/exemplos";
import { numerosDaMesa } from "./regras/mesa";
import schema from "./schema";

vi.mock("@convex-dev/auth/server", () => ({
  getAuthUserId: async (ctx: { auth: Auth }) =>
    (await ctx.auth.getUserIdentity())?.subject ?? null,
}));

const NEGADA = "Esta ficha não existe ou não é sua.";

/** Ana é a mestra, a ficha é da Bia, e o Caio só está na campanha. */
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

  type Pessoa = typeof bia;
  const ver = () => bia.query(api.fichas.ver, { personagemId });
  const ficha = async () => (await ver()).personagem;
  const descansar = (
    tipo: "curto" | "longo",
    { dados = 0, soma = 0, alimentado = true, quem = bia as Pessoa } = {},
  ) => quem.mutation(api.descansos.descansar, { personagemId, tipo, dados, soma, alimentado });
  const desfazer = () => bia.mutation(api.descansos.desfazer, { personagemId });
  const exaustao = (quantos: 1 | -1, quem: Pessoa = bia) =>
    quem.mutation(api.descansos.mudarExaustao, { personagemId, quantos });
  const dano = (quantidade: number) =>
    bia.mutation(api.fichas.mudarVida, { personagemId, acao: "dano", quantidade });
  const gastar = (recurso: string, quantos: 1 | -1 = 1) =>
    bia.mutation(api.poderes.mudarGasto, { personagemId, recurso, quantos });
  const ajustar = (
    alvo: string,
    valor: number,
    onde?: "valor" | "resistencia" | "acerto" | "dano" | "cd" | "ambos",
    { motivo = "bênção do templo", quem = bia as Pessoa } = {},
  ) => quem.mutation(api.ajustes.adicionar, { personagemId, alvo, valor, motivo, onde });
  const numeros = async () => {
    const { personagem, itens } = await ver();
    const montada = montarFicha(personagem, catalogo);
    return { montada, ...numerosDaMesa(personagem, montada, itens, catalogo, personagem.dinheiro) };
  };
  return { t, ana, bia, caio, campanhaId, personagemId, ver, ficha, descansar, desfazer, exaustao, dano, gastar, ajustar, numeros };
}

test("descanso curto: gasta dados de vida, soma a Constituição e não passa do máximo", async () => {
  const { ficha, dano, descansar } = await mesa(ladina); // 24 PV, d8, Constituição +2
  await dano(20);
  await expect(descansar("curto", { dados: 2, soma: 17 })).rejects.toThrow("Digite a soma, de 2 a 16.");
  await expect(descansar("curto", { dados: 4, soma: 9 })).rejects.toThrow("Você tem 3 dados");
  await descansar("curto", { dados: 1, soma: 5 });
  expect(await ficha()).toMatchObject({ pvAtual: 11, gastos: { "dados-de-vida": 1 } });
  await descansar("curto", { dados: 2, soma: 16 });
  expect(await ficha()).toMatchObject({ pvAtual: 24, gastos: { "dados-de-vida": 3 } });
  await expect(descansar("curto", { dados: 1, soma: 1 })).rejects.toThrow("Você tem 0 dados");
});

test("descanso curto devolve só os usos que voltam nele", async () => {
  const { ficha, gastar, descansar } = await mesa(druida);
  await gastar("espaco:1");
  await gastar("habilidade:forma-selvagem");
  await gastar("habilidade:recuperacao-natural");
  await descansar("curto");
  expect((await ficha()).gastos).toEqual({ "espaco:1": 1, "habilidade:recuperacao-natural": 1 });
});

test("descanso longo recupera tudo, metade dos dados de vida e tira exaustão de quem comeu", async () => {
  const { bia, personagemId, ficha, gastar, dano, exaustao, descansar } = await mesa(barbaro);
  await gastar("habilidade:furia");
  for (let i = 0; i < 3; i++) await gastar("dados-de-vida");
  await expect(gastar("dados-de-vida")).rejects.toThrow("Dados de vida: acabou.");
  await exaustao(1);
  await exaustao(1);
  await dano(10);
  await bia.mutation(api.fichas.mudarVida, { personagemId, acao: "temporarios", quantidade: 5 });
  await descansar("longo", { alimentado: false });
  const cheio = montarFicha(await ficha(), catalogo).pv;
  expect(await ficha()).toMatchObject({
    pvAtual: cheio, pvTemporario: 0, exaustao: 2, gastos: { "dados-de-vida": 2 },
  });
  await descansar("longo");
  expect(await ficha()).toMatchObject({ exaustao: 1, gastos: { "dados-de-vida": 1 } });
});

test("dá para desfazer um descanso, até a ficha mudar de novo", async () => {
  const { ficha, dano, gastar, descansar, desfazer } = await mesa(druida);
  await dano(10);
  await gastar("espaco:2");
  const antes = await ficha();
  await descansar("longo");
  expect((await ficha()).trocaLiberada).toBe(true);
  await desfazer();
  expect(await ficha()).toEqual(antes);
  await desfazer(); // o segundo toque não faz nada

  await descansar("longo");
  await dano(1);
  await expect(desfazer()).rejects.toThrow("A ficha já mudou");
});

test("trocar as preparadas pede um descanso longo, menos para o mestre", async () => {
  const { ana, bia, personagemId, ficha, descansar } = await mesa(druida);
  const preparar = (quem: typeof bia, ...magias: string[]) =>
    quem.mutation(api.poderes.preparar, { personagemId, magias });
  await expect(preparar(bia, "salto")).rejects.toThrow("depois de um descanso longo");
  await preparar(ana, "salto");
  await descansar("curto");
  await expect(preparar(bia, "enredar")).rejects.toThrow("depois de um descanso longo");
  await descansar("longo");
  await preparar(ana, "salto", "enredar"); // a correção do mestre não gasta a troca
  await preparar(bia, "enredar");
  expect((await ficha()).trocaLiberada).toBe(false);
  await expect(preparar(bia, "salto")).rejects.toThrow("depois de um descanso longo");
});

test("quem passou do limite pode desmarcar, mas não trocar", async () => {
  const { bia, personagemId, ajustar } = await mesa(druida); // 4 preparadas, limite 5
  await ajustar("limite-de-preparadas", -3);
  const preparar = (...magias: string[]) =>
    bia.mutation(api.poderes.preparar, { personagemId, magias });
  await expect(preparar("salto")).rejects.toThrow("descanso longo");
  await preparar("raio-lunar", "curar-ferimentos");
  await expect(preparar("raio-lunar")).rejects.toThrow("descanso longo");
});

test("exaustão vai de 0 a 6 e muda deslocamento e PV", async () => {
  const { exaustao, ficha, numeros, caio } = await mesa(ladina);
  await exaustao(-1);
  expect((await ficha()).exaustao).toBe(0);
  await exaustao(1);
  await exaustao(1);
  expect((await numeros()).deslocamento).toMatchObject({ valor: 3.75 });
  await exaustao(1);
  await exaustao(1);
  expect((await numeros()).montada.pv).toBe(12);
  for (let i = 0; i < 4; i++) await exaustao(1);
  expect((await ficha()).exaustao).toBe(6);
  expect((await numeros()).deslocamento.valor).toBe(0);
  await expect(exaustao(1, caio)).rejects.toThrow(NEGADA);
});

test("ajuste manual soma no número certo e sai quando é removido", async () => {
  const { bia, personagemId, ver, ajustar, numeros } = await mesa(ladina);
  const antes = await numeros();
  expect(antes.ca.valor).toBe(14);
  await ajustar("ca", 1);
  await ajustar("pericia:furtividade", 2);
  await ajustar("percepcao-passiva", 5);
  await ajustar("iniciativa", -1);
  await ajustar("deslocamento", 1.5);
  await ajustar("pv", 6);
  await ajustar("carga", 10);
  const depois = await numeros();
  expect(depois.ca.valor).toBe(15);
  expect(depois.iniciativa.valor).toBe(antes.iniciativa.valor - 1);
  expect(depois.deslocamento.valor).toBe(antes.deslocamento.valor + 1.5);
  expect(depois.percepcaoPassiva).toBe(antes.percepcaoPassiva + 5);
  expect(depois.montada.pv).toBe(30);
  expect(depois.peso.maximo).toBe(antes.peso.maximo + 10);
  const furtividade = (n: typeof antes) => n.pericias.find((p) => p.chave === "furtividade")!.bonus;
  expect(furtividade(depois)).toBe(furtividade(antes) + 2);

  const daCa = (await ver()).personagem.ajustes!.find((a) => a.alvo === "ca")!;
  await bia.mutation(api.ajustes.remover, { personagemId, id: daCa.id });
  await bia.mutation(api.ajustes.remover, { personagemId, id: daCa.id }); // segundo toque
  expect((await numeros()).ca.valor).toBe(14);
});

test("ajuste no atributo muda tudo o que depende dele; na resistência, só ela", async () => {
  const { ajustar, numeros } = await mesa(ladina); // Destreza 17, +3
  const destreza = async () => (await numeros()).atributos.find((a) => a.chave === "destreza")!;
  const resistencia = (await destreza()).resistencia;
  await ajustar("atributo:destreza", 1, "resistencia");
  expect(await destreza()).toMatchObject({ valor: 17, mod: 3, resistencia: resistencia + 1 });
  await ajustar("atributo:destreza", 1, "valor");
  const { ca, iniciativa, ataques } = await numeros();
  expect([ca.valor, iniciativa.valor, ataques[0].acerto]).toEqual([15, 4, "+6"]);
  await ajustar("atributo:destreza", 99, "valor");
  expect((await destreza()).valor).toBe(30);
});

test("ajuste na arma separa acerto e dano e acompanha a arma", async () => {
  const { bia, ver, ajustar, numeros } = await mesa(ladina);
  const rapieira = (await ver()).itens.find((i) => i.item === "rapieira")!;
  const alvo = `arma:${rapieira._id}`;
  await ajustar(alvo, 1, "acerto");
  await ajustar(alvo, 2, "dano");
  expect((await numeros()).ataques[0]).toMatchObject({ alvo, acerto: "+6", dano: "1d8 + 5" });
  await bia.mutation(api.mochila.remover, { itemId: rapieira._id });
  await expect(ajustar(alvo, 1, "dano")).rejects.toThrow("não aceita ajuste");
  await bia.mutation(api.mochila.devolver, { itemId: rapieira._id });
  await ajustar(alvo, 1, "ambos");
});

test("ajuste em magia: CD, ataque, espaços e usos de habilidade", async () => {
  const { ajustar, gastar, numeros } = await mesa(druida);
  await ajustar("cd:sabedoria", 1, "ambos");
  await ajustar("espaco:1", -3);
  const { montada } = await numeros();
  expect(montada.cds[0]).toEqual({ atributo: "sabedoria", cd: 13, ataque: 5 });
  expect(montada.conjuracao!.espacos).toEqual([1, 2]);
  await gastar("espaco:1");
  await expect(gastar("espaco:1")).rejects.toThrow("acabou");
  await ajustar("habilidade:forma-selvagem", 1);
  for (let i = 0; i < 3; i++) await gastar("habilidade:forma-selvagem");
  await expect(gastar("habilidade:forma-selvagem")).rejects.toThrow("acabou");
  await ajustar("magia:produzir-chama", 1, "dano");
});

test("ajuste recusa alvo que a ficha não tem, zero, motivo vazio e quem é de fora", async () => {
  const { t, ajustar, caio, ana, campanhaId, ver } = await mesa(ladina);
  for (const alvo of ["", "ca:x", "nada", "pericia:x", "pericia:toString", "toString", "espaco:1", "limite-de-preparadas", "habilidade:furia", "arma:x"]) {
    const onde = alvo.startsWith("arma") ? ("dano" as const) : undefined;
    await expect(ajustar(alvo, 1, onde), alvo).rejects.toThrow("não aceita ajuste");
  }
  await expect(ajustar("ca", 0)).rejects.toThrow("não pode ser zero");
  await expect(ajustar("ca", 1.5)).rejects.toThrow("O ajuste vai até 99");
  await expect(ajustar("ca", 1, undefined, { motivo: "  " })).rejects.toThrow("Escreva o motivo");
  await expect(ajustar("ca", 1, "dano")).rejects.toThrow("Escolha onde somar");
  await expect(ajustar("atributo:forca", 1)).rejects.toThrow("Escolha onde somar");
  await expect(ajustar("ca", 1, undefined, { quem: caio })).rejects.toThrow(NEGADA);

  const cartao = async () => (await ana.query(api.fichas.daCampanha, { campanhaId }))[0];
  expect((await cartao()).temAjuste).toBe(false);
  await ajustar("ca", 1, undefined, { quem: ana });
  expect((await cartao()).temAjuste).toBe(true);
  expect((await ver()).mudancas[0]).toMatchObject({
    campo: "Armadura (CA)", para: "ajuste de +1: bênção do templo",
  });
  void t;
});
