import { expect, test } from "vitest";
import { antecedentes } from "../dados/antecedentes";
import { categorias } from "../dados/categorias";
import { classes, subclasses } from "../dados/classes";
import { habilidades } from "../dados/habilidades";
import { itens } from "../dados/itens";
import { magias } from "../dados/magias";
import { racas } from "../dados/racas";
import { montarFicha } from "./ficha";
import type { Catalogo, Escolhas, FichaMontada } from "./ficha";
import { barbaro, druida, ladina } from "./exemplos";

const catalogo = {
  antecedentes, categorias, classes, subclasses, habilidades, itens, magias, racas,
} as unknown as Catalogo;

const montar = (escolhas: Escolhas) => montarFicha(escolhas, catalogo);
const motivos = (ficha: FichaMontada) => ficha.pendencias.map((p) => `${p.etapa}: ${p.motivo}`);
const escolha = (ficha: FichaMontada, chave: string) =>
  ficha.escolhas.find((e) => e.chave === chave)!;

test("os três personagens iniciais ficam completos, com os números de 2014", () => {
  const nim = montar(ladina);
  expect(motivos(nim)).toEqual([]);
  expect(nim).toMatchObject({ pv: 24, ca: 14, iniciativa: 3, deslocamento: 7.5, ouro: 15 });
  // Furtividade especializada: Destreza +3 e o dobro da proficiência
  expect(nim.pericias.find((p) => p.chave === "furtividade")?.bonus).toBe(7);

  const lia = montar(druida);
  expect(motivos(lia)).toEqual([]);
  expect(lia.atributos).toMatchObject({ sabedoria: 15, destreza: 15, inteligencia: 13 });
  expect(lia).toMatchObject({ pv: 24, deslocamento: 9 });
  expect(lia.conjuracao).toMatchObject({ cd: 12, limite: 5, espacos: [4, 2] });
  expect(lia.cds).toEqual([
    { atributo: "sabedoria", cd: 12 },
    { atributo: "inteligencia", cd: 11 },
  ]);
  expect(lia.conjuracao?.sempre).toEqual(["pele-de-arvore", "patas-de-aranha"]);

  const kor = montar(barbaro);
  expect(motivos(kor)).toEqual([]);
  expect(kor).toMatchObject({ pv: 32, ca: 14, deslocamento: 9 });
  expect(kor.conjuracao).toBeNull();
});

test("um rascunho vazio diz o que falta, na ordem das etapas", () => {
  const vazio = montar({ nome: "", nivel: 1, pvPorNivel: [], respostas: {}, equipamento: {} });
  expect([...new Set(vazio.pendencias.map((p) => p.etapa))]).toEqual([
    "nome", "raca", "classe", "atributos", "pericias", "equipamento", "magias",
  ]);
  expect(vazio.pendencias.every((p) => p.situacao === "falta")).toBe(true);
  expect(montar({ ...ladina, raca: "halfling" }).pendencias).toEqual([
    { etapa: "raca", situacao: "falta", motivo: "Escolha a sub-raça." },
  ]);
});

test("trocar de classe mantém o que vale e pede revisão só do que mudou", () => {
  const trocada = montar({ ...ladina, classe: "druida" });
  const pericias = escolha(trocada, "classe-pericias");
  expect(pericias.validas).toEqual(["percepcao"]);
  expect(pericias.invalidas).toEqual(["furtividade", "acrobacia", "investigacao"]);
  expect(trocada.pendencias.filter((p) => p.situacao === "rever").map((p) => p.etapa)).toEqual([
    "pericias",
  ]);
  for (const etapa of ["nome", "raca", "atributos"]) {
    expect(trocada.pendencias.some((p) => p.etapa === etapa)).toBe(false);
  }
  // Voltar para ladino deixa tudo como estava.
  expect(montar({ ...ladina, classe: "ladino" }).pendencias).toEqual([]);
});

test("perícia que já veio da raça ou do antecedente não é escolhida de novo", () => {
  const lia = montar(druida);
  const opcoes = escolha(lia, "classe-pericias").opcoes;
  expect(opcoes.find((o) => o.chave === "percepcao")?.jaTem).toBe("Elfo");
  expect(opcoes.find((o) => o.chave === "religiao")?.jaTem).toBe("Acólito");
  const repetida = montar({
    ...druida,
    respostas: { ...druida.respostas, "classe-pericias": ["percepcao", "natureza"] },
  });
  expect(escolha(repetida, "classe-pericias").validas).toEqual(["natureza"]);
});

test("baixar o nível deixa de pedir a subclasse", () => {
  const nivel1 = montar({ ...ladina, nivel: 1 });
  expect(nivel1.escolhas.some((e) => e.tipo === "subclasse")).toBe(false);
  expect(nivel1.pendencias).toEqual([]);
  expect(nivel1.pv).toBe(10);
  const semSub = { ...ladina.respostas };
  delete semSub.subclasse;
  expect(motivos(montar({ ...ladina, respostas: semSub }))).toEqual([
    "classe: Arquétipo de ladino: falta 1.",
  ]);
});

test("dado de vida impossível, ouro rolado e magias demais", () => {
  const rolado = { ...ladina, metodoPv: "rolagem" as const };
  expect(motivos(montar({ ...rolado, pvPorNivel: [4, 9] }))).toEqual([
    "classe: No nível 3, o d8 vai só até 8.",
  ]);
  expect(montar({ ...rolado, pvPorNivel: [1, 8] }).pv).toBe(23);

  const compra = { ...ladina, trocaPorOuro: true };
  expect(motivos(montar({ ...compra, ouroRolado: 17 }))).toEqual([
    "equipamento: Digite a soma de 4d4, de 4 a 16.",
  ]);
  const comprando = montar({ ...compra, ouroRolado: 10 });
  expect(comprando).toMatchObject({ ouro: 100, itens: [], ca: 13, pendencias: [] });

  const demais = [...druida.magiasPreparadas!, "salto", "enredar"];
  expect(motivos(montar({ ...druida, magiasPreparadas: demais }))).toEqual([
    "magias: Você preparou 6 magias, e o limite é 5.",
  ]);
});

test("o anão da colina ganha 1 PV por nível e tudo o que o anão tem", () => {
  const anao = montar({
    ...barbaro,
    raca: "anao-da-colina",
    respostas: { ...barbaro.respostas, "raca-ferramenta": ["ferramentas-de-cervejeiro"] },
  });
  expect(anao.pendencias).toEqual([]);
  // Constituição 14 + 2 = 16 (+3): 15 + 10 + 10, mais 3 da raça
  expect(anao).toMatchObject({ pv: 38, deslocamento: 7.5 });
});
