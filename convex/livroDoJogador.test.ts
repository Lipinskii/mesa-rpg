import { expect, test } from "vitest";
import { livroDoJogador as livro } from "./dados/livroDoJogador";
import { pericias } from "./dados/pericias";
import type { Efeito, Escolha } from "./dados/tipos";
import { barbaro, catalogoDeTeste } from "./regras/exemplos";
import { montarFicha } from "./regras/ficha";
import type { Catalogo, EscolhaPronta, Escolhas } from "./regras/ficha";

const catalogo = {
  ...catalogoDeTeste,
  ...Object.fromEntries(
    Object.entries(livro).map(([t, linhas]) => [t, [...catalogoDeTeste[t as keyof typeof livro], ...linhas]]),
  ),
} as unknown as Catalogo;
const chaves = (tabela: keyof Catalogo) => new Set(catalogo[tabela].map((x) => x.chave));

test("nada se repete, e tudo o que o livro cita existe", () => {
  for (const tabela of Object.keys(livro) as (keyof typeof livro)[]) {
    expect(chaves(tabela).size, tabela).toBe(catalogo[tabela].length);
  }
  const faltam = new Set<string>();
  const existe = (tabela: keyof Catalogo, chave: string | undefined) => {
    if (chave && !chaves(tabela).has(chave)) faltam.add(`${tabela}: ${chave}`);
  };
  const verEfeitos = (efeitos: Efeito[]) => {
    for (const e of efeitos) {
      if ("habilidade" in e) existe("habilidades", e.habilidade);
      if (e.tipo === "magia") existe("habilidades", e.recurso);
      if (e.tipo === "magia" || e.tipo === "magiaNaLista") existe("magias", e.magia);
      if (e.tipo === "proficiencia" && !(e.em in pericias) && !chaves("itens").has(e.em)) existe("categorias", e.em);
    }
  };
  const verEscolhas = (escolhas: Escolha[]) => {
    for (const e of escolhas) {
      existe("habilidades", e.recurso);
      for (const opcao of e.daHabilidade ? e.opcoes! : []) existe("habilidades", opcao);
      for (const opcao of e.tipo === "pericia" ? e.opcoes! : []) if (!(opcao in pericias)) faltam.add(opcao);
      for (const categoria of e.categorias ?? []) existe("categorias", categoria);
      for (const efeitos of Object.values(e.efeitosPorOpcao ?? {})) verEfeitos(efeitos);
    }
  };
  for (const { classe, niveis } of livro.subclasses) {
    existe("classes", classe);
    for (const nivel of niveis) {
      verEfeitos(nivel.efeitos);
      verEscolhas(nivel.escolhas);
    }
  }
  for (const x of [...livro.racas, ...livro.talentos, ...livro.antecedentes]) {
    verEfeitos(x.efeitos);
    verEscolhas(x.escolhas);
  }
  for (const a of livro.antecedentes) for (const i of a.itens) existe("itens", i.item);
  expect([...faltam]).toEqual([]);
});

/** Responde tudo o que a ficha pergunta, com as preferidas antes. */
function completar(mudancas: Partial<Escolhas>, preferidas: string[]) {
  const p: Escolhas = { ...barbaro, antecedente: "acolito", raca: "humano", respostas: {}, equipamento: {}, ...mudancas };
  const responder = (e: EscolhaPronta) => {
    if (e.tipo === "melhoria") {
      const talento = preferidas.find((x) => x.startsWith("talento:"));
      if (e.soTalento) return [talento ?? "talento:sortudo"];
      const livre = (["constituicao", "forca", "destreza", "sabedoria", "carisma"] as const).find((a) => e.antes![a] <= 18)!;
      return [livre, livre];
    }
    const livres = e.opcoes.filter((o) => !o.jaTem && !e.validas.includes(o.chave)).map((o) => o.chave);
    const daVez = [...new Set([...preferidas.filter((x) => livres.includes(x)), ...livres])].slice(0, e.faltam);
    expect(daVez, e.titulo).toHaveLength(e.faltam);
    return [...e.validas, ...daVez];
  };
  for (let i = 0; i < 200; i++) {
    const falta = montarFicha(p, catalogo).escolhas.find((e) => e.tipo !== "troca" && e.faltam > 0);
    if (!falta) break;
    p.respostas = { ...p.respostas, [falta.chave]: responder(falta) };
  }
  const ficha = montarFicha(p, catalogo);
  expect(ficha.pendencias.filter((x) => x.etapa !== "equipamento")).toEqual([]);
  return ficha;
}

test.each(livro.subclasses.map((s) => [s.nome, s] as const))("%s chega ao nível 20", (_, s) => {
  expect(completar({ classe: s.classe, nivel: 20 }, [s.chave]).subclasse?.chave).toBe(s.chave);
});

test.each(livro.talentos.map((t) => [t.nome, t] as const))("o talento %s dá para pegar no nível 1", (_, t) => {
  const listas = t.escolhas.find((e) => e.nomes)?.opcoes ?? [""];
  for (const lista of listas) {
    completar({ raca: "humano-variante", nivel: 1 }, [`talento:${t.chave}`, lista]);
  }
});

test.each(livro.antecedentes.map((a) => [a.nome, a] as const))("o antecedente %s funciona com raças que repetem perícia", (_, a) => {
  for (const raca of ["elfo-da-floresta", "meio-orc", "elfo-negro", "gnomo-da-floresta"]) {
    completar({ raca, nivel: 5, antecedente: a.chave }, []);
  }
});
