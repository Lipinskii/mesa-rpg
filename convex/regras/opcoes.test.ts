import { expect, test } from "vitest";
import type { Doc } from "../_generated/dataModel";
import { criaturas } from "../dados/criaturas";
import { habilidadesDoLivro as doLivro } from "../dados/livroDoJogador/habilidades";
import { barbaro, catalogoDeTeste, druida, ladina } from "./exemplos";
import type { Escolhas } from "./ficha";
import { montarFicha } from "./ficha";
import { numerosDaMesa } from "./mesa";
import { CUSTOS, FORA_DO_COMBATE, LEMBRETES, magiaImpedida, opcoesDeCombate, somarNaConta } from "./opcoes";

const opcoesDe = (escolhas: Escolhas, resto: {
  gastos?: Record<string, number>;
  magias?: { magia: string; preparada: "sempre" | "sim" | "nao"; fonte?: string }[];
  itens?: { item: string; emUso?: boolean }[];
  emFuria?: boolean;
} = {}) => {
  const personagem = { ...escolhas, gastos: resto.gastos } as unknown as Doc<"personagens">;
  const ficha = montarFicha(personagem, catalogoDeTeste);
  const itens = (resto.itens ?? []).map((i, n) => ({ _id: `i${n}`, quantidade: 1, ...i })) as unknown as Doc<"itensDoPersonagem">[];
  const magias = (resto.magias ?? []).map((m, n) => ({ _id: `m${n}`, fonte: ficha.classe!.nome, ...m })) as unknown as Doc<"magiasDoPersonagem">[];
  const numeros = numerosDaMesa(personagem, ficha, itens, catalogoDeTeste);
  return opcoesDeCombate({ personagem, ficha, numeros, itens, magias, habilidades: [], catalogo: catalogoDeTeste, emFuria: resto.emFuria });
};
const nomes = (r: ReturnType<typeof opcoesDe>, gasto: string, tipo?: string) =>
  r.opcoes.filter((o) => o.gasto === gasto && (!tipo || o.tipo === tipo)).map((o) => o.nome);

test("as chaves das tabelas existem no catálogo", () => {
  const todas = new Set([...catalogoDeTeste.habilidades, ...doLivro].map((h) => h.chave));
  const usadas = [...Object.keys(CUSTOS), ...Object.values(CUSTOS).map(([r]) => r), ...FORA_DO_COMBATE, ...LEMBRETES];
  expect(usadas.filter((c) => !todas.has(c))).toEqual([]);
});

test("a ladina vê a rapieira com o furtivo, e a ação ardilosa como bônus", () => {
  const r = opcoesDe(ladina, { itens: [{ item: "rapieira", emUso: true }] });
  const rapieira = r.opcoes.find((o) => o.nome === "Atacar com Rapieira")!;
  expect(rapieira).toMatchObject({ gasto: "acao", direita: "+5" });
  expect(rapieira.detalhe).toContain("+2d6 com vantagem");
  expect(nomes(r, "bonus")).toContain("Ação ardilosa");
  expect(nomes(r, "reacao")).toEqual(["Ataque de oportunidade"]);
  expect(nomes(r, "acao", "geral")).toContain("Esquivar");
});

test("o uso que acabou some das opções", () => {
  expect(nomes(opcoesDe(barbaro), "bonus")).toContain("Fúria");
  expect(nomes(opcoesDe(barbaro, { gastos: { "habilidade:furia": 99 } }), "bonus")).not.toContain("Fúria");
});

test("magias: só as preparadas, no tempo certo e com espaço", () => {
  const foco = [{ item: "bolsa-de-componentes" }];
  const magias = [
    { magia: "curar-ferimentos", preparada: "sim" as const },
    { magia: "palavra-curativa", preparada: "sim" as const },
    { magia: "enredar", preparada: "nao" as const },
  ];
  const r = opcoesDe(druida, { magias, itens: foco });
  expect(nomes(r, "acao", "magia")).toEqual(["Curar ferimentos"]);
  expect(nomes(r, "bonus", "magia")).toHaveLength(1);
  const cura = r.opcoes.find((o) => o.nome === "Curar ferimentos")!;
  expect(cura.formas.map((f) => f.circulo)).toEqual([1, 2]);
  const semPrimeiro = opcoesDe(druida, { magias, itens: foco, gastos: { "espaco:1": 4 } });
  expect(semPrimeiro.opcoes.find((o) => o.nome === "Curar ferimentos")!.formas.map((f) => f.circulo)).toEqual([2]);
  const sem = opcoesDe(druida, { magias, itens: foco, gastos: { "espaco:1": 4, "espaco:2": 9 } });
  expect(nomes(sem, "acao", "magia")).toEqual([]);
});

test("magia com a ação bônus só combina com truque na ação", () => {
  const cura = { gasto: "acao" as const, circulo: 1 };
  expect(magiaImpedida(cura, { bonus: { magia: 1 } })).toContain("só truques");
  expect(magiaImpedida(cura, { bonus: {} })).toBe("");
  expect(magiaImpedida({ gasto: "acao", circulo: 0 }, { bonus: { magia: 1 } })).toBe("");
  expect(magiaImpedida({ gasto: "bonus", circulo: 1 }, { acao: { magia: 2 } })).not.toBe("");
  expect(magiaImpedida({ gasto: "bonus", circulo: 1 }, { acao: { magia: 0 } })).toBe("");
  expect(magiaImpedida({ gasto: "bonus" }, { acao: { magia: 2 } })).toBe("");
});

test("em fúria: dano maior com Força, sem magias, sem outra Fúria e com o Frenesi", () => {
  expect(somarNaConta("1d8 − 1", 2)).toBe("1d8 + 1");
  expect(somarNaConta("1d8", 2)).toBe("1d8 + 2");
  const itens = [{ item: "machado-grande", emUso: true }];
  const calmo = opcoesDe(barbaro, { itens });
  const bravo = opcoesDe(barbaro, { itens, emFuria: true });
  const machado = (r: typeof calmo) => r.opcoes.find((o) => o.nome === "Atacar com Machado grande")!.detalhe;
  expect(machado(calmo)).toContain("1d12 + 3");
  expect(machado(bravo)).toContain("1d12 + 5");
  expect(nomes(calmo, "bonus")).not.toContain("Frenesi");
  expect(nomes(bravo, "bonus")).toContain("Frenesi");
  expect(nomes(bravo, "bonus")).not.toContain("Fúria");
});

test("a forma selvagem lista os animais escolhidos, e no corpo de um deles só valem os ataques dele", () => {
  const personagem = { ...druida } as unknown as Doc<"personagens">;
  const ficha = montarFicha(personagem, catalogoDeTeste);
  const numeros = numerosDaMesa(personagem, ficha, [], catalogoDeTeste);
  const lobo = criaturas.find((c) => c.chave === "wolf")!;
  const urso = criaturas.find((c) => c.chave === "brown-bear")!;
  const magias = [{ _id: "m", fonte: "Druida", magia: "curar-ferimentos", preparada: "sim" }] as unknown as Doc<"magiasDoPersonagem">[];
  const pedir = (resto: object) =>
    opcoesDeCombate({ personagem, ficha, numeros, itens: [], magias, habilidades: [], catalogo: catalogoDeTeste, ...resto });

  const virar = pedir({ animais: [lobo, urso] }).opcoes.filter((o) => o.tipo === "forma");
  expect(virar.map((o) => [o.nome, o.gasto, o.formas.length])).toEqual([["Virar Lobo", "acao", 1], ["Virar Urso-pardo", "acao", 0]]);
  expect(pedir({}).opcoes.some((o) => o.nome.startsWith("Escolha os seus animais"))).toBe(true);

  const { opcoes, lembretes } = pedir({ animais: [lobo], noCorpoDe: lobo });
  expect(opcoes.filter((o) => o.tipo === "ataque")).toMatchObject([{ nome: "Mordida", direita: "+4" }]);
  expect(opcoes.some((o) => o.tipo === "magia")).toBe(false);
  expect(opcoes.find((o) => o.tipo === "forma")).toMatchObject({ nome: "Voltar à sua forma", gasto: "bonus" });
  expect(lembretes.map((l) => l.nome)).toContain("Táticas de bando");
});

test("as magias de itens cobram as cargas certas, e as de vestir só saem em uso", () => {
  const ficha = montarFicha(druida, catalogoDeTeste);
  const ver = (item: string, resto: object = {}) => {
    const itens = [{ _id: "i", item, quantidade: 1, emUso: false, sintonizado: true, ...resto }] as never;
    const numeros = numerosDaMesa(druida, ficha, itens, catalogoDeTeste);
    return opcoesDeCombate({
      personagem: druida as never, ficha, numeros, itens, magias: [], habilidades: [], catalogo: catalogoDeTeste, emFuria: false,
    }).opcoes.filter((o) => o.chave.startsWith("item:"));
  };
  const cura = ver("cajado-da-cura", { cargasGastas: 7 });
  expect(cura.map((o) => [o.nome, o.formas.map((f) => f.quantos)])).toEqual([["Curar ferimentos", [1, 2, 3]], ["Restauração menor", [2]]]);
  expect(ver("varinha-das-bolas-de-fogo")[0].formas.at(-1)).toMatchObject({ rotulo: "7 cargas, 9º círculo", quantos: 7 });
  expect(ver("varinha-das-bolas-de-fogo", { sintonizado: false })).toEqual([]);
  expect(ver("botas-de-levitacao")).toEqual([]);
  expect(ver("botas-de-levitacao", { emUso: true })[0].formas).toEqual([{ rotulo: "" }]);
});
