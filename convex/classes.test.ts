/// <reference types="vite/client" />
import type { Auth } from "convex/server";
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { classes, subclasses } from "./dados/classes";
import { magias } from "./dados/magias";
import { catalogoDeTeste as catalogo } from "./regras/exemplos";
import { ehFoco } from "./regras/magias";
import { chaveDoGrupo, montarFicha } from "./regras/ficha";
import type { EscolhaPronta, Escolhas } from "./regras/ficha";
import { habilidadesDaFicha } from "./regras/habilidades";
import { numerosDaMesa } from "./regras/mesa";
import { calcularSubida } from "./regras/nivel";
import schema from "./schema";

vi.mock("@convex-dev/auth/server", () => ({
  getAuthUserId: async (ctx: { auth: Auth }) =>
    (await ctx.auth.getUserIdentity())?.subject ?? null,
}));

/** Responde o que falta com as primeiras opções livres, ou com as preferidas. */
function responder(e: EscolhaPronta, preferidas: string[] = []): string[] {
  if (e.tipo === "melhoria") {
    const antes = e.antes!;
    const livre = (Object.keys(antes) as (keyof typeof antes)[]).find((a) => antes[a] <= 18)!;
    return [livre, livre];
  }
  const livres = e.opcoes.filter((o) => !o.jaTem && !e.validas.includes(o.chave)).map((o) => o.chave);
  const naOrdem = [...preferidas.filter((p) => livres.includes(p)), ...livres];
  return [...e.validas, ...[...new Set(naOrdem)].slice(0, e.quantas - e.validas.length)];
}

const daClasse = (classe: string, mudancas: Partial<Escolhas> = {}, preferidas: string[] = []) => {
  const p: Escolhas = {
    nome: "Teste",
    nivel: 1,
    raca: "humano",
    classe,
    antecedente: "acolito",
    metodoAtributos: "fixos",
    atributos: { forca: 13, destreza: 14, constituicao: 12, inteligencia: 10, sabedoria: 15, carisma: 8 },
    metodoPv: "media",
    pvPorNivel: [],
    respostas: {},
    equipamento: {},
    ...mudancas,
  };
  for (let i = 0; i < 200; i++) {
    const falta = montarFicha(p, catalogo).escolhas.find((e) => e.tipo !== "troca" && e.faltam > 0);
    if (!falta) break;
    p.respostas = { ...p.respostas, [falta.chave]: responder(falta, preferidas) };
  }
  for (const grupo of montarFicha(p, catalogo).grupos) {
    const opcao = grupo.semProficiencia.indexOf(false);
    const { escolher } = grupo.opcoes[opcao];
    p.equipamento[chaveDoGrupo(classe, grupo.chave)] ??= {
      opcao,
      escolhidos: escolher
        ? Array(escolher.quantidade).fill(catalogo.itens.find((i) => i.categoria === (escolher.categoria === "armas-simples" ? "armas-simples-corpo" : escolher.categoria === "armas-marciais" ? "armas-marciais-corpo" : escolher.categoria))!.chave)
        : [],
    };
  }
  return p;
};

const atributos = (carisma: number, resto = 10) => ({
  forca: resto, destreza: 14, constituicao: resto, inteligencia: resto, sabedoria: resto, carisma,
});

async function mesa(escolhas: Escolhas) {
  const t = convexTest(schema, import.meta.glob("./**/*.{ts,js}"));
  await t.mutation(internal.catalogo.semear, {});
  const id = await t.run((ctx) => ctx.db.insert("users", { nome: "Bia" }));
  const bia = t.withIdentity({ subject: id });
  const personagemId = await bia.mutation(api.personagens.comecar, {});
  await bia.mutation(api.personagens.salvar, { personagemId, mudancas: escolhas });
  await bia.mutation(api.personagens.concluir, { personagemId });
  const ver = () => bia.query(api.fichas.ver, { personagemId });
  const nivel = async () => (await ver()).personagem.nivel;
  const subir = async (respostas: Record<string, string[]> = {}) =>
    bia.mutation(api.niveis.subir, { personagemId, de: await nivel(), respostas, metodoPv: "media" });
  const voltar = async () => bia.mutation(api.niveis.voltar, { personagemId, de: await nivel() });
  const nomes = async () => (await ver()).magias.map((m) => `${m.magia}/${m.fonte}/${m.preparada}`).sort();
  return { t, bia, personagemId, ver, subir, voltar, nomes };
}

test.each(classes.map((c) => c.chave))("%s: cria no nível 1, sobe até o 20 e volta", async (classe) => {
  const { ver, subir, voltar, nomes } = await mesa(daClasse(classe));
  const noNivel: string[][] = [await nomes()];
  for (let nivel = 2; nivel <= 20; nivel++) {
    const { personagem } = await ver();
    const respostas: Record<string, string[]> = {};
    for (let i = 0; i < 20; i++) {
      const previa = calcularSubida(personagem, catalogo, { respostas, metodoPv: "media" });
      const falta = previa.novas.find((e) => e.tipo !== "troca" && e.faltam > 0);
      if (!falta) break;
      respostas[falta.chave] = responder(falta);
    }
    // Troca a primeira coisa que der, para conferir que voltar desfaz.
    const previa = calcularSubida(personagem, catalogo, { respostas, metodoPv: "media" });
    const troca = previa.novas.find((e) => e.tipo === "troca" && e.grupo === "magias");
    if (troca && nivel % 3 === 0) {
      respostas[troca.chave] = [troca.saem![0].chave, troca.opcoes.find((o) => !o.jaTem)!.chave];
    }
    await subir(respostas);
    noNivel.push(await nomes());
  }
  const { personagem, magias: guardadas } = await ver();
  const ficha = montarFicha(personagem, catalogo);
  expect(ficha.escolhas.filter((e) => e.faltam !== 0 || e.problema)).toEqual([]);
  // O que está na aba Magias é o que a ficha diz que existe, sem repetir.
  expect(guardadas.map((m) => `${m.magia}/${m.fonte}`).sort()).toEqual(
    ficha.magias.map((m) => `${m.magia}/${m.fonte}`).sort(),
  );
  for (let nivel = 19; nivel >= 1; nivel--) {
    await voltar();
    expect(await nomes(), `nível ${nivel}`).toEqual(noNivel[nivel - 1]);
  }
}, 60_000);

test.each(classes.map((c) => c.chave))("%s: dá para criar direto no nível 20", async (classe) => {
  const p = daClasse(classe, { nivel: 20 });
  expect(montarFicha(p, catalogo).pendencias).toEqual([]);
  const { ver } = await mesa(p);
  expect((await ver()).personagem.estado).toBe("pronto");
});

test("as tabelas de magias e truques das classes batem com as regras", () => {
  const conta = (classe: string, nivel: number, tipo: string) =>
    classes
      .find((c) => c.chave === classe)!
      .niveis.filter((n) => n.nivel <= nivel)
      .flatMap((n) => n.escolhas)
      .filter((e) => e.tipo === tipo && !e.recurso && !e.seOpcao)
      .reduce((n, e) => n + e.quantas, 0);
  const tabela = (classe: string, tipo: string, niveis: number[]) => niveis.map((n) => conta(classe, n, tipo));
  const todos = Array.from({ length: 20 }, (_, i) => i + 1);
  expect(tabela("bardo", "magia", todos)).toEqual([4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22]);
  expect(tabela("bruxo", "magia", todos)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15]);
  expect(tabela("feiticeiro", "magia", todos)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15]);
  expect(tabela("patrulheiro", "magia", todos)).toEqual([0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11]);
  expect(tabela("mago", "magia", [1, 2, 20])).toEqual([6, 8, 44]);
  for (const [classe, quantos] of Object.entries({ bardo: 2, bruxo: 2, clerigo: 3, feiticeiro: 4, mago: 3 })) {
    expect(tabela(classe, "truque", [1, 3, 4, 9, 10, 20]), classe).toEqual(
      [0, 0, 1, 1, 2, 2].map((n) => n + quantos),
    );
  }
  const espacos = (classe: string) => classes.find((c) => c.chave === classe)!.niveis.map((n) => (n.espacos ?? []).join(""));
  const meios = ["", "2", "3", "3", "42", "42", "43", "43", "432", "432", "433", "433", "4331", "4331", "4332", "4332", "43331", "43331", "43332", "43332"];
  expect(espacos("paladino")).toEqual(meios);
  expect(espacos("patrulheiro")).toEqual(meios);
  expect(espacos("bruxo")).toEqual(["1", "2", "02", "02", "002", "002", "0002", "0002", "00002", "00002", ...Array(6).fill("00003"), ...Array(4).fill("00004")]);
  expect(espacos("mago")).toEqual(espacos("druida"));
});

test("as magias de cada subclasse existem e são do círculo certo", () => {
  for (const chave of ["dominio-da-vida", "juramento-de-devocao"]) {
    const { niveis } = subclasses.find((s) => s.chave === chave)!;
    const circulos = niveis.flatMap((n) =>
      n.efeitos.flatMap((e) => (e.tipo === "magia" ? [magias.find((m) => m.chave === e.magia)!.circulo] : [])),
    );
    expect(circulos, chave).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  }
  const extras = subclasses.find((s) => s.chave === "corruptor")!.niveis[0].efeitos;
  const circulos = extras.flatMap((e) => (e.tipo === "magiaNaLista" ? [magias.find((m) => m.chave === e.magia)!.circulo] : []));
  expect(circulos).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
});

test("bruxo: espaços de um círculo só, que voltam no descanso curto, e a lista do Corruptor", async () => {
  const p = daClasse("bruxo", { nivel: 5, atributos: { ...atributos(15), destreza: 14, constituicao: 13, inteligencia: 12, sabedoria: 8 } }, [
    "bola-de-fogo", "rajada-mistica", "rajada-agonizante", "pacto-do-tomo", "orientacao",
  ]);
  const ficha = montarFicha(p, catalogo);
  expect(ficha.conjuracao).toMatchObject({ espacos: [0, 0, 2], pacto: true, prepara: false, cd: 8 + 3 + 3 });
  expect(ficha.magias.map((m) => m.magia)).toEqual(expect.arrayContaining(["bola-de-fogo", "orientacao"]));
  // O truque de clérigo do Livro das Sombras usa Carisma, e não abre uma CD de Sabedoria.
  expect(ficha.cds.map((c) => c.atributo)).toEqual(["carisma"]);
  const { bia, personagemId, ver } = await mesa(p);
  const bola = (await ver()).magias.find((m) => m.magia === "bola-de-fogo")!;
  await bia.mutation(api.poderes.conjurar, { magiaId: bola._id, circulo: 3 });
  expect((await ver()).personagem.gastos).toMatchObject({ "espaco:3": 1 });
  await bia.mutation(api.descansos.descansar, { personagemId, tipo: "curto", dados: 0, soma: 0, alimentado: false });
  expect((await ver()).personagem.gastos?.["espaco:3"] ?? 0).toBe(0);
});

test("invocações: o nível e o pacto liberam opções, e não se repetem", () => {
  const p = daClasse("bruxo", { nivel: 4 }, ["pacto-da-lamina"]);
  const opcoes = (ficha: ReturnType<typeof montarFicha>, chave: string) =>
    ficha.escolhas.find((e) => e.chave === chave)!.opcoes;
  const no4 = opcoes(montarFicha(p, catalogo), "invocacoes-2").map((o) => o.chave);
  expect(no4).not.toContain("lamina-sedenta");
  expect(no4).not.toContain("livro-de-segredos-antigos");
  const no5 = opcoes(montarFicha({ ...p, nivel: 5 }, catalogo), "invocacoes-5");
  expect(no5.map((o) => o.chave)).toContain("lamina-sedenta");
  const marcadas = p.respostas["invocacoes-2"];
  expect(no5.filter((o) => o.jaTem).map((o) => o.chave).sort()).toEqual([...marcadas].sort());
});

test("mago: só prepara o que está no grimório, e copia magias achadas", async () => {
  const p = daClasse("mago", { atributos: { ...atributos(8), inteligencia: 15, constituicao: 13, sabedoria: 12, forca: 10 } }, ["sono", "escudo-arcano"]);
  p.magiasPreparadas = ["sono", "bencao", "alarme"];
  const noGrimorio = p.respostas["magias-1"];
  const { bia, personagemId, ver } = await mesa(p);
  const estado = async (chave: string) => (await ver()).magias.find((m) => m.magia === chave)?.preparada;
  expect(await estado("sono")).toBe("sim");
  expect(await estado("escudo-arcano")).toBe("nao");
  const fora = catalogo.magias.find((m) => m.circulo === 1 && m.classes.includes("mago") && !noGrimorio.includes(m.chave))!;
  await bia.mutation(api.descansos.descansar, { personagemId, tipo: "longo", dados: 0, soma: 0, alimentado: true });
  await expect(
    bia.mutation(api.poderes.preparar, { personagemId, magias: [fora.chave] }),
  ).rejects.toThrow("não está no seu grimório");
  await bia.mutation(api.poderes.adicionarMagia, { personagemId, magia: fora.chave, fonte: "Outra" });
  expect((await ver()).magias.find((m) => m.magia === fora.chave)).toMatchObject({ fonte: "Mago", preparada: "nao" });
  await bia.mutation(api.poderes.preparar, { personagemId, magias: [fora.chave, "escudo-arcano"] });
  expect(await estado(fora.chave)).toBe("sim");
  expect(await estado("sono")).toBe("nao"); // continua no grimório
});

test("quem conhece magias não passa do total sem a marca", async () => {
  const { bia, personagemId, ver } = await mesa(daClasse("feiticeiro", {}, ["sono", "escudo-arcano"]));
  await bia.mutation(api.poderes.adicionarMagia, { personagemId, magia: "bola-de-fogo", fonte: "Outra" });
  await bia.mutation(api.poderes.adicionarMagia, { personagemId, magia: "queda-suave", fonte: "Outra" });
  const motivo = async (c: string) => (await ver()).magias.find((m) => m.magia === c)!.foraDasRegras;
  expect(await motivo("bola-de-fogo")).toContain("3º círculo");
  expect(await motivo("queda-suave")).toBe("Você já conhece as 2 magias da sua classe neste nível.");
});

test("trocar uma magia ao subir tira a antiga e põe a nova", async () => {
  const { ver, subir, voltar } = await mesa(daClasse("bardo", {}, ["sono", "heroismo"]));
  const tem = async (c: string) => (await ver()).magias.some((m) => m.magia === c);
  await expect(subir({ "magias-2": ["queda-suave"], "troca-magias-2": ["sono"] })).rejects.toThrow("no lugar de Sono");
  await expect(
    subir({ "magias-2": ["queda-suave"], "troca-magias-2": ["sono", "bencao"] }),
  ).rejects.toThrow("não está na lista");
  await subir({ "magias-2": ["queda-suave"], "troca-magias-2": ["sono", "identificacao"] });
  expect([await tem("sono"), await tem("identificacao"), await tem("queda-suave")]).toEqual([false, true, true]);
  await voltar();
  expect([await tem("sono"), await tem("identificacao"), await tem("queda-suave")]).toEqual([true, false, false]);
});

test("tiefling: as magias da raça contam usos próprios, sem gastar espaço", async () => {
  const p = daClasse("guerreiro", { raca: "tiefling", nivel: 2 });
  const { bia, personagemId, ver, subir } = await mesa(p);
  expect((await ver()).magias.map((m) => m.magia)).toEqual(["taumaturgia"]);
  await subir({ subclasse: ["campeao"] });
  expect((await ver()).magias.map((m) => m.magia)).toContain("repreensao-infernal");
  const recurso = "habilidade:legado-repreensao";
  await bia.mutation(api.poderes.mudarGasto, { personagemId, recurso, quantos: 1 });
  await expect(bia.mutation(api.poderes.mudarGasto, { personagemId, recurso, quantos: 1 })).rejects.toThrow("acabou");
  expect(montarFicha((await ver()).personagem, catalogo).cds.map((c) => c.atributo)).toEqual(["carisma"]);
});

test("um bruxo tiefling pode ter Repreensão infernal da raça e da classe", async () => {
  const p = daClasse("bruxo", { raca: "tiefling", nivel: 3 }, ["repreensao-infernal"]);
  const { ver } = await mesa(p);
  const fontes = (await ver()).magias.filter((m) => m.magia === "repreensao-infernal").map((m) => m.fonte);
  expect(fontes.sort()).toEqual(["Bruxo", "Tiefling"]);
});

test("paladino: prepara com metade do nível, soma o Carisma e gasta a cura aos poucos", async () => {
  const p = daClasse("paladino", { nivel: 6, atributos: { ...atributos(15), forca: 14, destreza: 8, constituicao: 13, inteligencia: 10, sabedoria: 12 } });
  const ficha = montarFicha(p, catalogo);
  const carisma = ficha.mod("carisma");
  expect(carisma).toBe(3);
  expect(ficha.conjuracao!.limite).toBe(3 + carisma);
  expect(montarFicha({ ...p, nivel: 1 }, catalogo).conjuracao).toBeNull();
  const numeros = numerosDaMesa(p, ficha, [], catalogo);
  const forca = numeros.atributos.find((a) => a.chave === "forca")!;
  expect(forca.resistencia).toBe(forca.mod + carisma);
  const { bia, personagemId, ver } = await mesa(p);
  const recurso = "habilidade:cura-pelas-maos";
  await bia.mutation(api.poderes.mudarGasto, { personagemId, recurso, quantos: 12 });
  expect((await ver()).personagem.gastos).toMatchObject({ [recurso]: 12 });
  await expect(bia.mutation(api.poderes.mudarGasto, { personagemId, recurso, quantos: 19 })).rejects.toThrow("só restam 18");
  await expect(bia.mutation(api.poderes.mudarGasto, { personagemId, recurso, quantos: 0 })).rejects.toThrow("inteiro");
});

test("monge: CA, deslocamento e golpes sem armadura e sem escudo", () => {
  const p = daClasse("monge", { nivel: 6 }); // Destreza 14+1, Sabedoria 15+1
  const ficha = montarFicha(p, catalogo);
  const item = (chave: string) => ({ item: chave, quantidade: 1, emUso: true });
  const livre = numerosDaMesa(p, ficha, [item("espada-curta")], catalogo);
  expect(livre.ca.valor).toBe(10 + ficha.mod("destreza") + ficha.mod("sabedoria"));
  expect(livre.deslocamento.valor).toBe(9 + 4.5);
  expect(livre.ataques.map((a) => a.nome)).toEqual(["Espada curta", "Golpe desarmado"]);
  expect(livre.ataques[1].dano).toMatch(/^1d6 \+/);
  const comEscudo = numerosDaMesa(p, ficha, [item("escudo")], catalogo);
  expect(comEscudo.ca.valor).toBe(10 + ficha.mod("destreza") + 2);
  expect(comEscudo.deslocamento.valor).toBe(9);
  expect(comEscudo.ataques[0].dano).not.toContain("d");
});

test("estilos de luta entram nas contas certas", () => {
  const numeros = (estilo: string, itens: string[]) => {
    const p = daClasse("guerreiro", {}, [estilo]);
    return numerosDaMesa(
      p,
      montarFicha(p, catalogo),
      itens.map((item) => ({ item, quantidade: 1, emUso: true })),
      catalogo,
    );
  };
  // Força 14 (+2), Destreza 15 (+2), proficiência +2.
  expect(numeros("estilo-arquearia", ["arco-longo"]).ataques[0].acerto).toBe("+6");
  expect(numeros("estilo-defesa", ["cota-de-malha"]).ca.valor).toBe(17);
  expect(numeros("estilo-defesa", []).ca.valor).toBe(12);
  const longa = numeros("estilo-duelismo", ["espada-longa", "escudo"]).ataques[0];
  expect([longa.dano, longa.duasMaos!.dano]).toEqual(["1d8 + 4", "1d10 + 2"]);
  expect(numeros("estilo-duelismo", ["espada-curta", "adaga"]).ataques[0].dano).toBe("1d6 + 2");
  expect(numeros("estilo-duas-armas", ["espada-curta", "adaga"]).ataques[1].dano).toBe("1d4 + 2");
  expect(numeros("estilo-duelismo", ["espada-curta", "adaga"]).ataques[1].dano).toBe("1d4");
});

test("bardo: metade da proficiência no que não treinou, e usos pelo Carisma", () => {
  const p = daClasse("bardo", { nivel: 5, atributos: { ...atributos(15), destreza: 14, constituicao: 13, inteligencia: 12, sabedoria: 10, forca: 8 } });
  const ficha = montarFicha(p, catalogo);
  const { pericias, iniciativa } = numerosDaMesa(p, ficha, [], catalogo);
  const semTreino = pericias.find((x) => !x.treinada && x.atributo === "Força");
  if (semTreino) expect(semTreino.bonus).toBe(ficha.mod("forca") + 1);
  expect(iniciativa.valor).toBe(ficha.mod("destreza") + 1);
  const inspiracao = habilidadesDaFicha(ficha, catalogo).find((h) => h.chave === "inspiracao-de-bardo")!;
  expect(inspiracao).toMatchObject({ agora: "1d8", usos: { total: ficha.mod("carisma"), voltaNo: "curto" } });
  const no4 = habilidadesDaFicha(montarFicha({ ...p, nivel: 4 }, catalogo), catalogo);
  expect(no4.find((h) => h.chave === "inspiracao-de-bardo")!.usos!.voltaNo).toBe("longo");
});

test("meio-elfo soma 1 em dois atributos à escolha, e não no Carisma", () => {
  const p = daClasse("bardo", { raca: "meio-elfo" }, ["destreza", "constituicao"]);
  const ficha = montarFicha(p, catalogo);
  expect(["destreza", "constituicao", "carisma", "forca"].map(ficha.bonusDaRaca)).toEqual([1, 1, 2, 0]);
  const opcoes = ficha.escolhas.find((e) => e.chave === "raca-atributos")!.opcoes;
  expect(opcoes.map((o) => o.nome)).not.toContain("Carisma");
});

test("cada classe usa o seu foco, e a bolsa serve para todas", () => {
  const foco = (classe: string, item: string) => {
    const ficha = montarFicha(daClasse(classe, { nivel: 2 }), catalogo);
    return ehFoco(catalogo.itens.find((i) => i.chave === item), catalogo, ficha);
  };
  expect(foco("clerigo", "simbolo-sagrado")).toBe(true);
  expect(foco("mago", "simbolo-sagrado")).toBe(false);
  expect(foco("mago", "orbe")).toBe(true);
  expect(foco("bardo", "alaude")).toBe(true);
  expect(foco("patrulheiro", "ramo-de-visco")).toBe(false);
  for (const c of ["bardo", "bruxo", "clerigo", "druida", "mago", "patrulheiro"]) {
    expect(foco(c, "bolsa-de-componentes"), c).toBe(true);
  }
});

test("o clérigo só começa com martelo ou cota de malha se souber usar", () => {
  const p = daClasse("clerigo");
  p.equipamento["clerigo:arma"] = { opcao: 1, escolhidos: [] };
  p.equipamento["clerigo:armadura"] = { opcao: 2, escolhidos: [] };
  const grupos = (e: Escolhas) => montarFicha(e, catalogo).grupos;
  // O Domínio da Vida dá armadura pesada; as armas marciais, não.
  expect(grupos(p).filter((g) => ["arma", "armadura"].includes(g.chave)).map((g) => g.pronto)).toEqual([false, true]);
  expect(grupos({ ...p, raca: "anao-da-colina" })[0].pronto).toBe(true);
});

test("o que foi marcado em outra etapa não é oferecido de novo", () => {
  const p = daClasse("patrulheiro");
  const { escolhas } = montarFicha({ ...p, respostas: { ...p.respostas, "antecedente-idiomas": [] } }, catalogo);
  const [doInimigo] = escolhas.find((e) => e.chave === "idioma-do-inimigo-1")!.validas;
  const doAntecedente = escolhas.find((e) => e.chave === "antecedente-idiomas")!;
  expect(doAntecedente.opcoes.find((o) => o.chave === doInimigo)!.jaTem).toBe("Patrulheiro");
});

test("bruxo: trocar o Livro de segredos antigos e voltar devolve os rituais", async () => {
  const p = daClasse("bruxo", { nivel: 5 }, ["pacto-do-tomo", "livro-de-segredos-antigos"]);
  const rituais = p.respostas["rituais-do-tomo"];
  expect(rituais).toHaveLength(2);
  const { ver, subir, voltar, bia } = await mesa(p);
  const tem = async () => (await ver()).magias.filter((m) => rituais.includes(m.magia));
  const [ritual] = await tem();
  await expect(bia.mutation(api.poderes.conjurar, { magiaId: ritual._id, circulo: 3 })).rejects.toThrow("só pode ser conjurada como ritual");
  const { personagem } = await ver();
  const previa = calcularSubida(personagem, catalogo, { respostas: {} });
  await subir({
    "troca-invocacoes-6": ["livro-de-segredos-antigos", "olhos-do-guardiao-das-runas"],
    "magias-6": responder(previa.novas.find((e) => e.chave === "magias-6")!),
  });
  expect(await tem()).toHaveLength(0);
  await voltar();
  expect(await tem()).toHaveLength(2);
});

test("um truque dos segredos mágicos conta como magia conhecida, e não como truque", async () => {
  const p = daClasse("bardo", { nivel: 10 });
  p.respostas["segredos-magicos-10"] = ["raio-de-gelo", "bola-de-fogo"];
  const { bia, personagemId, ver } = await mesa(p);
  const minhas = (await ver()).magias.map((m) => m.magia);
  const nova = catalogo.magias.find((m) => m.circulo === 1 && m.classes.includes("bardo") && !minhas.includes(m.chave))!;
  await bia.mutation(api.poderes.adicionarMagia, { personagemId, magia: nova.chave, fonte: "Outra" });
  expect((await ver()).magias.find((m) => m.magia === nova.chave)!.foraDasRegras).toContain("14 magias");
});

test("a perícia que uma invocação dá não é oferecida de novo", () => {
  const p = daClasse("bruxo", { nivel: 2 }, ["influencia-enganadora", "historia", "natureza"]);
  const opcoes = montarFicha(p, catalogo).escolhas.find((e) => e.chave === "classe-pericias")!.opcoes;
  expect(opcoes.find((o) => o.chave === "enganacao")!.jaTem).toBe("Bruxo");
});

test("a revisão mostra o deslocamento do monge já somado", () => {
  expect(montarFicha(daClasse("monge", { nivel: 6 }), catalogo).deslocamentoInicial).toBe(13.5);
});
