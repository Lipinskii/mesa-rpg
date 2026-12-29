/// <reference types="vite/client" />
import type { Auth } from "convex/server";
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { ladina } from "./regras/exemplos";
import {
  ajusteDaGrade, casaEm, casaVale, casasDoTamanho, centroDa, comprimento, distancia, gradeDe, gradeDoAjuste, gradeVale, linhasDaGrade, quadradosDe, siglaDe,
} from "./regras/mapa";
import schema from "./schema";

vi.mock("@convex-dev/auth/server", () => ({
  getAuthUserId: async (ctx: { auth: Auth }) =>
    (await ctx.auth.getUserIdentity())?.subject ?? null,
}));

const mini = "data:image/webp;base64,AAAA";

async function mesa() {
  const t = convexTest(schema, import.meta.glob("./**/*.{ts,js}"));
  const pessoa = async (nome: string) =>
    t.withIdentity({ subject: await t.run((ctx) => ctx.db.insert("users", { nome })) });
  const [ana, bia, rui] = [await pessoa("Ana"), await pessoa("Bia"), await pessoa("Rui")];
  const campanhaId = await ana.mutation(api.campanhas.criar, { nome: "Costa" });
  const { codigo } = await ana.query(api.campanhas.ver, { campanhaId });
  await bia.mutation(api.campanhas.entrar, { codigo: codigo! });
  const guardar = (tipo = "image/webp", bytes = 10) =>
    t.run((ctx) => ctx.storage.store(new Blob([new Uint8Array(bytes)], { type: tipo })));
  const enviar = async (nome = "Cripta", arquivoId?: Id<"_storage">) =>
    ana.mutation(api.mapas.salvar, {
      campanhaId, nome, miniatura: mini, largura: 2400, altura: 1200, arquivoId: arquivoId ?? (await guardar()),
    });
  const existe = (id: Id<"_storage">) => t.run(async (ctx) => (await ctx.db.system.get("_storage", id)) !== null);
  return { t, ana, bia, rui, codigo: codigo!, campanhaId, guardar, enviar, existe };
}

test("o jogador só vê o mapa que está na mesa", async () => {
  const { ana, bia, rui, campanhaId, enviar } = await mesa();
  const mapaId = (await enviar())!;
  expect(await bia.query(api.mapas.daMesa, { campanhaId })).toBeNull();
  await expect(bia.query(api.mapas.listar, { campanhaId })).rejects.toThrow("Só o mestre");
  await expect(bia.query(api.mapas.ver, { mapaId })).rejects.toThrow("Só o mestre");
  await ana.mutation(api.mapas.porNaMesa, { campanhaId, mapaId });
  const visto = await bia.query(api.mapas.daMesa, { campanhaId });
  expect(visto).toMatchObject({ nome: "Cripta", largura: 2400 });
  expect(visto!.url).toContain("http");
  await expect(rui.query(api.mapas.daMesa, { campanhaId })).rejects.toThrow("não participa");
  await ana.mutation(api.mapas.porNaMesa, { campanhaId });
  expect(await bia.query(api.mapas.daMesa, { campanhaId })).toBeNull();
});

test("só o mestre envia, muda, troca e apaga", async () => {
  const { bia, campanhaId, guardar, enviar } = await mesa();
  const mapaId = (await enviar())!;
  const arquivoId = await guardar();
  for (const pedido of [
    bia.mutation(api.mapas.pedirEnvio, { campanhaId }),
    bia.mutation(api.mapas.salvar, { campanhaId, arquivoId, nome: "X", miniatura: mini, largura: 1, altura: 1 }),
    bia.mutation(api.mapas.mudar, { mapaId, nome: "X" }),
    bia.mutation(api.mapas.porNaMesa, { campanhaId, mapaId }),
    bia.mutation(api.mapas.apagar, { mapaId }),
  ]) await expect(pedido).rejects.toThrow("Só o mestre");
});

test("o arquivo que não serve é recusado e some do espaço", async () => {
  const { enviar, guardar, existe } = await mesa();
  for (const arquivoId of [await guardar("application/pdf"), await guardar("image/webp", 3_000_001)]) {
    expect(await enviar("Ruim", arquivoId)).toBeNull();
    expect(await existe(arquivoId)).toBe(false);
  }
  const bom = await guardar();
  await enviar("Bom", bom);
  await expect(enviar("De novo", bom)).rejects.toThrow("envio");
});

test("apagar tira da mesa e libera o espaço; há um limite de mapas", async () => {
  const { ana, campanhaId, guardar, enviar, existe } = await mesa();
  const arquivoId = await guardar();
  const mapaId = (await enviar("Cripta", arquivoId))!;
  await ana.mutation(api.mapas.porNaMesa, { campanhaId, mapaId });
  await ana.mutation(api.mapas.apagar, { mapaId });
  expect(await existe(arquivoId)).toBe(false);
  expect(await ana.query(api.mapas.daMesa, { campanhaId })).toBeNull();
  for (let i = 0; i < 30; i++) await enviar(`Mapa ${i}`);
  await expect(ana.mutation(api.mapas.pedirEnvio, { campanhaId })).rejects.toThrow("30 mapas");
  expect(await enviar("A mais")).toBeNull();
});

test("um mapa de outra campanha não entra na mesa", async () => {
  const { ana, enviar } = await mesa();
  const mapaId = (await enviar())!;
  const outra = await ana.mutation(api.campanhas.criar, { nome: "Outra" });
  await expect(ana.mutation(api.mapas.porNaMesa, { campanhaId: outra, mapaId })).rejects.toThrow("outra campanha");
});

test("o grid salva, muda e sai; valores impossíveis são recusados", async () => {
  const { ana, enviar } = await mesa();
  const mapaId = (await enviar())!;
  const grade = { lado: 100, x: 10, y: -20 };
  await ana.mutation(api.mapas.mudar, { mapaId, nome: " Cripta 2 ", grade });
  expect(await ana.query(api.mapas.ver, { mapaId })).toMatchObject({ nome: "Cripta 2", grade });
  await ana.mutation(api.mapas.mudar, { mapaId, nome: "Cripta" });
  expect((await ana.query(api.mapas.ver, { mapaId }))!.grade).toBeUndefined();
  for (const lado of [0, -5, 2, 9999, Infinity])
    await expect(ana.mutation(api.mapas.mudar, { mapaId, nome: "C", grade: { lado, x: 0, y: 0 } })).rejects.toThrow("quadrados");
});

test("as contas do grid", () => {
  const m = { largura: 2400, altura: 1200 };
  const grade = gradeDoAjuste(m, { colunas: 24, tamanho: 0, x: 0.1, y: -0.2 });
  expect(grade).toEqual({ lado: 100, x: 10, y: -20 });
  expect(quadradosDe(m, grade)).toEqual({ colunas: 24, linhas: 12 });
  const a = { colunas: 23, tamanho: 1.5, x: -0.25, y: 0.4 };
  const volta = ajusteDaGrade(m, gradeDoAjuste(m, a));
  for (const k of ["colunas", "tamanho", "x", "y"] as const) expect(volta[k]).toBeCloseTo(a[k]);
  const { verticais, horizontais } = linhasDaGrade(m, grade);
  expect([verticais[0], verticais.length, horizontais[0], horizontais.length]).toEqual([10, 24, 80, 12]);
  expect(gradeVale(m, grade)).toBe(true);
});

/** Um combate com a Nim, da Bia, um goblin à vista e um vulto escondido, no mapa da mesa. */
async function lutando() {
  const m = await mesa();
  await m.t.mutation(internal.catalogo.semear, {});
  const personagemId = await m.bia.mutation(api.personagens.comecar, {});
  await m.bia.mutation(api.personagens.salvar, { personagemId, mudancas: ladina });
  await m.bia.mutation(api.personagens.concluir, { personagemId });
  await m.bia.mutation(api.personagens.ligar, { personagemId, campanhaId: m.campanhaId });
  await m.rui.mutation(api.campanhas.entrar, { codigo: m.codigo });
  await m.ana.mutation(api.combate.comecar, { campanhaId: m.campanhaId });
  const { combate } = (await m.ana.query(api.combate.doMestre, { campanhaId: m.campanhaId }))!;
  for (const [nome, iniciativa, escondido] of [["Goblin", 20, false], ["Vulto", 1, true]] as const)
    await m.ana.mutation(api.combate.adicionarInimigos, {
      combateId: combate._id, nome, quantidade: 1, pv: 7, iniciativa, juntos: true, escondido,
    });
  const mapaId = (await m.enviar())!;
  await m.ana.mutation(api.mapas.porNaMesa, { campanhaId: m.campanhaId, mapaId });
  const ver = (quem: typeof m.ana, paraTv?: boolean) =>
    quem.query(api.mapas.miniaturas, { campanhaId: m.campanhaId, paraTv });
  const { combatentes } = (await m.ana.query(api.combate.doMestre, { campanhaId: m.campanhaId }))!;
  const id = (comeco: string) => combatentes.find((c) => c.nome.startsWith(comeco))!._id;
  const por = (quem: typeof m.ana, comeco: string, coluna = 3, linha = 2, em = mapaId) =>
    quem.mutation(api.mapas.moverMiniatura, { combatenteId: id(comeco), mapaId: em, casa: { coluna, linha } });
  return { ...m, combate, mapaId, ver, por, id };
}

test("cada um move o que pode, e o escondido só aparece para o mestre", async () => {
  const { ana, bia, rui, campanhaId, ver, por, combate } = await lutando();
  expect((await ver(ana)).lista).toHaveLength(3);
  expect((await ver(bia)).lista).toMatchObject([{ meu: true, movel: true, lugar: null }]);
  expect((await ver(rui)).lista).toEqual([]);
  await por(bia, "Nim");
  await por(ana, "Goblin", 5);
  await por(ana, "Vulto", 6);
  await expect(por(bia, "Goblin")).rejects.toThrow("só pode mover a sua");
  await expect(por(rui, "Nim")).rejects.toThrow("só pode mover a sua");
  for (const visto of [await ver(bia), await ver(rui), await ver(ana, true)]) {
    expect(visto.lista).toHaveLength(2);
    expect(JSON.stringify(visto)).not.toMatch(/Goblin|Vulto/); // ainda não agiram
    expect(visto.lista.find((x) => x.inimigo)).toMatchObject({ nome: null, movel: false, grupo: null, naVez: false });
  }
  await ana.mutation(api.combate.iniciar, { combateId: combate._id });
  expect((await ver(bia)).lista.some((x) => x.naVez)).toBe(false); // a vez é do goblin, sem nome
  const { vez, rodada } = (await ana.query(api.combate.doMestre, { campanhaId }))!.combate;
  await ana.mutation(api.combate.passar, { combateId: combate._id, vez, rodada });
  expect((await ver(bia)).lista.find((x) => x.inimigo)).toMatchObject({ nome: "Goblin", movel: false });
});

test("as miniaturas da TV desligam sem sumir dos celulares", async () => {
  const { ana, bia, campanhaId, ver, por } = await lutando();
  await por(bia, "Nim");
  expect((await ver(ana, true)).lista).toHaveLength(1);
  await expect(bia.mutation(api.mapas.mostrarNaTv, { campanhaId, ligadas: false })).rejects.toThrow("Só o mestre");
  await ana.mutation(api.mapas.mostrarNaTv, { campanhaId, ligadas: false });
  expect(await ver(ana, true)).toMatchObject({ naTv: false, lista: [] });
  expect((await ver(bia)).lista).toHaveLength(1);
});

test("cada mapa guarda o seu lugar, dentro da imagem", async () => {
  const { ana, bia, campanhaId, mapaId, enviar, ver, por, id } = await lutando();
  for (const [c, l] of [[24, 0], [0, 12], [-1, 0], [1.5, 0]]) await expect(por(ana, "Nim", c, l)).rejects.toThrow("fora do mapa");
  await por(ana, "Nim", 23, 11);
  const outro = (await enviar("Outro"))!;
  await ana.mutation(api.mapas.porNaMesa, { campanhaId, mapaId: outro });
  await expect(por(bia, "Nim", 1, 1)).rejects.toThrow("mudou");
  expect((await ver(bia)).lista[0].lugar).toBeNull();
  await por(bia, "Nim", 1, 1, outro);
  await ana.mutation(api.mapas.porNaMesa, { campanhaId, mapaId });
  expect((await ver(bia)).lista[0].lugar).toEqual({ coluna: 23, linha: 11 });
  await ana.mutation(api.mapas.mudar, { mapaId, nome: "Cripta", grade: { lado: 240, x: 0, y: 0 } });
  expect((await ver(bia)).lista[0].lugar).toBeNull(); // só há 10 por 5 agora
  await ana.mutation(api.mapas.mudar, { mapaId, nome: "Cripta" });
  expect((await ver(bia)).lista[0].lugar).not.toBeNull();
  await bia.mutation(api.mapas.moverMiniatura, { combatenteId: id("Nim"), mapaId });
  expect((await ver(bia)).lista[0].lugar).toBeNull();
});

test("as contas das casas", () => {
  const m = { largura: 2400, altura: 1200 };
  const grade = { lado: 100, x: 10, y: -20 };
  expect(casaEm(m, grade, { x: 115, y: 85 })).toEqual({ coluna: 1, linha: 1 });
  expect(casaEm(m, grade, { x: -500, y: 9999 })).toEqual({ coluna: 0, linha: 11 });
  expect(centroDa(grade, { coluna: 1, linha: 1 })).toEqual({ x: 160, y: 130 });
  expect(casaVale(m, grade, { coluna: 23, linha: 11 })).toBe(true);
  expect(casaVale(m, grade, { coluna: 24, linha: 0 })).toBe(false);
  expect(gradeDe(m).lado).toBe(100);
  expect(["Goblin 12", "Nim", "Lobo atroz 3", "Élfico"].map(siglaDe)).toEqual(["G12", "Ni", "L3", "Él"]);
});

test("o que anda no turno soma, desfaz e zera na vez seguinte", async () => {
  const { ana, bia, rui, campanhaId, combate, mapaId, enviar, ver, por, id } = await lutando();
  const nim = async () => (await ver(bia)).lista.find((x) => x.meu)!;
  await por(bia, "Nim", 3, 2);
  await por(bia, "Nim", 4, 2); // antes de começar não conta
  await bia.mutation(api.combate.rolar, { combatenteId: id("Nim"), d20: 10 });
  await ana.mutation(api.combate.iniciar, { combateId: combate._id });
  await por(bia, "Nim", 5, 2); // vez do goblin
  expect(await nim()).toMatchObject({ caminho: [], passo: null });
  expect(await ver(bia)).toMatchObject({ rodando: true, vezDe: [] });
  const passar = async () => {
    const { vez, rodada } = (await ana.query(api.combate.doMestre, { campanhaId }))!.combate;
    await ana.mutation(api.combate.passar, { combateId: combate._id, vez, rodada });
  };
  await passar();
  expect((await ver(rui)).vezDe).toEqual([expect.stringMatching(/^Nim/)]); // mesmo fora do mapa
  expect((await nim()).passo).toMatchObject({ metros: null, parado: false, correu: 0 });
  await por(bia, "Nim", 7, 3);
  await por(bia, "Nim", 7, 3); // soltou no mesmo lugar
  await por(bia, "Nim", 7, 6);
  expect(comprimento((await nim()).caminho)).toBe(7.5);
  await bia.mutation(api.combate.usar, { combatenteId: id("Nim"), gasto: "acao", nome: "Correr" });
  expect((await nim()).passo!.correu).toBe(1);
  await bia.mutation(api.mapas.desfazerMovimento, { combatenteId: id("Nim") });
  expect(await nim()).toMatchObject({ lugar: { coluna: 7, linha: 3 }, caminho: { length: 2 }, andou: 3 });
  // Ir a outro mapa e voltar, ou voltar a vez e avançar, não devolve o que andou.
  const outro = (await enviar("Outro"))!;
  await ana.mutation(api.mapas.porNaMesa, { campanhaId, mapaId: outro });
  await por(bia, "Nim", 1, 1, outro);
  await por(bia, "Nim", 2, 1, outro);
  expect((await nim()).andou).toBe(4.5);
  await ana.mutation(api.mapas.porNaMesa, { campanhaId, mapaId });
  expect((await nim()).andou).toBe(4.5);
  const agora = (await ana.query(api.combate.doMestre, { campanhaId }))!.combate;
  await ana.mutation(api.combate.voltar, { combateId: combate._id, vez: agora.vez, rodada: agora.rodada });
  await passar();
  expect((await nim()).andou).toBe(4.5);
  await por(bia, "Nim", 7, 5);
  expect((await nim()).andou).toBe(7.5);
  await bia.mutation(api.mapas.desfazerMovimento, { combatenteId: id("Nim") });
  await expect(bia.mutation(api.mapas.desfazerMovimento, { combatenteId: id("Nim") })).rejects.toThrow("Não há");
  await expect(bia.mutation(api.mapas.desfazerMovimento, { combatenteId: id("Goblin") })).rejects.toThrow("a sua");
  await por(bia, "Nim", 8, 3);
  for (let i = 0; i < 3; i++) await passar();
  expect(await nim()).toMatchObject({ naVez: true, caminho: [], andou: 0, lugar: { coluna: 8, linha: 3 } });
});

test("a criatura grande ocupa mais quadrados e cabe no mapa", async () => {
  const { ana, bia, combate, campanhaId, mapaId, ver, por, id } = await lutando();
  await ana.mutation(api.combate.adicionarInimigos, {
    combateId: combate._id, nome: "Alce", quantidade: 1, pv: 13, criatura: "elk", iniciativa: 30, juntos: true, escondido: false,
  });
  const { combatentes } = (await ana.query(api.combate.doMestre, { campanhaId }))!;
  const alce = combatentes.find((c) => c.nome === "Alce")!._id;
  await ana.mutation(api.mapas.moverMiniatura, { combatenteId: alce, mapaId, casa: { coluna: 23, linha: 5 } });
  await ana.mutation(api.combate.iniciar, { combateId: combate._id });
  const visto = async (quem: typeof ana) => (await ver(quem)).lista.find((x) => x.lugar)!;
  expect(await visto(ana)).toMatchObject({ casas: 2, lugar: { coluna: 22, linha: 5 }, passo: { metros: 15 } });
  expect(await visto(bia)).toMatchObject({ casas: 2, nome: null, passo: null, caminho: [] });
  await ana.mutation(api.mapas.mudarTamanho, { combatenteId: alce, casas: 3 });
  expect(await visto(bia)).toMatchObject({ casas: 3, lugar: { coluna: 21, linha: 5 } });
  await expect(ana.mutation(api.mapas.mudarTamanho, { combatenteId: alce, casas: 5 })).rejects.toThrow("1 a 4");
  await por(bia, "Nim");
  await expect(bia.mutation(api.mapas.mudarTamanho, { combatenteId: id("Nim"), casas: 2 })).rejects.toThrow("Só o mestre");
});

test("as contas da distância e do tamanho", () => {
  const c = (coluna: number, linha: number) => ({ coluna, linha });
  expect(distancia(c(0, 0), c(3, 2))).toBe(4.5);
  expect(comprimento([c(0, 0), c(1, 1), c(1, 4)])).toBe(6);
  expect(comprimento([])).toBe(0);
  expect(["Miúdo", "Grande", "Enorme", "Imenso", undefined].map(casasDoTamanho)).toEqual([1, 2, 3, 4, 1]);
  const m = { largura: 2400, altura: 1200 };
  const grade = { lado: 100, x: 0, y: 0 };
  expect(casaEm(m, grade, centroDa(grade, c(5, 5), 2), 2)).toEqual(c(5, 5));
  expect(casaEm(m, grade, { x: 9999, y: 9999 }, 3)).toEqual(c(21, 9));
});
