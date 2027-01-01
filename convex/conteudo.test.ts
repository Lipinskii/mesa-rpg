/// <reference types="vite/client" />
import type { Auth } from "convex/server";
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { Conteudo, HabilidadeEscrita } from "./dados/conteudo";
import { classes } from "./dados/classes";
import { catalogoDeTeste, druida, ladina } from "./regras/exemplos";
import { ESTA, catalogoVazio, chavesProprias, juntarCatalogo, problemaDoConteudo, trocarChaves } from "./regras/conteudo";
import { APRENDE, comConjuracao, espacosNoNivel, lerConjuracao } from "./regras/conjuracao";
import { montarFicha } from "./regras/ficha";
import schema from "./schema";

vi.mock("@convex-dev/auth/server", () => ({
  getAuthUserId: async (ctx: { auth: Auth }) =>
    (await ctx.auth.getUserIdentity())?.subject ?? null,
}));

async function mesa() {
  const t = convexTest(schema, import.meta.glob("./**/*.{ts,js}"));
  await t.mutation(internal.catalogo.semear, {});
  const pessoa = async (nome: string, mais = {}) =>
    t.withIdentity({ subject: await t.run((ctx) => ctx.db.insert("users", { nome, ...mais })) });
  const ana = await pessoa("Ana");
  const bia = await pessoa("Bia");
  const campanhaId = await ana.mutation(api.campanhas.criar, { nome: "Costa" });
  const { codigo } = await ana.query(api.campanhas.ver, { campanhaId });
  await bia.mutation(api.campanhas.entrar, { codigo: codigo! });
  const ficha = async (quem: typeof bia, escolhas: object, naCampanha = true) => {
    const personagemId = await quem.mutation(api.personagens.comecar, {});
    await quem.mutation(api.personagens.ligar, { personagemId, campanhaId });
    await quem.mutation(api.personagens.salvar, { personagemId, mudancas: escolhas });
    await quem.mutation(api.personagens.concluir, { personagemId });
    if (!naCampanha) await quem.mutation(api.personagens.desligar, { personagemId });
    return personagemId;
  };
  return { t, pessoa, ana, bia, campanhaId, ficha };
}
type Mesa = Awaited<ReturnType<typeof mesa>>;

const visao = (chave: string): HabilidadeEscrita => ({
  chave, nome: "Olhos de brasa", resumo: "Enxerga no escuro até 18 m.", acao: "passiva",
});
const espada: Conteudo = {
  tipo: "itens",
  dados: { categoria: "armas-marciais-corpo", preco: 0, peso: 1.5, dano: { dados: "1d8", tipo: "corte" }, magico: 1 },
};
const salvar = (quem: Mesa["ana"], campanhaId: Id<"campanhas"> | undefined, nome: string, conteudo: Conteudo, resto = {}) =>
  quem.mutation(api.conteudo.salvar, {
    campanhaId, nome, resumo: "Uma frase.", soDoMestre: false, conteudo, habilidades: [], ...resto,
  });
const linha = async (quem: Mesa["ana"], campanhaId: Id<"campanhas">, tipo: Conteudo["tipo"], chave: string) =>
  (await quem.query(api.catalogo.paraCriacao, { campanhaId }))[tipo].find((l) => l.chave === chave);

test("as contas do que se junta", () => {
  expect(chavesProprias({ a: ["mestre-abc", "ladino", { "catalogo-9z": "mestre-abc" }] })).toEqual(["mestre-abc", "catalogo-9z"]);
  expect(trocarChaves({ "nova-a1": ["nova-a1", "novata"] }, () => "x")).toEqual({ x: ["x", "novata"] });
  const magia = catalogoDeTeste.magias.find((m) => m.chave === "bola-de-fogo")!;
  const nova = { ...catalogoDeTeste.classes[0], _id: "c" as Id<"classes">, chave: "mestre-c", conjuracao: { atributo: "inteligencia" as const, prepara: true, magias: [magia.chave] } };
  const junto = juntarCatalogo({ ...catalogoVazio(), magias: [magia], classes: [nova] }, { classes: [nova] });
  expect(junto.classes).toHaveLength(1);
  expect(junto.magias[0].classes).toContain("mestre-c");
  expect(magia.classes).not.toContain("mestre-c");
});

test("as tabelas de conjuração batem com as das classes prontas", () => {
  const por = (chave: string) => classes.find((c) => c.chave === chave)!;
  for (const [chave, ritmo, aprende, truques] of [
    ["mago", "completo", "grimorio", 3], ["clerigo", "completo", "prepara", 3], ["feiticeiro", "completo", "feiticeiro", 4],
    ["bardo", "completo", "bardo", 2], ["bruxo", "pacto", "bruxo", 2], ["paladino", "meio", "prepara", 0],
    ["patrulheiro", "meio", "patrulheiro", 0], ["druida", "completo", "prepara", 2],
  ] as const) {
    const c = por(chave);
    expect([chave, lerConjuracao(c.niveis, chave, c.conjuracao!)]).toEqual([chave, { ritmo, aprende, truques }]);
    if (chave === "bardo") continue;
    const nomeDaLista = ({ clerigo: "clérigo" } as Record<string, string>)[chave] ?? chave;
    const refeitos = comConjuracao(c.niveis, { ritmo, aprende, truques, lista: chave, nomeDaLista });
    const ordenar = (x: typeof refeitos) => x.map((n) => ({ ...n, escolhas: [...n.escolhas].sort((a, b) => a.chave.localeCompare(b.chave)) }));
    expect(ordenar(refeitos)).toEqual(ordenar(c.niveis));
  }
  expect(espacosNoNivel("meio-cedo", 1)).toEqual([2]);
  expect(espacosNoNivel("terco", 7)).toEqual([4, 2]);
  expect(APRENDE.terco.total(3)).toBe(3);
  // Tirar a magia deixa só o que foi escrito à mão.
  const sem = comConjuracao(por("clerigo").niveis, null);
  expect(sem.some((n) => n.espacos || n.escolhas.some((e) => e.tipo === "truque"))).toBe(false);
});

test("confere antes de salvar", () => {
  const ver = (c: Conteudo, h: HabilidadeEscrita[] = [], resumo = "Frase.") => problemaDoConteudo("Nome", resumo, c, h);
  expect(problemaDoConteudo(" ", "x", espada, [])).toContain("nome");
  expect(ver(espada, [], "")).toBe("");
  expect(ver({ tipo: "itens", dados: { ...espada.dados, dano: { dados: "1d8+", tipo: "corte" } } as never })).toContain("1d8");
  expect(ver({ tipo: "racas", dados: { efeitos: [], escolhas: [] } })).toContain("deslocamento");
  expect(ver({ tipo: "talentos", dados: { efeitos: [], escolhas: [{ chave: "a", titulo: "Qual", tipo: "opcao", quantas: 2, opcoes: ["x"], daHabilidade: true }] } })).toContain("2 opções");
  expect(ver({ tipo: "talentos", dados: { efeitos: [], escolhas: [] } }, [{ ...visao("nova-a"), resumo: "" }])).toContain("escreva o que");
  const { chave, nome, resumo, ...ladino } = classes.find((c) => c.chave === "ladino")!;
  void [chave, nome, resumo];
  expect(ver({ tipo: "classes", dados: ladino })).toBe("");
  expect(ver({ tipo: "classes", dados: { ...ladino, niveis: ladino.niveis.slice(0, 19) } })).toContain("20 níveis");
  expect(ver({ tipo: "classes", dados: { ...ladino, resistencias: ["forca"] } })).toContain("São sempre duas resistências");
  expect(ver({ tipo: "classes", dados: { ...ladino, equipamento: [{ chave: "a", nome: "Arma", opcoes: [{ itens: [] }] }] } })).toContain("opção vazia");
  expect(ver({ tipo: "classes", dados: { ...ladino, conjuracao: { atributo: "carisma", prepara: true, magias: [] } } })).toContain("está vazia");
});

test("só o mestre cadastra, e o escondido só ele vê", async () => {
  const { ana, bia, campanhaId, ficha } = await mesa();
  await expect(salvar(bia, campanhaId, "Espada", espada)).rejects.toThrow("Só o mestre");
  await expect(salvar(ana, undefined, "Espada", espada)).rejects.toThrow("Só quem cuida");
  const chave = await salvar(ana, campanhaId, "Espada da maré", espada, { soDoMestre: true });
  expect(await linha(ana, campanhaId, "itens", chave)).toMatchObject({ nome: "Espada da maré", fonte: "Mestre" });
  expect(await linha(bia, campanhaId, "itens", chave)).toBeUndefined();

  const nim = await ficha(bia, ladina);
  const pegar = (quem: typeof ana) => quem.mutation(api.mochila.adicionar, { personagemId: nim, item: chave, quantidade: 1 });
  await expect(pegar(bia)).rejects.toThrow("não está no catálogo");
  expect(await bia.query(api.catalogo.daFicha, { personagemId: nim })).toEqual({});
  await pegar(ana);
  await pegar(ana);
  const guardados = (await bia.query(api.fichas.ver, { personagemId: nim })).itens.filter((i) => i.item === chave);
  expect(guardados).toMatchObject([{ quantidade: 2, bonus: 1 }]);
  // Agora a ficha usa: a jogadora passa a ver os dados dele.
  expect((await bia.query(api.catalogo.daFicha, { personagemId: nim })).itens).toMatchObject([{ nome: "Espada da maré" }]);
  await bia.mutation(api.mochila.usar, { itemId: guardados[0]._id, quantas: 1 });

  const { _id: id } = (await linha(ana, campanhaId, "itens", chave))!;
  await expect(bia.mutation(api.conteudo.mostrar, { tipo: "itens", id, visivel: true })).rejects.toThrow("Só o mestre");
  await ana.mutation(api.conteudo.mostrar, { tipo: "itens", id, visivel: true });
  expect(await linha(bia, campanhaId, "itens", chave)).toBeDefined();
  await ana.mutation(api.conteudo.arquivar, { tipo: "itens", id, arquivado: true });
  expect(await linha(ana, campanhaId, "itens", chave)).toBeUndefined();
  expect(await ana.query(api.conteudo.tirados, { campanhaId, tipo: "itens" })).toEqual([{ id, nome: "Espada da maré" }]);
  await expect(pegar(ana)).rejects.toThrow("não está no catálogo");
  expect((await ana.query(api.catalogo.doGrupo, { campanhaId })).itens).toHaveLength(1);
  await expect(bia.query(api.catalogo.doGrupo, { campanhaId })).rejects.toThrow("Só o mestre");
  await ana.mutation(api.conteudo.arquivar, { tipo: "itens", id, arquivado: false });
  expect(await linha(bia, campanhaId, "itens", chave)).toBeDefined();
});

test("uma raça com habilidade própria: cria, usa, muda, tira e sai da campanha", async () => {
  const { t, pessoa, ana, bia, campanhaId, ficha } = await mesa();
  const conteudo = (habilidades: string[]): Conteudo => ({
    tipo: "racas",
    dados: {
      efeitos: [
        { tipo: "deslocamento", metros: 9 },
        { tipo: "atributo", atributo: "destreza", bonus: 2 },
        ...habilidades.map((habilidade) => ({ tipo: "habilidade" as const, habilidade })),
        { tipo: "magia", magia: "luz", atributo: "carisma" },
      ],
      escolhas: [{ chave: "nova-idioma", titulo: "Idioma", tipo: "idioma", quantas: 1 }],
    },
  });
  const chave = await salvar(ana, campanhaId, "Filho da brasa", conteudo(["nova-olhos", "nova-fole"]), {
    habilidades: [visao("nova-olhos"), { ...visao("nova-fole"), nome: "Fole", acao: "acao", usos: [{ nivel: 1, quantos: 1 }], voltaNo: "curto" }],
  });
  const raca = async () => (await t.run((ctx) => ctx.db.query("racas").collect())).find((r) => r.chave === chave)!;
  const primeira = await raca();
  expect(primeira.escolhas[0].chave).toBe(`${chave}-idioma`);
  const [olhos, fole] = primeira.efeitos.flatMap((e) => (e.tipo === "habilidade" ? [e.habilidade] : []));
  expect(olhos).toMatch(/^mestre-/);

  const nim = await ficha(bia, {
    ...ladina, raca: chave, respostas: { ...ladina.respostas, [`${chave}-idioma`]: ["Orc"] },
  });
  const habilidades = async () => (await bia.query(api.catalogo.daFicha, { personagemId: nim })).habilidades?.map((h) => h.nome).sort();
  expect(await habilidades()).toEqual(["Fole", "Olhos de brasa"]);
  await bia.mutation(api.poderes.mudarGasto, { personagemId: nim, recurso: `habilidade:${fole}`, quantos: 1 });

  // Muda o texto de uma e tira a outra, sem reenviar as que não mudaram.
  const outra = await ana.mutation(api.campanhas.criar, { nome: "Outra" });
  await expect(salvar(ana, outra, "Ladrona", conteudo([olhos]), {})).rejects.toThrow("de outra campanha");
  await expect(
    ana.mutation(api.conteudo.salvar, { campanhaId: outra, id: primeira._id, nome: "X", resumo: "x", soDoMestre: false, conteudo: conteudo([]), habilidades: [] }),
  ).rejects.toThrow("não é daqui");
  await salvar(ana, campanhaId, "Filho da brasa", conteudo([olhos]), {
    id: primeira._id, habilidades: [{ ...visao(olhos), resumo: "Agora até 36 m." }],
  });
  const todas = await t.run((ctx) => ctx.db.query("habilidades").collect());
  expect(todas.find((h) => h.chave === olhos)).toMatchObject({ resumo: "Agora até 36 m.", arquivado: false, dona: chave });
  expect(todas.find((h) => h.chave === fole)).toMatchObject({ arquivado: true });
  // Outra pessoa não mexe em uma habilidade que não é dela.
  await expect(
    salvar(ana, campanhaId, "Outra raça", conteudo([olhos]), { habilidades: [visao(olhos)] }),
  ).rejects.toThrow("de outro cadastro");

  await ana.mutation(api.conteudo.arquivar, { tipo: "racas", id: primeira._id, arquivado: true });
  const pv = async () => (await bia.query(api.personagens.meus)).find((p) => p.id === nim)!;
  const antes = await pv();
  expect(antes.raca).toBe("Filho da brasa");
  await bia.mutation(api.personagens.desligar, { personagemId: nim });
  expect(await pv()).toMatchObject({ raca: "Filho da brasa", vida: antes.vida });
  expect(await habilidades()).toEqual(["Olhos de brasa"]);
  const copiaId = await bia.mutation(api.personagens.duplicar, { personagemId: nim });
  expect((await bia.query(api.catalogo.daFicha, { personagemId: copiaId })).racas).toHaveLength(1);
  const caio = await pessoa("Caio");
  await expect(caio.query(api.catalogo.daFicha, { personagemId: nim })).rejects.toThrow("não é sua");
});

test("uma classe nova com lista própria vira uma ficha até o nível 20", async () => {
  const { ana, bia, campanhaId, ficha } = await mesa();
  const base = classes.find((c) => c.chave === "druida")!;
  const { chave: _, nome: __, resumo: ___, ...dados } = base;
  void [_, __, ___];
  const lista = ["orientacao", "produzir-chama", "curar-ferimentos", "bencao"];
  const niveis = comConjuracao(
    dados.niveis.map((n) => ({
      ...n,
      // Sem nenhuma subclasse cadastrada, a escolha dela não pode travar a ficha.
      efeitos: n.nivel === 1 ? [...n.efeitos, { tipo: "habilidade" as const, habilidade: "nova-mare" }] : n.efeitos,
    })),
    { ritmo: "completo", aprende: "feiticeiro", truques: 2, lista: ESTA, nomeDaLista: "maré" },
  );
  const chave = await salvar(ana, campanhaId, "Filho da maré", {
    tipo: "classes",
    dados: { ...dados, niveis, conjuracao: { atributo: "carisma", prepara: false, magias: lista } },
  }, { habilidades: [{ ...visao("nova-mare"), nome: "Maré alta" }] });
  const catalogo = juntarCatalogo(await bia.query(api.catalogo.paraCriacao, { campanhaId }));
  const classe = catalogo.classes.find((c) => c.chave === chave)!;
  expect(JSON.stringify(classe)).not.toContain("nova-");
  const escolhas = {
    ...druida, classe: chave, magiasPreparadas: [],
    equipamento: Object.fromEntries(Object.entries(druida.equipamento).map(([c, x]) => [c.replace("druida:", `${chave}:`), x])),
    respostas: {
      ...druida.respostas, subclasse: [], "classe-truques": ["orientacao", "produzir-chama"],
      "magias-1": ["curar-ferimentos", "bencao"],
    },
  };
  const montada = montarFicha(escolhas, catalogo);
  expect(montada.conjuracao).toMatchObject({ daLista: chave, atributo: "carisma", espacos: [4, 2] });
  expect(montada.pendencias.map((p) => p.motivo)).toEqual([]);
  const lia = await ficha(bia, escolhas);
  const vista = await bia.query(api.fichas.ver, { personagemId: lia });
  expect(vista.magias.map((m) => m.magia)).toEqual(expect.arrayContaining(["bencao", "orientacao"]));
  for (let nivel = 4; nivel <= 20; nivel++) {
    const ver = montarFicha({ ...escolhas, nivel }, catalogo);
    expect(ver.conjuracao?.espacos.length).toBe(Math.min(9, Math.ceil(nivel / 2)));
  }

  // E uma subclasse para ela, que aparece na lista da classe.
  const sub = await salvar(ana, campanhaId, "Maré de sangue", {
    tipo: "subclasses", dados: { classe: chave, niveis: [{ nivel: 2, efeitos: [{ tipo: "magia", magia: "escuridao" }], escolhas: [] }] },
  }, { soDoMestre: true });
  const opcoes = async (quem: typeof ana) =>
    montarFicha(escolhas, juntarCatalogo(await quem.query(api.catalogo.paraCriacao, { campanhaId })))
      .escolhas.find((e) => e.tipo === "subclasse")?.opcoes.map((o) => o.chave);
  expect(await opcoes(bia)).toBeUndefined();
  expect(await opcoes(ana)).toEqual([sub]);
});

test("uma magia escondida que uma raça à vista dá aparece com o nome", async () => {
  const { ana, bia, campanhaId } = await mesa();
  const magia = await salvar(ana, campanhaId, "Sopro de brasa", {
    tipo: "magias",
    dados: { circulo: 1, escola: "evocacao", tempo: "1 ação", alcance: "9 m", duracao: "Instantânea", componentes: {}, classes: ["mago"] },
  }, { soDoMestre: true });
  expect(await linha(bia, campanhaId, "magias", magia)).toBeUndefined();
  await salvar(ana, campanhaId, "Brasil", { tipo: "racas", dados: { efeitos: [{ tipo: "deslocamento", metros: 9 }, { tipo: "magia", magia }], escolhas: [] } });
  expect(await linha(bia, campanhaId, "magias", magia)).toMatchObject({ nome: "Sopro de brasa", soDoMestre: true, arquivado: true });
  // Já a que só está na lista de uma classe não chega nem nos dados do jogador.
  const so = await salvar(ana, campanhaId, "Segredo", {
    tipo: "magias",
    dados: { circulo: 1, escola: "evocacao", tempo: "1 ação", alcance: "9 m", duracao: "Instantânea", componentes: {}, classes: ["mago"] },
  }, { soDoMestre: true });
  const { chave: _, nome: __, resumo: ___, ...druidaPronta } = classes.find((c) => c.chave === "druida")!;
  void [_, __, ___];
  await salvar(ana, campanhaId, "Maré", { tipo: "classes", dados: { ...druidaPronta, conjuracao: { atributo: "sabedoria", prepara: true, magias: [so, "luz"] } } });
  await salvar(ana, campanhaId, "Lua nova", { tipo: "subclasses", dados: { classe: "druida", niveis: [{ nivel: 2, efeitos: [{ tipo: "magiaNaLista", magia: so }], escolhas: [] }] } });
  expect(await linha(bia, campanhaId, "magias", so)).toBeUndefined();
  // Raça escondida com sub-raça à vista: vem para dar o nome, mas não entra na lista.
  const efeitos = [{ tipo: "deslocamento" as const, metros: 9 }];
  const mae = await salvar(ana, campanhaId, "Tritão", { tipo: "racas", dados: { efeitos, escolhas: [] } }, { soDoMestre: true });
  await salvar(ana, campanhaId, "Tritônio", { tipo: "racas", dados: { racaMae: mae, efeitos: [], escolhas: [] } });
  expect(await linha(bia, campanhaId, "racas", mae)).toMatchObject({ arquivado: true });
  expect(await linha(ana, campanhaId, "racas", mae)).toMatchObject({ arquivado: false });
});

test("quem cuida dos livros cadastra para todos, e a carga do app não desfaz", async () => {
  const { t, pessoa, ana, bia, campanhaId } = await mesa();
  const caio = await pessoa("Caio", { email: "Caio@exemplo.com" });
  await expect(salvar(caio, undefined, "Alabarda", espada)).rejects.toThrow("Só quem cuida");
  await expect(t.mutation(internal.contas.cuidarDoCatalogo, { quem: "ninguem@exemplo.com" })).rejects.toThrow("Não achei");
  await t.mutation(internal.contas.cuidarDoCatalogo, { quem: " caio@exemplo.com " });
  expect(await caio.query(api.users.eu)).toMatchObject({ cuidaDoCatalogo: true });
  const chave = await salvar(caio, undefined, "Alabarda do norte", espada, { fonte: "Guia do norte", soDoMestre: true });
  expect(chave).toMatch(/^catalogo-/);
  // Nos livros nada fica escondido.
  expect(await linha(bia, campanhaId, "itens", chave)).toMatchObject({ fonte: "Guia do norte", nome: "Alabarda do norte" });
  const nova = (await linha(ana, campanhaId, "itens", chave))!;
  await expect(ana.mutation(api.conteudo.arquivar, { tipo: "itens", id: nova._id, arquivado: true })).rejects.toThrow("Só quem cuida");
  await expect(ana.mutation(api.conteudo.salvar, {
    campanhaId, id: nova._id, nome: "X", resumo: "x", soDoMestre: false, conteudo: espada, habilidades: [],
  })).rejects.toThrow("não é daqui");

  // Corrige um que veio com o app, com o texto de uma habilidade junto.
  const humano = (await caio.query(api.catalogo.paraCriacao, {})).racas.find((r) => r.chave === "humano")!;
  const ataque = (await caio.query(api.catalogo.paraCriacao, {})).habilidades.find((h) => h.chave === "ataque-furtivo")!;
  await salvar(caio, undefined, "Humano comum", { tipo: "racas", dados: { efeitos: humano.efeitos, escolhas: humano.escolhas } }, {
    id: humano._id, habilidades: [{ chave: ataque.chave, nome: ataque.nome, resumo: "Texto corrigido.", acao: ataque.acao }],
  });
  await t.mutation(internal.catalogo.semear, {});
  const depois = await ana.query(api.catalogo.paraCriacao, {});
  expect(depois.racas.find((r) => r.chave === "humano")).toMatchObject({ nome: "Humano comum", editado: true });
  expect(depois.habilidades.find((h) => h.chave === "ataque-furtivo")?.resumo).toBe("Texto corrigido.");
  await expect(caio.mutation(api.conteudo.arquivar, { tipo: "racas", id: humano._id, arquivado: true })).rejects.toThrow("veio com o app");
  await expect(ana.mutation(api.conteudo.restaurar, { tipo: "racas", id: humano._id })).rejects.toThrow("Só quem cuida");
  await caio.mutation(api.conteudo.restaurar, { tipo: "racas", id: humano._id });
  await expect(caio.mutation(api.conteudo.restaurar, { tipo: "itens", id: nova._id })).rejects.toThrow("não veio com o app");
  const volta = (await ana.query(api.catalogo.paraCriacao, {})).racas.find((r) => r.chave === "humano")!;
  expect(volta).toMatchObject({ nome: "Humano", fonte: "SRD 5.1" });
  expect(volta.editado).toBeUndefined();
  await t.mutation(internal.contas.cuidarDoCatalogo, { quem: "caio@exemplo.com", sim: false });
  await expect(salvar(caio, undefined, "Outra", espada)).rejects.toThrow("Só quem cuida");
});

test("tudo o que veio com o app passa na conferência, para servir de modelo", async () => {
  const { t, ana, campanhaId } = await mesa();
  const todos = await ana.query(api.catalogo.paraCriacao, {});
  const problemas: string[][] = [];
  for (const tipo of ["itens", "magias", "talentos", "antecedentes", "racas", "subclasses", "classes"] as const) {
    for (const l of todos[tipo]) {
      const { _id, _creationTime, chave, nome, resumo, fonte, arquivado, editado, campanhaId: c, soDoMestre, ...dados } = l;
      void [_id, _creationTime, fonte, arquivado, editado, c, soDoMestre];
      const problema = problemaDoConteudo(nome, resumo, { tipo, dados } as Conteudo, []);
      if (problema) problemas.push([tipo, chave, problema]);
      if (tipo === "classes") await salvar(ana, campanhaId, nome, { tipo, dados } as Conteudo);
    }
  }
  expect(problemas).toEqual([]);
  expect(await t.run(async (ctx) => (await ctx.db.query("classes").collect()).length)).toBe(todos.classes.length * 2);
});
