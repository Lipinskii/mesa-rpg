import { expect, test } from "vitest";
import { antecedentes } from "../dados/antecedentes";
import { categorias } from "../dados/categorias";
import { classes, subclasses } from "../dados/classes";
import { habilidades } from "../dados/habilidades";
import { itens } from "../dados/itens";
import { magias } from "../dados/magias";
import { racas } from "../dados/racas";
import { barbaro, druida, ladina } from "./exemplos";
import { montarFicha } from "./ficha";
import type { Catalogo, Escolhas } from "./ficha";
import { numerosDaMesa, primeirosEmUso } from "./mesa";
import type { ItemGuardado } from "./mesa";

const catalogo = {
  antecedentes, categorias, classes, subclasses, habilidades, itens, magias, racas,
} as unknown as Catalogo;

/** "adaga:2" são duas nas mãos. */
const com = (escolhas: Escolhas, ...emUso: string[]) =>
  numerosDaMesa(
    escolhas,
    montarFicha(escolhas, catalogo),
    emUso.map((texto) => {
      const [item, n] = texto.split(":");
      return { item, quantidade: 2, emUso: true, naMao: Number(n ?? 1) };
    }),
    catalogo,
  );

test("CA: armadura, escudo, limite de Destreza e defesa do bárbaro", () => {
  expect(com(ladina).ca).toMatchObject({ valor: 13 });
  expect(com(ladina, "armadura-de-couro").ca).toEqual({
    valor: 14,
    origem: "11 de Armadura de couro e +3 de Destreza.",
    avisos: [],
  });
  expect(com(druida, "armadura-de-couro", "escudo").ca.valor).toBe(15);
  // Bárbaro sem armadura: 10 + Destreza 2 + Constituição 2, e o escudo ainda soma.
  expect(com(barbaro).ca.valor).toBe(14);
  expect(com(barbaro, "escudo").ca.valor).toBe(16);
  // A armadura média só deixa somar 2 de Destreza.
  expect(com(ladina, "peitoral").ca.valor).toBe(16);
  expect(com(ladina, "peitoral").ca.avisos[0]).toContain("Sem proficiência em Peitoral");
});

test("armadura pesada sem a Força pedida reduz o deslocamento", () => {
  const nim = com(ladina, "cota-de-malha");
  expect(nim.ca.valor).toBe(16);
  expect(nim.deslocamento.valor).toBe(4.5);
});

test("ataques: acuidade, proficiência e ataque extra com armas leves", () => {
  const [rapieira] = com(ladina, "rapieira").ataques;
  expect(rapieira).toMatchObject({ acerto: "+5", dano: "1d8 + 3", tipoDeDano: "perfuração" });

  const duas = com(ladina, "espada-curta", "adaga");
  expect(duas.ataques.map((a) => [a.nome, a.dano, a.acaoBonus])).toEqual([
    ["Espada curta", "1d6 + 3", false],
    ["Adaga", "1d4", true],
  ]);
  expect(com(ladina, "adaga:2").ataques).toHaveLength(2);

  const semExtra = com(ladina, "rapieira", "adaga");
  expect(semExtra.ataques.every((a) => !a.acaoBonus)).toBe(true);
  expect(semExtra.notaDosAtaques).toContain("não há ataque extra");

  // Druida não tem proficiência com espada grande: só a Força −1.
  expect(com(druida, "espada-grande").ataques[0]).toMatchObject({ acerto: "−1", dano: "2d6 − 1" });
});

test("arma versátil mostra os dois danos e avisa quando falta a mão", () => {
  expect(com(barbaro, "espada-longa").ataques[0].duasMaos).toEqual({ dano: "1d10 + 3", aviso: "" });
  expect(com(barbaro, "espada-longa", "escudo").ataques[0].duasMaos?.aviso).toContain("outra mão");
});

test("sem arma aparece o golpe desarmado", () => {
  expect(com(barbaro).ataques).toMatchObject([
    { nome: "Golpe desarmado", acerto: "+5", dano: "4" },
  ]);
});

test("perícias mostram todas, com a origem, e a percepção passiva", () => {
  const nim = com(ladina);
  expect(nim.pericias).toHaveLength(18);
  expect(nim.pericias.find((p) => p.chave === "furtividade")).toMatchObject({
    bonus: 7,
    origem: "+3 de Destreza e +4 de especialização (proficiência em dobro).",
  });
  expect(nim.pericias.find((p) => p.chave === "historia")?.treinada).toBe(false);
  expect(nim.percepcaoPassiva).toBe(13);
  expect(nim.atributos.find((a) => a.chave === "destreza")).toMatchObject({
    valor: 17,
    resistencia: 5,
    origem: "Valor 17: 15 da criação e 2 da raça.",
  });
});

test("começa com a primeira armadura, arma e escudo que cabem nas mãos", () => {
  const lista = (...chaves: string[]) => chaves.map((item) => ({ item }));
  expect([...primeirosEmUso(lista("escudo", "cimitarra", "armadura-de-couro"), catalogo)]).toEqual([
    "escudo", "cimitarra", "armadura-de-couro",
  ]);
  expect([...primeirosEmUso(lista("machado-grande", "machadinha", "escudo"), catalogo)]).toEqual([
    "machado-grande",
  ]);
});

test("bônus mágico entra no ataque, no dano e na CA", () => {
  const ficha = montarFicha(ladina, catalogo);
  const nim = (...lista: Partial<ItemGuardado>[]) =>
    numerosDaMesa(
      ladina, ficha,
      lista.map((i) => ({ item: "", quantidade: 1, emUso: true, ...i })),
      catalogo,
    );
  const armada = nim({ item: "rapieira", bonus: 1 }, { item: "armadura-de-couro", bonus: 2 });
  expect(armada.ataques[0]).toMatchObject({ nome: "Rapieira +1", acerto: "+6", dano: "1d8 + 4" });
  expect(armada.ca.valor).toBe(16);

  // Capa de proteção: só vale vestida e sintonizada.
  const capa = { item: "capa-de-protecao" };
  expect(nim(capa).ca.valor).toBe(13);
  expect(nim({ ...capa, sintonizado: true, emUso: false }).ca.valor).toBe(13);
  const protegida = nim({ ...capa, sintonizado: true });
  expect(protegida.ca.valor).toBe(14);
  expect(protegida.atributos[0]).toMatchObject({ resistencia: 0, resistenciaDeItens: "+1 de Capa de proteção" });
  // Braceletes não valem com armadura.
  const braceletes = { item: "braceletes-de-defesa", sintonizado: true };
  expect(nim(braceletes).ca.valor).toBe(15);
  expect(nim(braceletes, { item: "armadura-de-couro" }).ca.valor).toBe(14);

  const propria = nim({
    proprio: { nome: "Lâmina", resumo: "", categoria: "armas-marciais-corpo", dano: { dados: "1d8", tipo: "corte" }, propriedades: ["acuidade"] },
  });
  expect(propria.ataques[0]).toMatchObject({ nome: "Lâmina", acerto: "+3", dano: "1d8 + 3" });
});

test("peso soma itens, quantidades e moedas", () => {
  const { peso } = numerosDaMesa(
    ladina, montarFicha(ladina, catalogo),
    [
      { item: "adaga", quantidade: 2, emUso: false },
      { item: "", quantidade: 1, emUso: false, proprio: { nome: "Mapa", resumo: "", categoria: "geral" } },
    ],
    catalogo,
    { platina: 0, ouro: 50, electro: 0, prata: 50, cobre: 0 },
  );
  expect(peso).toEqual({ itens: 1, moedas: 1, total: 2, maximo: 60, semPeso: ["Mapa"] });
});
