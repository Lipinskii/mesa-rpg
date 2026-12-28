/** Os talentos do Livro do Jogador, menos o Agarrador, que está nas regras gratuitas. */
import type { talentos } from "../talentos";
import { proficiencias } from "../moldes";
import type { Efeito, Escolha } from "../tipos";
import { manobras } from "./subclasses";

type Talento = (typeof talentos)[number];
type Atributo = Extract<Efeito, { tipo: "atributo" }>["atributo"];

const talento = (
  chave: string, nome: string, resumo: string,
  { efeitos = [], ...resto }: Partial<Talento> = {},
): Talento => ({
  chave, nome, resumo, escolhas: [], ...resto,
  efeitos: [{ tipo: "habilidade", habilidade: `talento-${chave}` }, ...efeitos],
});

const maisUm = (atributo: Atributo): Efeito => ({ tipo: "atributo", atributo, bonus: 1 });
const TODOS: Atributo[] = ["forca", "destreza", "constituicao", "inteligencia", "sabedoria", "carisma"];
const maisUmEntre = (chave: string, quais: Atributo[], outros: (a: Atributo) => Efeito[] = () => []): Escolha => ({
  chave: `${chave}-atributo`, titulo: "Qual atributo sobe 1?", tipo: "opcao", quantas: 1, opcoes: quais,
  efeitosPorOpcao: Object.fromEntries(quais.map((a) => [a, [maisUm(a), ...outros(a)]])),
});

const LISTAS = { bardo: "Bardo", bruxo: "Bruxo", clerigo: "Clérigo", druida: "Druida", feiticeiro: "Feiticeiro", mago: "Mago" };
const DE = { bardo: "bardo", bruxo: "bruxo", clerigo: "clérigo", druida: "druida", feiticeiro: "feiticeiro", mago: "mago" };
type Lista = keyof typeof LISTAS;
/** Primeiro a classe, e depois as escolhas da lista dela. */
const pelaLista = (chave: string, quais: Lista[], escolhas: (lista: Lista) => Escolha[]): Escolha[] => [
  {
    chave: `${chave}-lista`, titulo: "Magias de qual classe?", tipo: "opcao", quantas: 1,
    opcoes: quais.map((l) => `${chave}-${l}`),
    nomes: Object.fromEntries(quais.map((l) => [`${chave}-${l}`, { nome: LISTAS[l], resumo: "" }])),
  },
  ...quais.flatMap((l) => escolhas(l).map((e) => ({ ...e, seOpcao: `${chave}-${l}` }))),
];
const TODAS = Object.keys(LISTAS) as Lista[];
const conjurador = { requisito: { conjurador: true } };
const elementos = { acido: "Ácido", eletrico: "Elétrico", fogo: "Fogo", frio: "Frio", trovao: "Trovão" };

export const talentosDoLivro: Talento[] = [
  talento("adepto-elemental", "Adepto elemental", "Suas magias de um tipo de dano vencem a resistência. Dá para pegar de novo, com outro tipo.", {
    ...conjurador, repete: true,
    escolhas: [{
      chave: "adepto-elemental-tipo", titulo: "Tipo de dano", tipo: "opcao", quantas: 1, grupo: "adepto-elemental",
      opcoes: Object.keys(elementos).map((e) => `elemento-${e}`),
      nomes: Object.fromEntries(Object.entries(elementos).map(([e, nome]) => [`elemento-${e}`, { nome, resumo: "" }])),
    }],
  }),
  talento("adepto-marcial", "Adepto marcial", "Duas manobras do Mestre de Batalha e um dado para usá-las.", {
    efeitos: [{ tipo: "maisUsos", habilidade: "dados-de-superioridade", quantos: 1 }],
    escolhas: [manobras("adepto-marcial-manobras", 2)],
  }),
  talento("alerta", "Alerta", "Mais 5 na iniciativa, e ninguém pega você de surpresa.", {
    efeitos: [{ tipo: "iniciativa", bonus: 5, habilidade: "talento-alerta" }],
  }),
  talento("ambidestro", "Ambidestro", "Mais 1 na CA com duas armas, que não precisam ser leves.", {
    efeitos: [{ tipo: "estilo", estilo: "ambidestro", habilidade: "talento-ambidestro" }],
  }),
  talento("atacante-bestial", "Atacante bestial", "Uma vez por turno, role de novo o dano de uma arma corpo a corpo."),
  talento("atirador-agucado", "Atirador aguçado", "Atira de longe sem desvantagem e troca acerto por mais 10 de dano."),
  talento("atirador-de-magia", "Atirador de magia", "Magias de ataque vão mais longe, e você ganha um truque de ataque.", {
    ...conjurador,
    // As listas de bardo e clérigo não têm truques com jogada de ataque.
    escolhas: pelaLista("atirador-de-magia", ["bruxo", "druida", "feiticeiro", "mago"], (l) => [
      { chave: `atirador-de-magia-truque-${l}`, titulo: `Truque de ataque de ${DE[l]}`, tipo: "truque", quantas: 1, classe: l, comAtaque: true },
    ]),
  }),
  talento("atleta", "Atleta", "Mais 1 em Força ou Destreza, e facilidade para escalar, saltar e levantar.", { escolhas: [maisUmEntre("atleta", ["forca", "destreza"])] }),
  talento("ator", "Ator", "Mais 1 em Carisma, e imita pessoas e vozes.", { efeitos: [maisUm("carisma")] }),
  talento("combatente-montado", "Combatente montado", "Luta melhor a cavalo e protege a montaria."),
  talento("conjurador-de-guerra", "Conjurador de guerra", "Mantém a concentração e conjura com as mãos ocupadas.", conjurador),
  talento("conjurador-de-ritual", "Conjurador de ritual", "Um livro com dois rituais do 1º círculo, que pode crescer.", {
    requisito: { atributo: "inteligencia", ou: "sabedoria", minimo: 13 },
    escolhas: pelaLista("conjurador-de-ritual", TODAS, (l) => [
      { chave: `conjurador-de-ritual-magias-${l}`, titulo: `Rituais de ${DE[l]}`, tipo: "magia", quantas: 2, classe: l, circulo: 1, soRituais: true },
    ]),
  }),
  talento("curandeiro", "Curandeiro", "Cura PV com um kit de primeiros socorros."),
  talento("duelista-defensivo", "Duelista defensivo", "Usa a reação para somar a proficiência na CA.", { requisito: { atributo: "destreza", minimo: 13 } }),
  talento("especialista-em-besta", "Especialista em besta", "Ignora a recarga e atira de perto, com um disparo extra de besta de mão."),
  talento("especialista-em-briga", "Especialista em briga", "Mais 1 em Força ou Constituição, soco de 1d4 e armas improvisadas.", {
    efeitos: [{ tipo: "desarmado", dado: "1d4", habilidade: "talento-especialista-em-briga" }],
    escolhas: [maisUmEntre("especialista-em-briga", ["forca", "constituicao"])],
  }),
  talento("explorador-de-cavernas", "Explorador de cavernas", "Acha portas secretas e escapa de armadilhas."),
  talento("iniciado-em-magia", "Iniciado em magia", "Dois truques e uma magia do 1º círculo, de uma classe à sua escolha.", {
    escolhas: pelaLista("iniciado-em-magia", TODAS, (l) => [
      { chave: `iniciado-em-magia-truques-${l}`, titulo: `Dois truques de ${DE[l]}`, tipo: "truque", quantas: 2, classe: l },
      { chave: `iniciado-em-magia-magia-${l}`, titulo: `Uma magia de ${DE[l]}, uma vez por descanso longo`, tipo: "magia", quantas: 1, classe: l, circulo: 1, recurso: "talento-iniciado-em-magia" },
    ]),
  }),
  talento("investida-poderosa", "Investida poderosa", "Corra e ataque, ou empurre, com a ação bônus."),
  talento("lider-inspirador", "Líder inspirador", "Um discurso que dá PV temporários ao grupo.", { requisito: { atributo: "carisma", minimo: 13 } }),
  talento("maestria-em-arma-de-haste", "Maestria em arma de haste", "Um golpe a mais com o cabo, e ataca quem chega perto."),
  talento("maestria-em-armadura-media", "Maestria em armadura média", "Mais Destreza na CA e sem atrapalhar a furtividade.", {
    requisito: { proficiencia: "armaduras-medias" },
    efeitos: [{ tipo: "estilo", estilo: "armadura-media", habilidade: "talento-maestria-em-armadura-media" }],
  }),
  talento("maestria-em-armadura-pesada", "Maestria em armadura pesada", "Mais 1 em Força, e a armadura absorve 3 de dano.", { requisito: { proficiencia: "armaduras-pesadas" }, efeitos: [maisUm("forca")] }),
  talento("matador-de-conjuradores", "Matador de conjuradores", "Ataca quem conjura por perto e quebra a concentração."),
  talento("mente-afiada", "Mente afiada", "Mais 1 em Inteligência, e uma memória perfeita.", { efeitos: [maisUm("inteligencia")] }),
  talento("mestre-de-armas", "Mestre de armas", "Mais 1 em Força ou Destreza, e proficiência com quatro armas.", {
    escolhas: [
      maisUmEntre("mestre-de-armas", ["forca", "destreza"]),
      { chave: "mestre-de-armas-quais", titulo: "Quatro armas", tipo: "ferramenta", quantas: 4, categorias: ["armas"] },
    ],
  }),
  talento("mestre-de-armas-grandes", "Mestre de armas grandes", "Troca acerto por mais 10 de dano com armas pesadas."),
  talento("mestre-de-escudo", "Mestre de escudo", "Empurra com o escudo e se protege de explosões."),
  talento("mobilidade", "Mobilidade", "Mais 3 m de deslocamento, e escapa de quem ataca.", {
    efeitos: [{ tipo: "deslocamentoExtra", metros: 3, comPesada: true, habilidade: "talento-mobilidade" }],
  }),
  talento("observador", "Observador", "Mais 1 em Inteligência ou Sabedoria, e 5 na Percepção passiva.", {
    efeitos: [{ tipo: "percepcaoPassiva", bonus: 5, habilidade: "talento-observador" }],
    escolhas: [maisUmEntre("observador", ["inteligencia", "sabedoria"])],
  }),
  talento("perito", "Perito", "Três perícias ou ferramentas novas.", {
    escolhas: [{ chave: "perito-quais", titulo: "Três perícias ou ferramentas", tipo: "pericia-ou-ferramenta", quantas: 3 }],
  }),
  talento("poliglota", "Poliglota", "Mais 1 em Inteligência, três idiomas e escrita em código.", {
    efeitos: [maisUm("inteligencia")],
    escolhas: [{ chave: "poliglota-idiomas", titulo: "Três idiomas", tipo: "idioma", quantas: 3 }],
  }),
  talento("protecao-leve", "Proteção leve", "Mais 1 em Força ou Destreza, e usa armaduras leves.", { efeitos: proficiencias("armaduras-leves"), escolhas: [maisUmEntre("protecao-leve", ["forca", "destreza"])] }),
  talento("protecao-moderada", "Proteção moderada", "Mais 1 em Força ou Destreza, e usa armaduras médias e escudos.", {
    requisito: { proficiencia: "armaduras-leves" }, efeitos: proficiencias("armaduras-medias escudos"), escolhas: [maisUmEntre("protecao-moderada", ["forca", "destreza"])],
  }),
  talento("protecao-pesada", "Proteção pesada", "Mais 1 em Força, e usa armaduras pesadas.", { requisito: { proficiencia: "armaduras-medias" }, efeitos: [maisUm("forca"), ...proficiencias("armaduras-pesadas")] }),
  talento("resiliente", "Resiliente", "Mais 1 em um atributo, e proficiência nas resistências dele.", {
    escolhas: [maisUmEntre("resiliente", TODOS, (atributo) => [{ tipo: "resistencia", atributo, habilidade: "talento-resiliente" }])],
  }),
  talento("resistente", "Resistente", "Mais 1 em Constituição, e recupera mais PV nos descansos.", { efeitos: [maisUm("constituicao")] }),
  talento("robusto", "Robusto", "Mais 2 PV por nível.", { efeitos: [{ tipo: "pvPorNivel", bonus: 2 }] }),
  talento("sentinela", "Sentinela", "Segura o inimigo no lugar e defende os aliados."),
  talento("sorrateiro", "Sorrateiro", "Esconde-se até na penumbra.", { requisito: { atributo: "destreza", minimo: 13 } }),
  talento("sortudo", "Sortudo", "Três vezes por dia, role mais um d20."),
];
