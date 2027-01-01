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
import { talentos } from "./talentos";

const chavesDe = (lista: { chave: string }[]) => lista.map((item) => item.chave);

/** Tudo o que tem efeitos e escolhas: raças, antecedentes e cada nível de classe. */
const partes = [
  ...racas,
  ...antecedentes,
  ...talentos,
  ...[...classes, ...subclasses].flatMap((classe) => classe.niveis),
];

test("nenhuma chave se repete", () => {
  for (const lista of [racas, classes, subclasses, habilidades, categorias, itens, magias, antecedentes, talentos]) {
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

test("toda classe vai do nível 1 ao 20, em ordem", () => {
  for (const classe of classes) {
    expect(classe.niveis.map((n) => n.nivel), classe.nome).toEqual(
      Array.from({ length: 20 }, (_, i) => i + 1),
    );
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
      (magia) => magia.circulo === 0 && (!escolha.classe || magia.classes.includes(escolha.classe)),
    );
    expect(truques.length, escolha.titulo).toBeGreaterThan(escolha.quantas);
  }
});

test("cada opção com efeitos próprios existe e dá magias que existem", () => {
  for (const escolha of partes.flatMap((parte) => parte.escolhas)) {
    if (!escolha.efeitosPorOpcao) continue;
    for (const opcao of Object.keys(escolha.efeitosPorOpcao)) expect(escolha.opcoes).toContain(opcao);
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

test("o druida tem a lista completa de cada círculo", () => {
  const doDruida = magias.filter((magia) => magia.classes.includes("druida"));
  const quantas = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((c) => doDruida.filter((magia) => magia.circulo === c).length);
  expect(quantas).toEqual([7, 16, 17, 12, 15, 14, 9, 5, 6, 4]);
});

test("toda magia que um item lança existe, e toda carga explica como volta", () => {
  for (const item of itens) {
    for (const magia of item.magias ?? []) expect(chavesDe(magias)).toContain(magia);
    expect(new Set(item.magias).size, item.nome).toBe(item.magias?.length ?? 0);
    if (item.cargas) expect(item.cargas.voltam, item.nome).toMatch(/[.]$/);
    if (item.categoria === "itens-magicos") expect(item.raridade, item.nome).toBeDefined();
    if (item.raridade) expect(item.resumo.length, item.nome).toBeGreaterThan(15);
    // O jogador pega pelo nome: dois iguais na lista confundem.
    expect(itens.filter((i) => i.nome === item.nome), item.nome).toHaveLength(1);
  }
});

/** Em quais níveis uma escolha ou habilidade aparece, na classe e na subclasse dela. */
const niveisDe = (chave: string, tem: (n: (typeof classes)[number]["niveis"][number]) => boolean) =>
  [...classes, ...subclasses]
    .filter((c) => c.chave === chave || ("classe" in c && c.classe === chave))
    .flatMap((c) => c.niveis.filter(tem).map((n) => n.nivel))
    .sort((a, b) => a - b);

test("as melhorias caem nos níveis certos: o ladino tem uma a mais", () => {
  const melhorias = (chave: string) =>
    niveisDe(chave, (n) => n.escolhas.some((e) => e.tipo === "melhoria"));
  expect(melhorias("barbaro")).toEqual([4, 8, 12, 16, 19]);
  expect(melhorias("druida")).toEqual([4, 8, 12, 16, 19]);
  expect(melhorias("ladino")).toEqual([4, 8, 10, 12, 16, 19]);
});

test("nenhum nível fica sem dar nada, contando subclasse, espaços e o que cresce", () => {
  for (const classe of classes) {
    const dela = [classe, ...subclasses.filter((s) => s.classe === classe.chave)];
    const chaves = dela.flatMap((c) =>
      c.niveis.flatMap((n) =>
        n.efeitos.flatMap((e) => (e.tipo === "habilidade" ? [e.habilidade] : [])),
      ),
    );
    const crescem = habilidades
      .filter((h) => chaves.includes(h.chave))
      .flatMap((h) => [...(h.usos ?? []), ...(h.porNivel ?? [])].map((l) => l.nivel));
    for (let nivel = 1; nivel <= 20; nivel++) {
      const da = dela.flatMap((c) => c.niveis.filter((n) => n.nivel === nivel));
      const ganha =
        crescem.includes(nivel) ||
        da.some((n) => n.efeitos.length > 0 || n.escolhas.length > 0 || n.espacos);
      expect(ganha, `${classe.nome} ${nivel}`).toBe(true);
    }
  }
});

test("os espaços de magia nunca diminuem, e somam 22 no nível 20", () => {
  const druida = classes.find((c) => c.chave === "druida")!;
  const totais = druida.niveis.map((n) => n.espacos!.reduce((a, b) => a + b, 0));
  expect(totais).toEqual([2, 3, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22]);
  // Cada círculo novo chega a cada dois níveis, até o 9º no nível 17.
  expect(druida.niveis.map((n) => n.espacos!.length)).toEqual(
    Array.from({ length: 20 }, (_, i) => Math.min(9, Math.ceil((i + 1) / 2))),
  );
});

test("cada terreno do druida dá duas magias nos níveis 3, 5, 7 e 9, do círculo certo", () => {
  const terreno = subclasses
    .flatMap((s) => s.niveis.flatMap((n) => n.escolhas))
    .find((e) => e.chave === "circulo-terreno")!;
  for (const [nome, efeitos] of Object.entries(terreno.efeitosPorOpcao!)) {
    const circulos = efeitos.map((e) =>
      e.tipo === "magia"
        ? [e.nivel ?? 3, magias.find((m) => m.chave === e.magia)!.circulo]
        : null,
    );
    expect(circulos, nome).toEqual([[3, 2], [3, 2], [5, 3], [5, 3], [7, 4], [7, 4], [9, 5], [9, 5]]);
  }
});
