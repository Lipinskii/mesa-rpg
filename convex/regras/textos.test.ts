import { expect, test } from "vitest";
import { combina, escreverPreco, lerInteiro } from "./textos";

test("1.000 é mil, e o que não é inteiro não passa", () => {
  expect(lerInteiro("1.000")).toBe(1000);
  expect(lerInteiro(" 12 ")).toBe(12);
  for (const errado of ["2,5", "2.5", "1.0", "-3", "", "abc"]) expect(lerInteiro(errado)).toBeNaN();
});

test("busca por palavras soltas e sem acento", () => {
  expect(combina("Cota de malha", "cota malha")).toBe(true);
  expect(combina("Capa de proteção", "protecao")).toBe(true);
  expect(combina("Capa de proteção", "capa anel")).toBe(false);
  expect(combina("Sino", "")).toBe(true);
});

test("preço em cobres vira moedas", () => {
  expect(escreverPreco(1250)).toBe("12 PO e 5 PP");
  expect(escreverPreco(0.2)).toBe("0,2 PC");
});
