import { expect, test } from "vitest";
import { criaturas } from "../dados/criaturas";
import { catalogoDeTeste, druida, ladina } from "./exemplos";
import { montarFicha } from "./ficha";
import { numerosDaMesa } from "./mesa";
import { criteriosDaForma, danoNaForma, motivoDaForma, numerosNaForma, vidaDeAgora } from "./formas";

const animal = (chave: string) => criaturas.find((c) => c.chave === chave)!;
const base = montarFicha(druida, catalogoDeTeste);
const criterios = (nivel: number, ...habilidades: string[]) =>
  criteriosDaForma({
    nivel,
    removidas: [],
    partes: [{ efeitos: habilidades.map((h) => ({ tipo: "habilidade", habilidade: h })) }] as unknown as typeof base.partes,
  })!;

test("os limites crescem com o nível", () => {
  expect(criteriosDaForma(montarFicha(ladina, catalogoDeTeste))).toBeUndefined();
  expect(criteriosDaForma(base)).toMatchObject({ desafio: 0.25, nada: false, voa: false, horas: 1, gasto: "acao" });
  expect(criterios(4, "forma-selvagem")).toMatchObject({ desafio: 0.5, nada: true, voa: false, horas: 2 });
  expect(criterios(8, "forma-selvagem")).toMatchObject({ desafio: 1, voa: true });
  const lua = (n: number) => criterios(n, "forma-selvagem", "forma-selvagem-de-combate");
  expect([2, 5, 6, 9, 18].map((n) => lua(n).desafio)).toEqual([1, 1, 2, 3, 6]);
  expect(lua(2).gasto).toBe("bonus");
});

test("o motivo de cada recusa", () => {
  const c = criterios(2, "forma-selvagem");
  expect(motivoDaForma(animal("wolf"), c)).toBe("");
  expect(motivoDaForma(animal("brown-bear"), c)).toContain("desafio 1, e você chega até 1/4");
  expect(motivoDaForma(animal("bat"), c)).toContain("Voa");
  expect(motivoDaForma(animal("giant-frog"), c)).toContain("Nada");
  expect(motivoDaForma(animal("swarm-of-rats"), c)).toContain("enxame");
  expect(motivoDaForma(animal("goblin"), c)).toContain("só de animais");
  expect(motivoDaForma(animal("fire-elemental"), c)).toContain("Círculo da Lua");
  const lua10 = criterios(10, "forma-selvagem-de-combate", "forma-selvagem-elemental");
  expect(motivoDaForma(animal("fire-elemental"), lua10)).toBe("");
});

test("o dano que passa do animal chega na pessoa", () => {
  const forma = { criatura: "wolf", nome: "Lobo", pv: 11, maximo: 11 };
  expect(danoNaForma(forma, 10)).toEqual({ forma: { ...forma, pv: 1 }, sobra: 0 });
  expect(danoNaForma(forma, 11)).toEqual({ forma: undefined, sobra: 0 });
  expect(danoNaForma(forma, 15)).toEqual({ forma: undefined, sobra: 4 });
  expect(vidaDeAgora({ pvAtual: 20, forma }, 24)).toEqual({ pv: 11, maximo: 11, forma: "Lobo" });
  expect(vidaDeAgora({ pvAtual: 20 }, 24)).toEqual({ pv: 20, maximo: 24 });
});

test("na ficha, o corpo é do animal e a mente é da pessoa", () => {
  const meus = numerosDaMesa(druida, base, [], catalogoDeTeste);
  const n = numerosNaForma(meus, animal("wolf"));
  const de = (lista: typeof meus, chave: string) => lista.atributos.find((a) => a.chave === chave)!;
  expect(de(n, "forca")).toMatchObject({ valor: 12, mod: 1, resistencia: 1 });
  expect(de(n, "sabedoria")).toEqual(de(meus, "sabedoria"));
  expect(n).toMatchObject({ ca: { valor: 13 }, deslocamento: { valor: 12 } });
  expect(n.iniciativa.valor).toBe(2);
  expect(n.ataques.map((a) => [a.nome, a.acerto, a.dano])).toEqual([["Mordida", "+4", "2d4 + 2"]]);
  const pericia = (lista: typeof meus, chave: string) => lista.pericias.find((p) => p.chave === chave)!.bonus;
  expect(pericia(n, "furtividade")).toBe(4);
  expect(pericia(n, "natureza")).toBe(pericia(meus, "natureza"));
});
