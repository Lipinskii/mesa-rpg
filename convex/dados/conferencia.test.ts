import { expect, test } from "vitest";
import { categorias, comSubcategorias } from "./categorias";
import { classes, subclasses } from "./classes";
import { habilidades } from "./habilidades";
import { itens } from "./itens";
import { pericias } from "./pericias";
import { racas } from "./racas";

const chavesDe = (lista: { chave: string }[]) => lista.map((item) => item.chave);

test("nenhuma chave se repete", () => {
  for (const lista of [racas, classes, subclasses, habilidades, categorias, itens]) {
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
  const partes = [...racas, ...[...classes, ...subclasses].flatMap((c) => c.niveis)];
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
  const partes = [...racas, ...[...classes, ...subclasses].flatMap((c) => c.niveis)];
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

test("o equipamento das classes e dos pacotes existe", () => {
  const opcoes = classes.flatMap((c) => c.equipamento).flatMap((grupo) => grupo.opcoes);
  const citados = [
    ...opcoes.flatMap((opcao) => opcao.itens),
    ...itens.flatMap((item) => item.conteudo ?? []),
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
