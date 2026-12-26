import { expect, test } from "vitest";
import { modificador, pontosGastos, problemaNosAtributos } from "./atributos";
import type { Atributos } from "./atributos";
import { mediaDoDado, pvMaximo } from "./pv";

const atributos = (...v: number[]): Atributos => ({
  forca: v[0],
  destreza: v[1],
  constituicao: v[2],
  inteligencia: v[3],
  sabedoria: v[4],
  carisma: v[5],
});

test("modificador de atributo", () => {
  expect(modificador(10)).toBe(0);
  expect(modificador(11)).toBe(0);
  expect(modificador(15)).toBe(2);
  expect(modificador(20)).toBe(5);
  expect(modificador(9)).toBe(-1);
  expect(modificador(8)).toBe(-1);
  expect(modificador(1)).toBe(-5);
});

test("compra de pontos", () => {
  expect(pontosGastos(atributos(15, 15, 15, 8, 8, 8))).toBe(27);
  expect(pontosGastos(atributos(16, 8, 8, 8, 8, 8))).toBeNull();
  const problema = (...v: number[]) => problemaNosAtributos("pontos", atributos(...v));
  expect(problema(15, 15, 15, 8, 8, 8)).toBeNull();
  expect(problema(15, 15, 15, 9, 8, 8)).toBe("Passou dos 27 pontos.");
  expect(problema(15, 15, 14, 8, 8, 8)).toBe("Ainda há 2 pontos para usar.");
});

test("valores fixos e rolagem", () => {
  expect(problemaNosAtributos("fixos", atributos(8, 15, 14, 13, 12, 10))).toBeNull();
  expect(problemaNosAtributos("fixos", atributos(15, 15, 13, 12, 10, 8))).toContain("uma vez");
  expect(problemaNosAtributos("rolagem", atributos(18, 3, 10, 10, 10, 10))).toBeNull();
  expect(problemaNosAtributos("rolagem", atributos(19, 10, 10, 10, 10, 10))).toContain("3 a 18");
});

test("PV máximo", () => {
  expect(mediaDoDado(8)).toBe(5);
  expect(mediaDoDado(12)).toBe(7);
  expect(pvMaximo(8, 2, [])).toBe(10); // ladina de nível 1
  expect(pvMaximo(8, 2, [5, 5])).toBe(24); // ladina de nível 3
  expect(pvMaximo(12, 2, [7, 7])).toBe(32); // bárbaro de nível 3
  expect(pvMaximo(8, -2, [1])).toBe(7); // rolou 1 com Constituição baixa: ganha 1, não perde
});
