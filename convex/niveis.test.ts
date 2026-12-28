/// <reference types="vite/client" />
import type { Auth } from "convex/server";
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { barbaro, catalogoDeTeste as catalogo, druida, ladina } from "./regras/exemplos";
import { montarFicha } from "./regras/ficha";
import type { Escolhas } from "./regras/ficha";
import { habilidadesDaFicha } from "./regras/habilidades";
import { numerosDaMesa } from "./regras/mesa";
import { calcularSubida } from "./regras/nivel";
import schema from "./schema";

vi.mock("@convex-dev/auth/server", () => ({
  getAuthUserId: async (ctx: { auth: Auth }) =>
    (await ctx.auth.getUserIdentity())?.subject ?? null,
}));

const NEGADA = "Esta ficha não existe ou não é sua.";
type Pedido = { respostas?: Record<string, string[]>; metodoPv?: "media" | "rolagem"; dado?: number };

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

  const ver = () => bia.query(api.fichas.ver, { personagemId });
  const ficha = async () => montarFicha((await ver()).personagem, catalogo);
  const nivel = async () => (await ver()).personagem.nivel;
  const subir = async ({ respostas = {}, ...resto }: Pedido = {}, quem = bia, de?: number) =>
    quem.mutation(api.niveis.subir, { personagemId, de: de ?? (await nivel()), respostas, ...resto });
  const voltar = async () => bia.mutation(api.niveis.voltar, { personagemId, de: await nivel() });
  return { t, ana, bia, caio, campanhaId, personagemId, ver, ficha, subir, voltar };
}

test("subir soma o PV do nível, pede a melhoria e não sobe dois de uma vez", async () => {
  const { ver, ficha, subir, caio, ana } = await mesa(ladina); // 24 PV, média, Constituição +2
  await expect(subir()).rejects.toThrow("Falta escolher: Atributo ou talento.");
  await expect(subir({ respostas: { "melhoria-4": ["destreza"] } })).rejects.toThrow("Falta escolher");
  await expect(subir({}, caio)).rejects.toThrow(NEGADA);
  const respostas = { "melhoria-4": ["destreza", "constituicao"] };
  await subir({ respostas });
  expect((await ver()).personagem).toMatchObject({ nivel: 4, pvAtual: 31 });
  // Destreza 17 vira 18, e o modificador vai a +4. Constituição 14 vira 15 e não muda o PV.
  expect((await ficha()).atributos).toMatchObject({ destreza: 18, constituicao: 15 });
  await expect(subir({ respostas }, undefined, 3)).rejects.toThrow("já está no nível 4");
  await subir({}, ana); // o mestre também sobe
  expect((await ver()).mudancas[0]).toMatchObject({ campo: "Nível", de: "4", para: "5" });
});

test("subir a Constituição vale para os níveis de antes, e o ferido continua ferido", async () => {
  const { bia, personagemId, ver, ficha, subir } = await mesa(ladina);
  await bia.mutation(api.fichas.mudarVida, { personagemId, acao: "dano", quantidade: 20 });
  await subir({ respostas: { "melhoria-4": ["constituicao", "constituicao"] } });
  expect((await ficha()).pv).toBe(24 + 5 + 3 + 3); // o nível novo, e +1 em cada um dos três
  expect((await ver()).personagem.pvAtual).toBe(4 + 11);
});

test("na primeira subida se escolhe o método, e só o mestre muda depois", async () => {
  const primeiro = { ...barbaro, nivel: 1, metodoPv: undefined };
  const { ana, bia, personagemId, ver, ficha, subir } = await mesa(primeiro); // d12, Constituição +2
  expect((await ficha()).pv).toBe(14);
  await expect(subir()).rejects.toThrow("Escolha como calcular");
  await expect(subir({ metodoPv: "rolagem", dado: 13 })).rejects.toThrow("de 1 a 12");
  await subir({ metodoPv: "rolagem", dado: 9 });
  expect((await ficha()).pv).toBe(14 + 11);
  const subclasse = { respostas: { subclasse: ["caminho-do-furioso"] } };
  // O método pedido depois da primeira vez é ignorado.
  await expect(subir({ ...subclasse, metodoPv: "media" })).rejects.toThrow("Digite o resultado do d12");
  await subir({ ...subclasse, dado: 1 });
  expect((await ficha()).pv).toBe(25 + 3);

  const mudar = (quem: typeof bia, metodoPv: "media" | "rolagem") =>
    quem.mutation(api.niveis.mudarMetodoPv, { personagemId, metodoPv });
  await expect(mudar(bia, "media")).rejects.toThrow("Só o mestre");
  await mudar(ana, "media");
  expect((await ficha()).pv).toBe(28); // os níveis já ganhos não mudam
  await subir({ respostas: { "melhoria-4": ["forca", "forca"] } });
  expect((await ficha()).pv).toBe(28 + 9);
  await mudar(ana, "rolagem");
  expect((await ficha()).pv).toBe(37);
  await subir({ dado: 2 });
  expect((await ficha()).pv).toBe(37 + 4);
  expect((await ver()).personagem.pvPorNivel).toEqual([9, 1, 7, 2]);
});

test("a druida ganha truque, magias do terreno e espaços", async () => {
  const { ver, ficha, subir } = await mesa(druida);
  await subir({ respostas: { "melhoria-4": ["sabedoria", "sabedoria"], "classe-truque-4": ["resistencia"] } });
  const magias = async () => (await ver()).magias.map((m) => [m.magia, m.fonte, m.preparada]);
  expect(await magias()).toContainEqual(["resistencia", "Druida", "sempre"]);
  await subir();
  expect((await ficha()).conjuracao).toMatchObject({ espacos: [4, 3, 2], limite: 8 });
  expect(await magias()).toContainEqual(["convocar-relampagos", "Círculo da Terra", "sempre"]);
  expect(await magias()).toContainEqual(["crescer-plantas", "Círculo da Terra", "sempre"]);
});

test("o truque do círculo não é oferecido de novo, e a volta tira magias altas demais", async () => {
  const { bia, personagemId, ver, subir, voltar } = await mesa(druida); // Bordão místico é do círculo
  const melhoria = { "melhoria-4": ["sabedoria", "sabedoria"] };
  await expect(
    subir({ respostas: { ...melhoria, "classe-truque-4": ["bordao-mistico"] } }),
  ).rejects.toThrow("Falta escolher: Mais um truque");
  await subir({ respostas: { ...melhoria, "classe-truque-4": ["resistencia"] } });
  await subir();
  await bia.mutation(api.descansos.descansar, {
    personagemId, tipo: "longo", dados: 0, soma: 0, alimentado: true,
  });
  await bia.mutation(api.poderes.preparar, { personagemId, magias: ["salto", "luz-do-dia"] });
  await voltar();
  const preparadas = (await ver()).magias.filter((m) => m.preparada === "sim").map((m) => m.magia);
  expect(preparadas).toEqual(["salto"]);
});

test("magia que já estava na ficha não se repete quando vem com o nível", async () => {
  const { bia, personagemId, ver, subir } = await mesa(druida);
  await bia.mutation(api.poderes.adicionarMagia, { personagemId, magia: "resistencia", fonte: "Talento" });
  await subir({ respostas: { "melhoria-4": ["sabedoria", "sabedoria"], "classe-truque-4": ["resistencia"] } });
  const iguais = (await ver()).magias.filter((m) => m.magia === "resistencia");
  expect(iguais).toMatchObject([{ fonte: "Druida", preparada: "sempre" }]);
  expect(iguais[0].foraDasRegras).toBeUndefined();
});

test("talento entra como habilidade, e o mestre vê quando falta o requisito", async () => {
  const { ver, ficha, subir } = await mesa(ladina); // Força 8
  await subir({ respostas: { "melhoria-4": ["talento:agarrador"] } });
  const { talentosForaDasRegras } = await ficha();
  expect(talentosForaDasRegras[0].motivo).toBe("Agarrador pede Força 13, e a sua é 8.");
  const agarrador = habilidadesDaFicha(await ficha(), catalogo).find((h) => h.chave === "agarrador");
  expect(agarrador).toMatchObject({ origem: "Agarrador", adicionada: { propria: false } });
  for (const de of [4, 5, 6]) {
    await subir({
      respostas: de === 5 ? { "ladino-especializacao-6": ["percepcao", "acrobacia"] } : {},
    });
  }
  await expect(subir({ respostas: { "melhoria-8": ["talento:agarrador"] } })).rejects.toThrow("já tem este talento");
  await expect(subir({ respostas: { "melhoria-8": ["talento:voar"] } })).rejects.toThrow("não está mais no catálogo");
  expect((await ver()).personagem.nivel).toBe(7);
});

test("a segunda especialização não repete a primeira", async () => {
  const { ficha, subir } = await mesa(ladina); // já tem Furtividade e ferramentas de ladrão
  await subir({ respostas: { "melhoria-4": ["destreza", "destreza"] } });
  await subir();
  await expect(
    subir({ respostas: { "ladino-especializacao-6": ["furtividade", "percepcao"] } }),
  ).rejects.toThrow("Falta escolher: Mais especialização");
  await subir({ respostas: { "ladino-especializacao-6": ["percepcao", "investigacao"] } });
  expect([...(await ficha()).especialistas].sort()).toEqual([
    "ferramentas-de-ladrao", "furtividade", "investigacao", "percepcao",
  ]);
});

test("voltar um nível tira o que ele deu, e subir de novo pergunta outra vez", async () => {
  const { ver, ficha, subir, voltar } = await mesa(druida);
  const antes = await ver();
  await subir({ respostas: { "melhoria-4": ["sabedoria", "sabedoria"], "classe-truque-4": ["resistencia"] } });
  await voltar();
  const depois = await ver();
  expect(depois.personagem).toMatchObject({ nivel: 3, pvAtual: antes.personagem.pvAtual });
  expect(depois.personagem.respostas).toEqual(antes.personagem.respostas);
  expect(depois.magias).toEqual(antes.magias);
  expect((await ficha()).pv).toBe(24);
  await expect(subir()).rejects.toThrow("Falta escolher");
});

test("respostas que sobraram do rascunho não escolhem pelo jogador", async () => {
  // Começou a criar no nível 3, escolheu a subclasse, e concluiu no nível 1.
  const { subir, voltar } = await mesa({ ...ladina, nivel: 1 });
  await subir({ metodoPv: "media" });
  await expect(subir()).rejects.toThrow("Falta escolher: Arquétipo de ladino.");
  await voltar();
  await expect(voltar()).rejects.toThrow("já está no nível 1");
});

/** Sobe até o 20 só com as regras, como o servidor faz. */
function ateOVinte(escolhas: Escolhas, respostas: Record<string, string[]>) {
  let personagem = { ...escolhas } as Doc<"personagens">;
  while (personagem.nivel < 20) {
    const { problema, novo } = calcularSubida(personagem, catalogo, { respostas });
    expect(problema, `nível ${personagem.nivel + 1}`).toBe("");
    personagem = novo;
  }
  const ficha = montarFicha(personagem, catalogo);
  expect(ficha.pendencias).toEqual([]);
  expect(calcularSubida(personagem, catalogo, { respostas }).problema).toContain("até o nível 20");
  return { ficha, numeros: numerosDaMesa(personagem, ficha, [], catalogo) };
}
const agoraDe = (ficha: ReturnType<typeof montarFicha>, chave: string) =>
  habilidadesDaFicha(ficha, catalogo).find((h) => h.chave === chave)!;

test("o bárbaro chega ao nível 20 com Força e Constituição 24", () => {
  const { ficha, numeros } = ateOVinte(barbaro, {
    "melhoria-4": ["forca", "forca"],
    "melhoria-8": ["forca", "forca"],
    "melhoria-12": ["constituicao", "constituicao"],
    "melhoria-16": ["constituicao", "constituicao"],
    "melhoria-19": ["constituicao", "destreza"],
  });
  expect(ficha.atributos).toMatchObject({ forca: 24, constituicao: 24, destreza: 15 });
  expect(ficha.proficiencia).toBe(6);
  expect(ficha.pv).toBe(12 + 19 * 7 + 20 * 7);
  expect(numeros.deslocamento.valor).toBe(12);
  expect(numeros.ca.valor).toBe(10 + 2 + 7);
  expect(agoraDe(ficha, "furia")).toMatchObject({ agora: "+4 no dano, sem limite de usos", usos: undefined });
  expect(agoraDe(ficha, "critico-brutal").agora).toBe("3 dados a mais");
});

test("o movimento rápido não vale com armadura pesada", () => {
  const p = { ...barbaro, nivel: 5, respostas: { ...barbaro.respostas, "melhoria-4": ["forca", "forca"] } };
  const ficha = montarFicha(p, catalogo);
  const com = (item: string) =>
    numerosDaMesa(p, ficha, [{ item, quantidade: 1, emUso: true }], catalogo).deslocamento.valor;
  expect(com("peitoral")).toBe(12);
  expect(com("cota-de-malha")).toBe(9);
});

test("a ladina chega ao nível 20 com 10d6, e a sabedoria vira resistência", () => {
  const { ficha, numeros } = ateOVinte(ladina, {
    "melhoria-4": ["destreza", "destreza"],
    "ladino-especializacao-6": ["percepcao", "investigacao"],
    "melhoria-8": ["destreza", "constituicao"],
    "melhoria-10": ["constituicao", "sabedoria"],
    "melhoria-12": ["sabedoria", "sabedoria"],
    "melhoria-16": ["talento:agarrador"],
    "melhoria-19": ["carisma", "carisma"],
  });
  expect(ficha.atributos).toMatchObject({ destreza: 20, constituicao: 16, sabedoria: 15 });
  expect(agoraDe(ficha, "ataque-furtivo").agora).toBe("10d6 de dano extra");
  expect(agoraDe(ficha, "golpe-de-sorte").usos).toMatchObject({ total: 1, voltaNo: "curto" });
  const sabedoria = numeros.atributos.find((a) => a.chave === "sabedoria")!;
  expect(sabedoria).toMatchObject({ resistenciaTreinada: true, resistencia: 8 });
});

test("a druida chega ao nível 20 com o 9º círculo", () => {
  const { ficha } = ateOVinte(druida, {
    "melhoria-4": ["sabedoria", "sabedoria"],
    "classe-truque-4": ["resistencia"],
    "melhoria-8": ["sabedoria", "sabedoria"],
    "classe-truque-10": ["druidismo"],
    "melhoria-12": ["constituicao", "constituicao"],
    "melhoria-16": ["constituicao", "constituicao"],
    "melhoria-19": ["destreza", "destreza"],
  });
  expect(ficha.conjuracao).toMatchObject({ limite: 24, espacos: [4, 3, 3, 3, 3, 2, 2, 1, 1] });
  expect(ficha.conjuracao!.sempre).toHaveLength(8);
  expect(agoraDe(ficha, "forma-selvagem")).toMatchObject({
    agora: "desafio até 1, sem limite de usos", usos: undefined,
  });
});

test("nenhuma melhoria passa de 20, nem na criação em nível alto", () => {
  const p = {
    ...barbaro, nivel: 12,
    respostas: { ...barbaro.respostas, "melhoria-4": ["forca", "forca"], "melhoria-8": ["forca", "forca"], "melhoria-12": ["forca", "forca"] },
  };
  const { pendencias, atributos } = montarFicha(p, catalogo);
  expect(atributos!.forca).toBe(20);
  expect(pendencias).toEqual([
    { etapa: "atributos", situacao: "rever", motivo: "Nível 12: Força não passa de 20. Escolha outro." },
  ]);
});
