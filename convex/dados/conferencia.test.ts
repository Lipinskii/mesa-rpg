import { expect, test } from "vitest";
import { racas } from "./racas";

test("nenhuma chave de raça se repete", () => {
  const chaves = racas.map((raca) => raca.chave);
  expect(new Set(chaves).size).toBe(chaves.length);
});

test("toda sub-raça aponta para uma raça que existe", () => {
  const chaves = racas.map((raca) => raca.chave);
  for (const raca of racas) {
    if (raca.racaMae) expect(chaves, raca.nome).toContain(raca.racaMae);
  }
});

test("toda raça que não é sub-raça tem deslocamento", () => {
  for (const raca of racas) {
    if (raca.racaMae) continue;
    const tipos = raca.efeitos.map((efeito) => efeito.tipo);
    expect(tipos, raca.nome).toContain("deslocamento");
  }
});