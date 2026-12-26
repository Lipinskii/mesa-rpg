import { expect, test } from "vitest";
import { catalogoDeTeste as catalogo, barbaro, druida, ladina } from "./exemplos";
import { montarFicha } from "./ficha";
import type { Escolhas } from "./ficha";
import { habilidadesDaFicha } from "./habilidades";
import { MOEDAS, calcularTroca } from "./moedas";

const de = (escolhas: Escolhas) => habilidadesDaFicha(montarFicha(escolhas, catalogo), catalogo);

test("a especialização do ladino aparece com o que foi escolhido", () => {
  expect(de(ladina).find((h) => h.nome === "Especialização")).toMatchObject({
    origem: "Ladino",
    escolhido: "Furtividade e Ferramentas de ladrão",
  });
});

test("o terreno do druida e a vida extra do anão também aparecem", () => {
  expect(de(druida).find((h) => h.nome === "Terreno do círculo")).toMatchObject({
    origem: "Círculo da Terra",
    escolhido: "Floresta",
  });
  expect(de({ ...barbaro, raca: "anao-da-colina" }).map((h) => h.nome)).toContain(
    "Mais pontos de vida",
  );
});

test("toda habilidade do catálogo que a classe dá está na lista, sem repetir chave", () => {
  for (const escolhas of [ladina, druida, barbaro]) {
    const ficha = montarFicha(escolhas, catalogo);
    const chaves = habilidadesDaFicha(ficha, catalogo).map((h) => h.chave);
    expect(new Set(chaves).size).toBe(chaves.length);
    for (const parte of ficha.partes) {
      for (const efeito of parte.efeitos) {
        if (efeito.tipo === "habilidade") expect(chaves).toContain(efeito.habilidade);
      }
    }
  }
});

test("nenhuma troca de moedas cria nem perde dinheiro", () => {
  for (const a of MOEDAS) {
    for (const b of MOEDAS) {
      for (const n of [1, 7, 25, 1234]) {
        const { usa, recebe, sobra } = calcularTroca(a.chave, b.chave, n);
        expect(Number.isInteger(usa)).toBe(true);
        expect(usa * a.cobres).toBe(recebe * b.cobres);
        expect(usa + sobra).toBe(n);
      }
    }
  }
});
