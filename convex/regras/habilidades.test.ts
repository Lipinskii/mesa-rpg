import { expect, test } from "vitest";
import { catalogoDeTeste as catalogo, barbaro, druida, ladina } from "./exemplos";
import { montarFicha } from "./ficha";
import type { Escolhas } from "./ficha";
import { habilidadesDaFicha } from "./habilidades";
import { numerosDaMesa } from "./mesa";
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

test("tirar uma habilidade da ficha muda os números dela", () => {
  const com = (escolhas: Escolhas, ...habilidadesRemovidas: string[]) => {
    const p = { ...escolhas, habilidadesRemovidas };
    const ficha = montarFicha(p, catalogo);
    return { ficha, numeros: numerosDaMesa(p, ficha, [], catalogo) };
  };
  expect(com(barbaro).numeros.ca.valor).toBe(14);
  expect(com(barbaro, "defesa-sem-armadura").numeros.ca.valor).toBe(12);
  const furtividade = (r: ReturnType<typeof com>) =>
    r.numeros.pericias.find((p) => p.chave === "furtividade")!.bonus;
  expect(furtividade(com(ladina))).toBe(7);
  const semEspecializacao = com(ladina, "ladino-especializacao");
  expect(furtividade(semEspecializacao)).toBe(5);
  // Continua conhecida, para poder voltar.
  const nomes = habilidadesDaFicha(semEspecializacao.ficha, catalogo).map((h) => h.nome);
  expect(nomes).toContain("Especialização");
  const anao = { ...barbaro, raca: "anao-da-colina" };
  expect(com(anao).ficha.pv! - com(anao, "pv-por-nivel").ficha.pv!).toBe(3);
});
