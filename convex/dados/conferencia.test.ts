import { expect, test } from "vitest";
import { antecedentes } from "./antecedentes";
import { categorias, comSubcategorias } from "./categorias";
import { classes, subclasses } from "./classes";
import { habilidades } from "./habilidades";
import { idiomas } from "./idiomas";
import { itens } from "./itens";
import { magias } from "./magias";
import { pericias } from "./pericias";
import { racas } from "./racas";

const chavesDe = (lista: { chave: string }[]) => lista.map((item) => item.chave);

/** Tudo o que tem efeitos e escolhas: raças, antecedentes e cada nível de classe. */
const partes = [
  ...racas,
  ...antecedentes,
  ...[...classes, ...subclasses].flatMap((classe) => classe.niveis),
];

test("nenhuma chave se repete", () => {
  for (const lista of [racas, classes, subclasses, habilidades, categorias, itens, magias, antecedentes]) {
    const chaves = chavesDe(lista);
    expect(chaves).toEqual([...new Set(chaves)]);
  }
});

test("toda sub-raça aponta para uma raça que existe", () => {
  for (const raca of racas) {
    if (raca.racaMae) expect(chavesDe(racas), raca.nome).toContain(raca.racaMae);
  }
});

test("toda raça que não é sub-raça tem deslocamento", () => {
  for (const raca of racas) {
    if (raca.racaMae) continue;
    const tipos = raca.efeitos.map((efeito) => efeito.tipo);
    expect(tipos, raca.nome).toContain("deslocamento");
  }
});

test("toda classe tem os níveis 1, 2 e 3, em ordem", () => {
  for (const classe of classes) {
    expect(classe.niveis.map((n) => n.nivel), classe.nome).toEqual([1, 2, 3]);
  }
});

test("toda subclasse pertence a uma classe que pede a escolha dela", () => {
  for (const sub of subclasses) {
    const classe = classes.find((c) => c.chave === sub.classe);
    const escolhas = classe?.niveis.flatMap((n) => n.escolhas.map((e) => e.tipo));
    expect(escolhas, sub.nome).toContain("subclasse");
  }
});

test("toda habilidade citada existe, e nenhuma escolha pede mais do que oferece", () => {
  for (const { efeitos, escolhas } of partes) {
    for (const efeito of efeitos) {
      if (efeito.tipo === "habilidade") {
        expect(chavesDe(habilidades)).toContain(efeito.habilidade);
      }
    }
    for (const escolha of escolhas) {
      if (escolha.opcoes) {
        expect(escolha.opcoes.length, escolha.titulo).toBeGreaterThanOrEqual(escolha.quantas);
      }
    }
  }
});

test("todo item está em uma categoria que existe", () => {
  for (const item of itens) {
    expect(chavesDe(categorias), item.nome).toContain(item.categoria);
  }
  for (const categoria of categorias) {
    if (categoria.mae) expect(chavesDe(categorias), categoria.nome).toContain(categoria.mae);
  }
});

test("toda proficiência é de uma perícia, item ou categoria que existe", () => {
  const conhecidas = [...Object.keys(pericias), ...chavesDe(itens), ...chavesDe(categorias)];
  for (const { efeitos, escolhas } of partes) {
    for (const efeito of efeitos) {
      if (efeito.tipo === "proficiencia") expect(conhecidas).toContain(efeito.em);
    }
    for (const escolha of escolhas) {
      if (escolha.tipo !== "pericia" && escolha.tipo !== "ferramenta") continue;
      for (const opcao of escolha.opcoes ?? []) expect(conhecidas).toContain(opcao);
    }
  }
});

test("o equipamento das classes, dos pacotes e dos antecedentes existe", () => {
  const opcoes = classes.flatMap((c) => c.equipamento).flatMap((grupo) => grupo.opcoes);
  const citados = [
    ...opcoes.flatMap((opcao) => opcao.itens),
    ...itens.flatMap((item) => item.conteudo ?? []),
    ...antecedentes.flatMap((antecedente) => antecedente.itens),
  ];
  for (const { item } of citados) expect(chavesDe(itens)).toContain(item);

  for (const { escolher } of opcoes) {
    if (!escolher) continue;
    const categoriasAceitas = comSubcategorias(escolher.categoria);
    expect(itens.some((item) => categoriasAceitas.includes(item.categoria))).toBe(true);
  }
});

test("o bárbaro escolhe duas armas e leva o pacote", () => {
  const barbaro = classes.find((c) => c.chave === "barbaro");
  expect(barbaro?.equipamento.map((grupo) => grupo.chave)).toEqual(["arma", "segunda-arma", "fixo"]);
});

test("todo idioma que alguém ganha está na lista", () => {
  for (const { efeitos } of partes) {
    for (const efeito of efeitos) {
      if (efeito.tipo === "idioma") expect(idiomas).toContain(efeito.idioma);
    }
  }
});

test("toda escolha de truque tem truques suficientes para escolher", () => {
  for (const escolha of partes.flatMap((parte) => parte.escolhas)) {
    if (escolha.tipo !== "truque") continue;
    const truques = magias.filter(
      (magia) => magia.circulo === 0 && magia.classes.includes(escolha.classe ?? ""),
    );
    expect(truques.length, escolha.titulo).toBeGreaterThan(escolha.quantas);
  }
});

test("cada opção com efeitos próprios existe e dá magias que existem", () => {
  for (const escolha of partes.flatMap((parte) => parte.escolhas)) {
    if (!escolha.efeitosPorOpcao) continue;
    expect(Object.keys(escolha.efeitosPorOpcao).sort()).toEqual([...(escolha.opcoes ?? [])].sort());
    for (const efeito of Object.values(escolha.efeitosPorOpcao).flat()) {
      if (efeito.tipo === "magia") expect(chavesDe(magias)).toContain(efeito.magia);
    }
  }
});

test("toda magia tem componente, e as de concentração têm duração", () => {
  for (const magia of magias) {
    expect(Object.keys(magia.componentes).length, magia.nome).toBeGreaterThan(0);
    if (magia.concentracao) expect(magia.duracao, magia.nome).toMatch(/^Até /);
  }
});

test("o druida tem 7 truques, 16 magias de 1º círculo e 17 de 2º", () => {
  const doDruida = magias.filter((magia) => magia.classes.includes("druida"));
  const quantas = [0, 1, 2].map((c) => doDruida.filter((magia) => magia.circulo === c).length);
  expect(quantas).toEqual([7, 16, 17]);
});

test("toda magia que um item lança existe, e todo item com magia tem cargas", () => {
  for (const item of itens) {
    for (const magia of item.magias ?? []) expect(chavesDe(magias)).toContain(magia);
    expect(!!item.magias, item.nome).toBe(!!item.cargas);
  }
});
