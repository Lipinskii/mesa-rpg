/// <reference types="vite/client" />
/**
 * O que os livros pagos têm e as regras gratuitas não: conjuração pela subclasse,
 * talentos com escolhas, grimório que cresce sozinho. O conteúdo daqui é inventado.
 */
import type { Auth } from "convex/server";
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { comHabilidades, mais } from "./dados/moldes";
import type { Efeito, Escolha } from "./dados/tipos";
import { barbaro, catalogoDeTeste } from "./regras/exemplos";
import { montarFicha } from "./regras/ficha";
import type { Catalogo, Escolhas } from "./regras/ficha";
import { habilidadesDaFicha } from "./regras/habilidades";
import { ataquesDeMagia, motivoDaMagia, pedePreparo, precisaDeFoco } from "./regras/magias";
import { numerosDaMesa } from "./regras/mesa";
import { calcularSubida, calcularVolta } from "./regras/nivel";
import { distribuirMagias } from "./regras/trocas";
import schema from "./schema";

vi.mock("@convex-dev/auth/server", () => ({
  getAuthUserId: async (ctx: { auth: Auth }) =>
    (await ctx.auth.getUserIdentity())?.subject ?? null,
}));

const habilidade = (chave: string, resto = {}) => ({
  chave, nome: `Habilidade ${chave}`, resumo: "", acao: "passiva", ...resto,
});
const talento = (chave: string, efeitos: Efeito[], escolhas: Escolha[] = [], resto = {}) => ({
  chave, nome: `Talento ${chave}`, resumo: "", efeitos, escolhas, ...resto,
});
const runas = (chave: string, quantas: number, livre = false): Escolha => ({
  chave, titulo: "Magias de runa", tipo: "magia", quantas, classe: "mago", grupo: "magias",
  ...(livre ? {} : { escolas: ["abjuracao", "evocacao"] }),
});

const novos = {
  habilidades: [
    habilidade("reserva", { usos: [{ nivel: 3, quantos: 4 }], voltaNo: "curto", cd: ["forca", "carisma"] }),
    habilidade("furia-maior", { substitui: "furia", usos: [{ nivel: 3, quantos: 9 }] }),
    habilidade("magia-emprestada", { usos: [{ nivel: 1, quantos: 1 }], voltaNo: "longo" }),
  ],
  subclasses: [
    {
      chave: "escudeiro-runico", nome: "Escudeiro rúnico", resumo: "", classe: "barbaro",
      conjuracao: { atributo: "inteligencia", prepara: false, lista: "mago" },
      niveis: [
        {
          ...mais(comHabilidades(3, "reserva"), [
            { chave: "runa-truques", titulo: "Truques", tipo: "truque", quantas: 2, classe: "mago" },
            runas("runas-3", 2),
            runas("runas-3-livre", 1, true),
          ]),
          espacos: [2],
        },
        {
          ...mais(comHabilidades(4), [
            runas("runas-4", 1),
            { chave: "runas-troca-4", titulo: "Trocar", tipo: "troca", quantas: 2, grupo: "magias" },
          ]),
          espacos: [3],
        },
      ],
    },
    {
      chave: "caminho-maior", nome: "Caminho maior", resumo: "", classe: "barbaro",
      niveis: [
        mais(comHabilidades(3, "furia-maior"), [], [
          { tipo: "magia", magia: "falar-com-animais", soRitual: true, atributo: "sabedoria" },
          { tipo: "magia", magia: "escuridao", recurso: "furia-maior", custo: 2, semMaterial: true, maisForte: { porCirculo: 1, ate: [{ nivel: 3, total: 4 }] } },
        ]),
      ],
    },
    {
      chave: "escola-do-tumulo", nome: "Escola do túmulo", resumo: "", classe: "mago",
      niveis: [
        mais(comHabilidades(2), [], [
          { tipo: "magia", magia: "animar-mortos", noGrimorio: true },
          { tipo: "magia", magia: "luz" },
        ]),
      ],
    },
    {
      chave: "dominio-das-letras", nome: "Domínio das letras", resumo: "", classe: "clerigo",
      niveis: [
        mais(
          comHabilidades(1),
          [{ chave: "letras", titulo: "Letras", tipo: "pericia", quantas: 2, dobro: true, opcoes: ["arcanismo", "historia", "natureza"] }],
          [{ tipo: "danoDeTruque", lista: "clerigo", atributo: "sabedoria", habilidade: "x" }],
        ),
      ],
    },
  ],
  talentos: [
    talento("veloz", [
      { tipo: "iniciativa", bonus: 5, habilidade: "x" },
      { tipo: "deslocamentoExtra", metros: 3, comPesada: true, habilidade: "x" },
      { tipo: "desarmado", dado: "1d4", habilidade: "x" },
      { tipo: "percepcaoPassiva", bonus: 5, habilidade: "x" },
      { tipo: "maisUsos", habilidade: "reserva", quantos: 1 },
      { tipo: "estilo", estilo: "ambidestro", habilidade: "x" },
      { tipo: "estilo", estilo: "armadura-media", habilidade: "x" },
    ]),
    talento("firme", [], [
      {
        chave: "firme-qual", titulo: "Qual atributo?", tipo: "opcao", quantas: 1, opcoes: ["forca", "carisma"],
        efeitosPorOpcao: {
          carisma: [
            { tipo: "atributo", atributo: "carisma", bonus: 1 },
            { tipo: "resistencia", atributo: "carisma", habilidade: "x" },
          ],
        },
      },
    ], { requisito: { atributo: "inteligencia", ou: "sabedoria", minimo: 13 } }),
    talento("aprendiz", [{ tipo: "habilidade", habilidade: "magia-emprestada" }], [
      {
        chave: "aprendiz-lista", titulo: "De qual classe?", tipo: "opcao", quantas: 1, grupo: "aprendiz",
        opcoes: ["aprendiz-mago", "aprendiz-clerigo"],
        nomes: { "aprendiz-mago": { nome: "Mago", resumo: "" }, "aprendiz-clerigo": { nome: "Clérigo", resumo: "" } },
      },
      { chave: "aprendiz-truque", titulo: "Truque", tipo: "truque", quantas: 1, classe: "bruxo", comAtaque: true, seOpcao: "aprendiz-clerigo" },
      { chave: "aprendiz-magia", titulo: "Magia", tipo: "magia", quantas: 1, classe: "clerigo", circulo: 1, recurso: "magia-emprestada", seOpcao: "aprendiz-clerigo" },
    ], { repete: true, requisito: { conjurador: true } }),
    talento("treinado", [], [
      { chave: "treinado-armas", titulo: "Armas", tipo: "ferramenta", quantas: 1, categorias: ["armas"] },
      { chave: "treinado-tudo", titulo: "Perícias ou ferramentas", tipo: "pericia-ou-ferramenta", quantas: 2 },
    ], { requisito: { proficiencia: "armaduras-pesadas" } }),
  ],
  racas: [
    {
      chave: "errante", nome: "Errante", resumo: "",
      efeitos: [{ tipo: "deslocamento", metros: 9 }, { tipo: "proficiencia", em: "atletismo" }],
      escolhas: [{ chave: "errante-talento", titulo: "Talento", tipo: "melhoria", quantas: 1, soTalento: true }],
    },
  ],
  antecedentes: [
    {
      chave: "luthier", nome: "Luthier", resumo: "", ouro: 5, escolhas: [], itens: [],
      efeitos: [{ tipo: "proficiencia", em: "atletismo" }, { tipo: "proficiencia", em: "historia" }],
      equipamento: [
        { chave: "obra", nome: "Sua obra", opcoes: [{ itens: [], escolher: { categoria: "instrumentos", quantidade: 1 } }] },
      ],
    },
  ],
};

const catalogo = {
  ...catalogoDeTeste,
  ...Object.fromEntries(
    Object.entries(novos).map(([tabela, linhas]) => [
      tabela, [...catalogoDeTeste[tabela as keyof typeof novos], ...linhas],
    ]),
  ),
} as unknown as Catalogo;

const com = (mudancas: Partial<Escolhas>, respostas: Record<string, string[]> = {}): Escolhas => ({
  ...barbaro, ...mudancas, respostas: { ...barbaro.respostas, ...respostas },
});
const runico = {
  subclasse: ["escudeiro-runico"],
  "runa-truques": ["luz", "mao-magica"],
  "runas-3": ["escudo-arcano", "misseis-magicos"],
  "runas-3-livre": ["enfeiticar-pessoa"],
};
const errante = (nome: string, respostas: Record<string, string[]> = {}, mudancas: Partial<Escolhas> = {}) =>
  montarFicha(com({ raca: "errante", nivel: 1, ...mudancas }, { "errante-talento": [`talento:${nome}`], ...respostas }), catalogo);
const escolha = (ficha: ReturnType<typeof montarFicha>, chave: string) =>
  ficha.escolhas.find((e) => e.chave === chave);

async function mesa(escolhas: Escolhas) {
  const t = convexTest(schema, import.meta.glob("./**/*.{ts,js}"));
  await t.mutation(internal.catalogo.semear, {});
  await t.run(async (ctx) => {
    for (const [tabela, linhas] of Object.entries(novos)) {
      for (const linha of linhas) {
        await ctx.db.insert(tabela as "talentos", { ...linha, fonte: "Teste", arquivado: false } as never);
      }
    }
  });
  const id = await t.run((ctx) => ctx.db.insert("users", { nome: "Bia" }));
  const bia = t.withIdentity({ subject: id });
  const personagemId = await bia.mutation(api.personagens.comecar, {});
  await bia.mutation(api.personagens.salvar, { personagemId, mudancas: escolhas });
  await bia.mutation(api.personagens.concluir, { personagemId });
  const ver = () => bia.query(api.fichas.ver, { personagemId });
  return { bia, personagemId, ver };
}

test("a subclasse dá conjuração a uma classe que não conjura", () => {
  const { conjuracao, pendencias, cds } = montarFicha(com({}, runico), catalogo);
  expect(pendencias).toEqual([]);
  expect(conjuracao).toMatchObject({
    fonte: "Escudeiro rúnico", daLista: "mago", espacos: [2], totalConhecidas: 3,
  });
  expect(cds.map((c) => c.atributo)).toEqual(["inteligencia"]);
  expect(montarFicha(com({ nivel: 2 }, runico), catalogo).conjuracao).toBeNull();
});

test("as escolas limitam as magias, menos nas vagas livres", () => {
  const ficha = montarFicha(com({}, { ...runico, "runas-3": ["escudo-arcano", "sono"] }), catalogo);
  expect(escolha(ficha, "runas-3")).toMatchObject({ validas: ["escudo-arcano"], faltam: 1 });
  const dados = (m: string) => catalogo.magias.find((x) => x.chave === m);
  const vagas = [{ chave: "a", quantas: 2, escolas: ["abjuracao", "evocacao"] }, { chave: "b", quantas: 1 }];
  expect(distribuirMagias(vagas, ["sono", "escudo-arcano", "misseis-magicos"], dados)).toEqual({
    a: ["escudo-arcano", "misseis-magicos"], b: ["sono"],
  });
});

test("na troca, a magia nova segue a regra da vaga de que a outra saiu", () => {
  const troca = (sai: string) => {
    const personagem = { ...com({}, runico), gastos: {} } as never;
    const { novas } = calcularSubida(personagem, catalogo, {
      respostas: { "runas-troca-4": [sai] }, metodoPv: "media",
    });
    return novas.find((e) => e.tipo === "troca")!.opcoes.map((o) => o.chave);
  };
  expect(troca("escudo-arcano")).not.toContain("sono");
  expect(troca("enfeiticar-pessoa")).toContain("sono");
});

test("sobe de nível com magias da subclasse, e elas gastam espaço", async () => {
  const { bia, personagemId, ver } = await mesa(com({}, runico));
  await bia.mutation(api.niveis.subir, {
    personagemId, de: 3, metodoPv: "media",
    respostas: { "melhoria-4": ["forca", "forca"], "runas-4": ["alarme"] },
  });
  const { magias } = await ver();
  const alarme = magias.find((m) => m.magia === "alarme")!;
  expect(alarme.fonte).toBe("Escudeiro rúnico");
  await expect(bia.mutation(api.poderes.conjurar, { magiaId: alarme._id, circulo: 1 })).rejects.toThrow("Falta um foco");
  const escudo = magias.find((m) => m.magia === "escudo-arcano")!;
  await bia.mutation(api.poderes.conjurar, { magiaId: escudo._id, circulo: 1 });
  expect((await ver()).personagem.gastos).toEqual({ "espaco:1": 1 });
});

test("uma habilidade toma o lugar de outra, e magias gastam os usos dela", async () => {
  const escolhas = com({}, { subclasse: ["caminho-maior"] });
  const ficha = montarFicha(escolhas, catalogo);
  const chaves = habilidadesDaFicha(ficha, catalogo).map((h) => h.chave);
  expect(chaves).toContain("furia-maior");
  expect(chaves).not.toContain("furia");
  const guardada = { magia: "escuridao", fonte: "Caminho maior", preparada: "sempre" as const };
  const magia = catalogo.magias.find((m) => m.chave === "escuridao");
  expect(ficha.magias.find((m) => m.magia === "escuridao")).toMatchObject({
    custo: 2, recurso: "furia-maior", custosMaiores: [{ circulo: 3, custo: 3 }, { circulo: 4, custo: 4 }],
  });
  const { fonte } = ficha.magias.find((m) => m.magia === "escuridao")!;
  expect(precisaDeFoco({ ...guardada, fonte }, magia, ficha)).toBe(false);
  const { bia, ver } = await mesa(escolhas);
  const ritual = (await ver()).magias.find((m) => m.magia === "falar-com-animais")!;
  await expect(bia.mutation(api.poderes.conjurar, { magiaId: ritual._id, circulo: 1 })).rejects.toThrow("ritual");
});

test("a magia do grimório entra uma vez só, e o truque repetido vira outro", () => {
  const mago = (nivel: number, respostas: Record<string, string[]>) =>
    montarFicha(com({ classe: "mago", nivel }, { subclasse: ["escola-do-tumulo"], "classe-truques": ["luz", "mao-magica", "consertar"], ...respostas }), catalogo);
  expect(mago(5, {}).conjuracao!.noGrimorio).toContain("animar-mortos");
  const escolhida = mago(5, { "magias-5": ["animar-mortos"] });
  expect(escolhida.magias.filter((m) => m.magia === "animar-mortos")).toHaveLength(1);
  expect(escolha(mago(5, {}), "classe-truques")).toMatchObject({ faltam: 1 });

  const personagem = com({ classe: "mago", nivel: 1 }, { "classe-truques": ["luz", "mao-magica", "consertar"], "magias-1": ["alarme", "sono", "escudo-arcano", "salto", "identificacao", "misseis-magicos"] }) as never;
  const respostas: Record<string, string[]> = { subclasse: ["escola-do-tumulo"], "magias-2": ["armadura-arcana", "area-escorregadia"] };
  expect(calcularSubida(personagem, catalogo, { respostas, metodoPv: "media" }).problema).toMatch(/Truques/);
  respostas["classe-truques"] = ["mao-magica", "consertar", "ilusao-menor"];
  const { problema, novo } = calcularSubida(personagem, catalogo, { respostas, metodoPv: "media" });
  expect(problema).toBe("");
  // Voltar de nível devolve o truque que tinha saído.
  expect(calcularVolta(novo, catalogo).novo.respostas["classe-truques"]).toEqual(["luz", "mao-magica", "consertar"]);
});

test("o mago troca as magias de Dominar magia, mas não as assinaturas", async () => {
  const p = com({ classe: "mago", nivel: 20, antecedente: "acolito", trocaPorOuro: true, ouroRolado: 10 }, {
    "antecedente-idiomas": ["Élfico", "Anão"], subclasse: ["escola-de-evocacao"],
  });
  for (let i = 0; i < 100; i++) {
    const falta = montarFicha(p, catalogo).escolhas.find((e) => e.tipo !== "troca" && e.faltam > 0);
    if (!falta) break;
    const noGrimorio = montarFicha(p, catalogo).conjuracao!.noGrimorio;
    const livres = falta.opcoes.filter(
      (o) => !o.jaTem && !falta.validas.includes(o.chave) && (!falta.doGrimorio || noGrimorio.includes(o.chave)),
    );
    // Um círculo por nível, para haver magias dos três primeiros no grimório.
    const daVez = falta.grupo === "magias" ? livres.filter((o) => o.circulo === 1 + (falta.nivel % 3)) : livres;
    p.respostas[falta.chave] = falta.tipo === "melhoria"
      ? [["inteligencia", "constituicao", "destreza", "sabedoria", "carisma", "forca"].find((a) => falta.antes![a as "forca"] <= 18)!].flatMap((a) => [a, a])
      : [...falta.validas, ...daVez.slice(0, falta.faltam).map((o) => o.chave)];
  }
  const { bia, personagemId, ver } = await mesa(p);
  const { personagem, magias } = await ver();
  const doPrimeiro = magias.filter((m) => m.fonte === "Mago" && catalogo.magias.find((x) => x.chave === m.magia)?.circulo === 1);
  const outra = doPrimeiro.find((m) => m.magia !== personagem.respostas["dominar-magia-1"][0])!.magia;
  await bia.mutation(api.poderes.trocarDominada, { personagemId, escolha: "dominar-magia-1", magia: outra });
  expect((await ver()).personagem.respostas["dominar-magia-1"]).toEqual([outra]);
  await expect(
    bia.mutation(api.poderes.trocarDominada, { personagemId, escolha: "assinatura-1", magia: outra }),
  ).rejects.toThrow("não pode ser trocada");
  await expect(
    bia.mutation(api.poderes.trocarDominada, { personagemId, escolha: "dominar-magia-2", magia: outra }),
  ).rejects.toThrow("círculo certo");
});

test("as assinaturas do mago ficam prontas e saem sem gastar espaço", () => {
  const ficha = montarFicha(com({ classe: "mago", nivel: 20 }, {
    "magias-5": ["bola-de-fogo", "voo"], "assinatura-1": ["bola-de-fogo"], "assinatura-2": ["bola-de-fogo"],
  }), catalogo);
  expect(ficha.semGastar).toEqual([{ magia: "bola-de-fogo", recurso: "assinatura-magica", semprePronta: true },
    { magia: "bola-de-fogo", recurso: "segunda-assinatura-magica", semprePronta: true }]);
  const guardada = { magia: "bola-de-fogo", fonte: "Mago", preparada: "nao" as const };
  const magia = catalogo.magias.find((m) => m.chave === "bola-de-fogo");
  expect(pedePreparo(guardada, magia, ficha)).toBe(false);
  expect(ficha.conjuracao!.lista.some((m) => m.chave === "bola-de-fogo")).toBe(false);
});

test("perícia com o dobro, e o atributo no dano dos truques", () => {
  const ficha = montarFicha(com({ classe: "clerigo", nivel: 1 }, {
    subclasse: ["dominio-das-letras"], letras: ["arcanismo", "historia"], "classe-truques": ["chama-sagrada"],
  }), catalogo);
  expect(ficha.pericias.filter((p) => p.especialista).map((p) => p.chave)).toEqual(["arcanismo", "historia"]);
  // Dá para dobrar uma que já se tinha, e ela não some da outra escolha.
  const jaTinha = montarFicha(com({ classe: "clerigo", nivel: 1 }, {
    subclasse: ["dominio-das-letras"], "classe-pericias": ["historia", "medicina"], letras: ["historia", "natureza"],
  }), catalogo);
  expect(escolha(jaTinha, "classe-pericias")!.faltam).toBe(0);
  expect(escolha(jaTinha, "letras")!.faltam).toBe(0);
  const [ataque] = ataquesDeMagia([{ magia: "chama-sagrada", fonte: "Clérigo", preparada: "sempre" }], ficha, catalogo);
  expect(ataque.acerto).toBe(`CD ${ficha.cds[0].cd}`);
  expect(ataque.dano).toBe(`1d8 + ${ficha.mod("sabedoria")}`);
});

test("talento no nível 1, com os números que ele muda", () => {
  const ficha = errante("veloz");
  const itens = (...chaves: string[]) => chaves.map((item) => ({ item, quantidade: 1, emUso: true }));
  const mesaCom = (...chaves: string[]) => numerosDaMesa(barbaro, ficha, itens(...chaves), catalogo);
  const semNada = mesaCom();
  expect(semNada.iniciativa).toEqual({ valor: 6, origem: "+1 de Destreza e +5 de Talento veloz." });
  expect(semNada.ataques[0].dano).toMatch(/^1d4 \+ /);
  expect(semNada.percepcaoPassiva - semNada.pericias.find((p) => p.chave === "percepcao")!.bonus).toBe(15);
  expect(mesaCom("cota-de-malha").deslocamento.valor).toBe(12);
  const duas = mesaCom("espada-longa", "machado-de-batalha");
  expect(duas.ca.origem).toContain("+1 por uma arma em cada mão");
  expect(duas.ataques[1].acaoBonus).toBe(true);
  expect(mesaCom("brunea").ca.avisos).toEqual([]);
  // Quem não tem a reserva ganha só o uso do talento; quem tem, soma.
  const usos = (f: typeof ficha) => habilidadesDaFicha(f, catalogo).find((h) => h.chave === "reserva")?.usos?.total;
  expect(usos(ficha)).toBe(1);
  expect(usos(errante("veloz", runico, { nivel: 3 }))).toBe(5);
});

test("as escolhas de um talento valem como as da classe", () => {
  const firme = errante("firme", { "firme-qual": ["carisma"] });
  expect(firme.atributos!.carisma).toBe(11);
  expect(firme.resistencias).toContain("carisma");
  expect(firme.talentosForaDasRegras[0].motivo).toBe("Talento firme pede Inteligência ou Sabedoria 13.");
  const treinado = errante("treinado", { "treinado-armas": ["arco-longo"], "treinado-tudo": ["historia", "alaude"] });
  expect(treinado.proficiencias).toEqual(expect.arrayContaining(["arco-longo", "alaude"]));
  expect(treinado.pericias.map((p) => p.chave)).toContain("historia");
  expect(treinado.talentosForaDasRegras[0].motivo).toBe("Talento treinado pede proficiência em armaduras pesadas.");
});

test("a opção do talento abre as escolhas certas, e repetir pede outra", () => {
  const vazio = errante("aprendiz", { "aprendiz-lista": ["aprendiz-mago"] });
  expect(escolha(vazio, "aprendiz-truque")).toBeUndefined();
  expect(vazio.talentosForaDasRegras[0].motivo).toBe("Talento aprendiz pede saber conjurar ao menos uma magia.");
  const cheio = errante("aprendiz", { "aprendiz-lista": ["aprendiz-clerigo"], "aprendiz-magia": ["bencao"] });
  expect(escolha(cheio, "aprendiz-truque")!.opcoes.map((o) => o.chave)).toEqual(["toque-arrepiante", "rajada-mistica"]);
  expect(cheio.magias).toContainEqual(expect.objectContaining({ magia: "bencao", recurso: "magia-emprestada" }));
  expect(cheio.cds.map((c) => c.atributo)).toEqual(["sabedoria"]);
  const duas = errante("aprendiz", { "aprendiz-lista": ["aprendiz-clerigo"], "melhoria-4": ["talento:aprendiz"] }, { nivel: 4 });
  const lista = escolha(duas, "aprendiz-lista#2")!;
  expect(lista.opcoes.find((o) => o.chave === "aprendiz-clerigo")!.jaTem).toBeTruthy();
});

test("perícia que vem duas vezes vira outra, e o antecedente deixa escolher um item", () => {
  const p = com({ raca: "errante", nivel: 1, antecedente: "luthier" }, { "errante-talento": ["talento:veloz"] });
  const ficha = montarFicha(p, catalogo);
  expect(escolha(ficha, "repetida-atletismo")).toMatchObject({ tipo: "pericia", faltam: 1 });
  expect(escolha(ficha, "repetida-historia")).toBeUndefined();
  expect(ficha.pendencias.map((x) => x.motivo)).toContain("Escolha o equipamento de Luthier: sua obra.");
  const pronta = montarFicha({
    ...p,
    respostas: { ...p.respostas, "repetida-atletismo": ["natureza"] },
    equipamento: { ...p.equipamento, "luthier:obra": { opcao: 0, escolhidos: ["lira"] } },
  }, catalogo);
  expect(pronta.pendencias).toEqual([]);
  expect(pronta.itens).toContainEqual({ item: "lira", quantidade: 1 });
});

test("o truque que vem pronto não ocupa o lugar de um da classe", () => {
  const ficha = montarFicha(com({ classe: "mago", nivel: 2 }, { subclasse: ["escola-do-tumulo"], "classe-truques": ["mao-magica", "consertar"] }), catalogo);
  const minhas = ["luz/Escola do túmulo", "mao-magica/Mago", "consertar/Mago"].map((x) => {
    const [magia, fonte] = x.split("/");
    return { magia, fonte, preparada: "sempre" as const };
  });
  const nova = catalogo.magias.find((m) => m.chave === "ilusao-menor")!;
  expect(motivoDaMagia(nova, ficha, catalogo, minhas)).toBe("");
});
