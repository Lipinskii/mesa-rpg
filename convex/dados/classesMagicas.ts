/** Bardo, bruxo, clérigo, feiticeiro e mago. */
import {
  comEspacos,
  comHabilidades,
  comMagiasConhecidas,
  comMelhoria,
  daHabilidade,
  doGrimorio,
  itens,
  magiasNovas,
  mais,
  maisUmTruque,
  pericias,
  proficiencias,
  sempreProntas,
  subclasse,
  truques,
  GRUPO_DE_MAGIAS,
} from "./moldes";
import type { Classe, Subclasse } from "./moldes";
import type { Efeito, Escolha, Nivel } from "./tipos";
import { instrumentos } from "./ferramentas";
import { pericias as todasAsPericias } from "./pericias";

const TODAS = Object.keys(todasAsPericias).join(" ");

const FOCO_ARCANO = {
  chave: "foco",
  opcoes: [
    { itens: itens("bolsa-de-componentes") },
    { itens: [], escolher: { categoria: "focos-arcanos", quantidade: 1 } },
  ],
};
const BESTA_OU_SIMPLES = [
  { itens: itens("besta-leve virote:20") },
  { itens: [], escolher: { categoria: "armas-simples", quantidade: 1 } },
];
const pacotes = (a: string, b: string) => ({
  chave: "pacote",
  opcoes: [{ itens: itens(a) }, { itens: itens(b) }],
});

// ---------- Bardo

const especializacaoDoBardo = (nivel: number): Escolha => ({
  chave: `bardo-especializacao-${nivel}`,
  titulo: nivel === 3 ? "Especialização: dobro da proficiência" : "Mais especialização: dobro da proficiência",
  tipo: "especializacao",
  quantas: 2,
  opcoes: TODAS.split(" "),
});

/** Duas magias de qualquer classe. Contam no total de magias conhecidas. */
const segredosMagicos = (nivel: number): Escolha => ({
  chave: `segredos-magicos-${nivel}`,
  titulo: `Segredos mágicos: de qualquer classe (nível ${nivel})`,
  tipo: "magia",
  quantas: 2,
  grupo: GRUPO_DE_MAGIAS,
});

const niveisDoBardo: Nivel[] = [
  {
    nivel: 1,
    efeitos: [
      ...proficiencias("armaduras-leves armas-simples besta-de-mao espada-curta espada-longa rapieira"),
      ...daHabilidade("inspiracao-de-bardo"),
    ],
    escolhas: [
      pericias(3, TODAS),
      {
        chave: "classe-instrumentos",
        titulo: "Instrumentos musicais",
        tipo: "ferramenta",
        quantas: 3,
        opcoes: instrumentos,
      },
      truques("bardo", 2),
    ],
  },
  mais(
    comHabilidades(2, "pau-para-toda-obra", "cancao-do-descanso"),
    [],
    [{ tipo: "meiaProficiencia", habilidade: "pau-para-toda-obra" }],
  ),
  mais(comHabilidades(3), [subclasse("Colégio de bardo"), especializacaoDoBardo(3)]),
  mais(comMelhoria(4), [maisUmTruque("bardo", 4)]),
  comHabilidades(5, "fonte-de-inspiracao"),
  comHabilidades(6, "cancao-de-protecao"),
  comHabilidades(7),
  comMelhoria(8),
  comHabilidades(9),
  mais(comHabilidades(10), [
    especializacaoDoBardo(10),
    maisUmTruque("bardo", 10),
    segredosMagicos(10),
  ]),
  comHabilidades(11),
  comMelhoria(12),
  comHabilidades(13),
  mais(comHabilidades(14), [segredosMagicos(14)]),
  comHabilidades(15),
  comMelhoria(16),
  comHabilidades(17),
  mais(comHabilidades(18), [segredosMagicos(18)]),
  comMelhoria(19),
  comHabilidades(20, "inspiracao-superior"),
];

// ---------- Bruxo

/** Todos os espaços são do mesmo círculo: os menores ficam com zero. */
const comPacto = (nivel: Nivel): Nivel => {
  const { nivel: n } = nivel;
  const circulo = Math.min(5, Math.ceil(n / 2));
  const quantos = n === 1 ? 1 : n < 11 ? 2 : n < 17 ? 3 : 4;
  return { ...nivel, espacos: Array.from({ length: circulo }, (_, i) => (i + 1 === circulo ? quantos : 0)) };
};

const INVOCACOES: Record<string, { nivel?: number; opcao?: string }> = {
  "armadura-de-sombras": {},
  "influencia-enganadora": {},
  "idioma-bestial": {},
  "ladrao-dos-cinco-destinos": {},
  "lanca-mistica": {},
  "mascara-das-muitas-faces": {},
  "olhar-de-duas-mentes": {},
  "olhos-do-guardiao-das-runas": {},
  "rajada-agonizante": {},
  "rajada-repulsiva": {},
  "vigor-abissal": {},
  "visao-diabolica": {},
  "visao-mistica": {},
  "visoes-nas-brumas": {},
  "livro-de-segredos-antigos": { opcao: "pacto-do-tomo" },
  "voz-do-mestre-das-correntes": { opcao: "pacto-da-corrente" },
  "encharcar-a-mente": { nivel: 5 },
  "lamina-sedenta": { nivel: 5, opcao: "pacto-da-lamina" },
  "sinal-de-mau-agouro": { nivel: 5 },
  "uno-com-as-sombras": { nivel: 5 },
  "escultor-de-carne": { nivel: 7 },
  "palavra-terrivel": { nivel: 7 },
  "sussurros-sedutores": { nivel: 7 },
  "lacaios-do-caos": { nivel: 9 },
  "passo-ascendente": { nivel: 9 },
  "salto-transcendental": { nivel: 9 },
  "sussurros-da-sepultura": { nivel: 9 },
  "sorvedor-de-vida": { nivel: 12, opcao: "pacto-da-lamina" },
  "correntes-de-carceri": { nivel: 15, opcao: "pacto-da-corrente" },
  "mestre-das-infindaveis-formas": { nivel: 15 },
  "visao-da-bruxa": { nivel: 15 },
  "visoes-de-reinos-distantes": { nivel: 15 },
};

const invocacoes = (nivel: number, quantas: number): Escolha => ({
  chave: `invocacoes-${nivel}`,
  titulo: `${quantas > 1 ? "Invocações místicas" : "Mais uma invocação mística"} (nível ${nivel})`,
  tipo: "opcao",
  quantas,
  daHabilidade: true,
  grupo: "invocacoes",
  opcoes: Object.keys(INVOCACOES),
  requisitos: INVOCACOES,
  efeitosPorOpcao: {
    "influencia-enganadora": proficiencias("enganacao persuasao"),
  },
});

const trocarInvocacao = (nivel: number): Escolha => ({
  chave: `troca-invocacoes-${nivel}`,
  titulo: "Trocar uma invocação (opcional)",
  tipo: "troca",
  quantas: 2,
  grupo: "invocacoes",
});

const arcanaMistica = (nivel: number, circulo: number): Nivel =>
  mais(comHabilidades(nivel, `arcana-mistica-${circulo}`), [
    {
      chave: `arcana-mistica-${circulo}`,
      titulo: `Arcana mística: uma magia do ${circulo}º círculo`,
      tipo: "magia",
      quantas: 1,
      classe: "bruxo",
      circulo,
      recurso: `arcana-mistica-${circulo}`,
    },
  ]);

const niveisDoBruxo: Nivel[] = [
  {
    nivel: 1,
    efeitos: proficiencias("armaduras-leves armas-simples"),
    escolhas: [
      subclasse("Patrono transcendental"),
      pericias(2, "arcanismo enganacao historia intimidacao investigacao natureza religiao"),
      truques("bruxo", 2),
    ],
  },
  mais(comHabilidades(2), [invocacoes(2, 2)]),
  mais(comHabilidades(3), [
    {
      chave: "dadiva-do-pacto",
      titulo: "Dádiva do pacto",
      tipo: "opcao",
      quantas: 1,
      daHabilidade: true,
      opcoes: ["pacto-da-corrente", "pacto-da-lamina", "pacto-do-tomo"],
      efeitosPorOpcao: { "pacto-da-corrente": [{ tipo: "magia", magia: "convocar-familiar" }] },
    },
    {
      chave: "truques-do-tomo",
      titulo: "Livro das Sombras: truques de qualquer classe",
      tipo: "truque",
      quantas: 3,
      seOpcao: "pacto-do-tomo",
    },
    {
      chave: "rituais-do-tomo",
      titulo: "Livro de segredos antigos: rituais de qualquer classe",
      tipo: "magia",
      quantas: 2,
      circulo: 1,
      soRituais: true,
      seOpcao: "livro-de-segredos-antigos",
    },
  ]),
  mais(comMelhoria(4), [maisUmTruque("bruxo", 4)]),
  mais(comHabilidades(5), [invocacoes(5, 1)]),
  comHabilidades(6),
  mais(comHabilidades(7), [invocacoes(7, 1)]),
  comMelhoria(8),
  mais(comHabilidades(9), [invocacoes(9, 1)]),
  mais(comHabilidades(10), [maisUmTruque("bruxo", 10)]),
  arcanaMistica(11, 6),
  mais(comMelhoria(12), [invocacoes(12, 1)]),
  arcanaMistica(13, 7),
  comHabilidades(14),
  mais(arcanaMistica(15, 8), [invocacoes(15, 1)]),
  comMelhoria(16),
  arcanaMistica(17, 9),
  mais(comHabilidades(18), [invocacoes(18, 1)]),
  comMelhoria(19),
  comHabilidades(20, "mestre-mistico"),
].map((nivel) => (nivel.nivel > 2 ? mais(nivel, [trocarInvocacao(nivel.nivel)]) : nivel));

// ---------- Feiticeiro

const metamagia = (nivel: number, quantas: number): Escolha => ({
  chave: `metamagia-${nivel}`,
  titulo: nivel === 3 ? "Metamagia" : `Mais uma metamagia (nível ${nivel})`,
  tipo: "opcao",
  quantas,
  daHabilidade: true,
  grupo: "metamagia",
  opcoes: [
    "magia-acelerada", "magia-aumentada", "magia-cuidadosa", "magia-distante",
    "magia-duplicada", "magia-estendida", "magia-potencializada", "magia-sutil",
  ],
});

const niveisDoFeiticeiro: Nivel[] = [
  {
    nivel: 1,
    efeitos: proficiencias("adaga besta-leve bordao dardo funda"),
    escolhas: [
      subclasse("Origem de feitiçaria"),
      pericias(2, "arcanismo enganacao intimidacao intuicao persuasao religiao"),
      truques("feiticeiro", 4),
    ],
  },
  comHabilidades(2, "pontos-de-feiticaria", "conjuracao-flexivel"),
  mais(comHabilidades(3), [metamagia(3, 2)]),
  mais(comMelhoria(4), [maisUmTruque("feiticeiro", 4)]),
  comHabilidades(5),
  comHabilidades(6),
  comHabilidades(7),
  comMelhoria(8),
  comHabilidades(9),
  mais(comHabilidades(10), [maisUmTruque("feiticeiro", 10), metamagia(10, 1)]),
  comHabilidades(11),
  comMelhoria(12),
  comHabilidades(13),
  comHabilidades(14),
  comHabilidades(15),
  comMelhoria(16),
  mais(comHabilidades(17), [metamagia(17, 1)]),
  comHabilidades(18),
  comMelhoria(19),
  comHabilidades(20, "restauracao-mistica"),
];

// ---------- Todas

export const classesMagicas: Classe[] = [
  {
    chave: "bardo",
    nome: "Bardo",
    resumo: "Inspira o grupo com música e palavras, e faz um pouco de tudo.",
    principais: ["carisma", "destreza"],
    dadoDeVida: 8,
    resistencias: ["destreza", "carisma"],
    ouroInicial: { dados: 5, faces: 4, vezes: 10 },
    conjuracao: { atributo: "carisma", prepara: false, ritual: true, foco: "instrumentos" },
    equipamento: [
      {
        chave: "arma",
        opcoes: [
          { itens: itens("rapieira") },
          { itens: itens("espada-longa") },
          { itens: [], escolher: { categoria: "armas-simples", quantidade: 1 } },
        ],
      },
      pacotes("pacote-de-diplomata", "pacote-de-artista"),
      {
        chave: "instrumento",
        opcoes: [
          { itens: itens("alaude") },
          { itens: [], escolher: { categoria: "instrumentos", quantidade: 1 } },
        ],
      },
      { chave: "fixo", opcoes: [{ itens: itens("armadura-de-couro adaga") }] },
    ],
    niveis: comMagiasConhecidas(
      "bardo",
      [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22],
      niveisDoBardo.map(comEspacos),
      // Nestes níveis, as novas são os segredos mágicos.
      [10, 14, 18],
    ),
  },
  {
    chave: "bruxo",
    nome: "Bruxo",
    resumo: "Fez um pacto por poder. Poucas magias, mas fortes e que voltam rápido.",
    principais: ["carisma", "constituicao"],
    dadoDeVida: 8,
    resistencias: ["sabedoria", "carisma"],
    ouroInicial: { dados: 4, faces: 4, vezes: 10 },
    conjuracao: { atributo: "carisma", prepara: false, pacto: true, foco: "focos-arcanos" },
    equipamento: [
      { chave: "arma", opcoes: BESTA_OU_SIMPLES },
      FOCO_ARCANO,
      pacotes("pacote-de-estudioso", "pacote-de-explorador-de-masmorras"),
      {
        chave: "fixo",
        opcoes: [
          {
            itens: itens("armadura-de-couro adaga:2"),
            escolher: { categoria: "armas-simples", quantidade: 1 },
          },
        ],
      },
    ],
    niveis: comMagiasConhecidas(
      "bruxo",
      [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
      niveisDoBruxo.map(comPacto),
    ),
  },
  {
    chave: "clerigo",
    nome: "Clérigo",
    resumo: "Canaliza o poder de um deus para curar, proteger e lutar.",
    principais: ["sabedoria", "constituicao"],
    dadoDeVida: 8,
    resistencias: ["sabedoria", "carisma"],
    ouroInicial: { dados: 5, faces: 4, vezes: 10 },
    conjuracao: { atributo: "sabedoria", prepara: true, ritual: true, foco: "simbolos-sagrados" },
    equipamento: [
      {
        chave: "arma",
        opcoes: [
          { itens: itens("maca") },
          { itens: itens("martelo-de-guerra"), pede: "armas-marciais" },
        ],
      },
      {
        chave: "armadura",
        opcoes: [
          { itens: itens("armadura-de-escamas") },
          { itens: itens("armadura-de-couro") },
          { itens: itens("cota-de-malha"), pede: "armaduras-pesadas" },
        ],
      },
      { chave: "arma-extra", opcoes: BESTA_OU_SIMPLES },
      pacotes("pacote-de-sacerdote", "pacote-de-aventureiro"),
      { chave: "fixo", opcoes: [{ itens: itens("escudo simbolo-sagrado") }] },
    ],
    niveis: [
      {
        nivel: 1,
        efeitos: proficiencias("armaduras-leves armaduras-medias escudos armas-simples"),
        escolhas: [
          subclasse("Domínio divino"),
          pericias(2, "historia intuicao medicina persuasao religiao"),
          truques("clerigo", 3),
        ],
      },
      comHabilidades(2, "canalizar-divindade", "expulsar-mortos-vivos"),
      comHabilidades(3),
      mais(comMelhoria(4), [maisUmTruque("clerigo", 4)]),
      comHabilidades(5, "destruir-mortos-vivos"),
      comHabilidades(6),
      comHabilidades(7),
      comMelhoria(8),
      comHabilidades(9),
      mais(comHabilidades(10, "intervencao-divina"), [maisUmTruque("clerigo", 10)]),
      comHabilidades(11),
      comMelhoria(12),
      comHabilidades(13),
      comHabilidades(14),
      comHabilidades(15),
      comMelhoria(16),
      comHabilidades(17),
      comHabilidades(18),
      comMelhoria(19),
      comHabilidades(20),
    ].map(comEspacos),
  },
  {
    chave: "feiticeiro",
    nome: "Feiticeiro",
    resumo: "Nasceu com magia no sangue, e a dobra como quer.",
    principais: ["carisma", "constituicao"],
    dadoDeVida: 6,
    resistencias: ["constituicao", "carisma"],
    ouroInicial: { dados: 3, faces: 4, vezes: 10 },
    conjuracao: { atributo: "carisma", prepara: false, foco: "focos-arcanos" },
    equipamento: [
      { chave: "arma", opcoes: BESTA_OU_SIMPLES },
      FOCO_ARCANO,
      pacotes("pacote-de-explorador-de-masmorras", "pacote-de-aventureiro"),
      { chave: "fixo", opcoes: [{ itens: itens("adaga:2") }] },
    ],
    niveis: comMagiasConhecidas(
      "feiticeiro",
      [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15],
      niveisDoFeiticeiro.map(comEspacos),
    ),
  },
  {
    chave: "mago",
    nome: "Mago",
    resumo: "Estuda a magia nos livros. Ninguém tem mais magias para escolher.",
    principais: ["inteligencia", "constituicao"],
    dadoDeVida: 6,
    resistencias: ["inteligencia", "sabedoria"],
    ouroInicial: { dados: 4, faces: 4, vezes: 10 },
    conjuracao: {
      atributo: "inteligencia",
      prepara: true,
      grimorio: true,
      ritual: true,
      foco: "focos-arcanos",
    },
    equipamento: [
      { chave: "arma", opcoes: [{ itens: itens("bordao") }, { itens: itens("adaga") }] },
      FOCO_ARCANO,
      pacotes("pacote-de-estudioso", "pacote-de-aventureiro"),
      { chave: "fixo", opcoes: [{ itens: itens("grimorio") }] },
    ],
    niveis: [
      {
        nivel: 1,
        efeitos: [
          ...proficiencias("adaga besta-leve bordao dardo funda"),
          ...daHabilidade("recuperacao-arcana", "grimorio"),
        ],
        escolhas: [
          pericias(2, "arcanismo historia intuicao investigacao medicina religiao"),
          truques("mago", 3),
        ],
      },
      mais(comHabilidades(2), [subclasse("Tradição arcana")]),
      comHabilidades(3),
      mais(comMelhoria(4), [maisUmTruque("mago", 4)]),
      comHabilidades(5),
      comHabilidades(6),
      comHabilidades(7),
      comMelhoria(8),
      comHabilidades(9),
      mais(comHabilidades(10), [maisUmTruque("mago", 10)]),
      comHabilidades(11),
      comMelhoria(12),
      comHabilidades(13),
      comHabilidades(14),
      comHabilidades(15),
      comMelhoria(16),
      comHabilidades(17),
      mais(comHabilidades(18, "dominar-magia"), [
        doGrimorio("dominar-magia-1", "Dominar magia: uma do 1º círculo", 1, "dominar-magia"),
        doGrimorio("dominar-magia-2", "Dominar magia: uma do 2º círculo", 2, "dominar-magia"),
      ]),
      comMelhoria(19),
      mais(comHabilidades(20, "assinatura-magica", "segunda-assinatura-magica"), [
        { ...doGrimorio("assinatura-1", "Primeira assinatura mágica", 3, "assinatura-magica"), semprePronta: true },
        { ...doGrimorio("assinatura-2", "Segunda assinatura mágica", 3, "segunda-assinatura-magica"), semprePronta: true },
      ]),
    ]
      .map((nivel) => mais(nivel, [magiasNovas("mago", nivel.nivel, nivel.nivel === 1 ? 6 : 2)]))
      .map(comEspacos),
  },
];

const MAGIAS_DA_VIDA: Record<number, string> = {
  1: "bencao curar-ferimentos",
  3: "restauracao-menor arma-espiritual",
  5: "sinal-de-esperanca revivificar",
  7: "protecao-contra-a-morte guardiao-da-fe",
  9: "curar-ferimentos-em-massa reviver-os-mortos",
};
const daVida = (nivel: number, ...habilidades: string[]) =>
  mais(comHabilidades(nivel, ...habilidades), [], sempreProntas(MAGIAS_DA_VIDA, nivel));

const LISTA_DO_CORRUPTOR =
  "comando maos-flamejantes cegueira-surdez raio-ardente bola-de-fogo nevoa-fetida escudo-de-fogo muralha-de-fogo coluna-de-chamas consagrar";

export const DRAGOES = [
  "dragao-azul", "dragao-branco", "dragao-de-bronze", "dragao-de-cobre", "dragao-dourado",
  "dragao-de-latao", "dragao-negro", "dragao-prateado", "dragao-verde", "dragao-vermelho",
];

export const subclassesMagicas: Subclasse[] = [
  {
    chave: "colegio-do-conhecimento",
    nome: "Colégio do Conhecimento",
    resumo: "Coleciona saberes e segredos, e desarma os outros com palavras.",
    classe: "bardo",
    niveis: [
      mais(comHabilidades(3, "palavras-cortantes"), [
        {
          chave: "subclasse-pericias",
          titulo: "Perícias do Colégio do Conhecimento",
          tipo: "pericia",
          quantas: 3,
          opcoes: TODAS.split(" "),
        },
      ]),
      mais(comHabilidades(6), [
        {
          chave: "segredos-magicos-6",
          titulo: "Segredos mágicos adicionais: de qualquer classe",
          tipo: "magia",
          quantas: 2,
        },
      ]),
      comHabilidades(14, "pericia-inigualavel"),
    ],
  },
  {
    chave: "corruptor",
    nome: "O Corruptor",
    resumo: "Um pacto com um ser dos planos inferiores: fogo e resistência.",
    classe: "bruxo",
    niveis: [
      mais(
        comHabilidades(1, "bencao-do-obscuro"),
        [],
        LISTA_DO_CORRUPTOR.split(" ").map((magia): Efeito => ({ tipo: "magiaNaLista", magia })),
      ),
      comHabilidades(6, "sorte-do-obscuro"),
      comHabilidades(10, "resistencia-abissal"),
      comHabilidades(14, "lancar-no-inferno"),
    ],
  },
  {
    chave: "dominio-da-vida",
    nome: "Domínio da Vida",
    resumo: "O melhor curandeiro, e com armadura pesada.",
    classe: "clerigo",
    niveis: [
      mais(daVida(1, "discipulo-da-vida"), [], proficiencias("armaduras-pesadas")),
      comHabilidades(2, "preservar-a-vida"),
      daVida(3),
      daVida(5),
      comHabilidades(6, "curandeiro-abencoado"),
      daVida(7),
      comHabilidades(8, "golpe-divino"),
      daVida(9),
      comHabilidades(17, "cura-suprema"),
    ],
  },
  {
    chave: "linhagem-draconica",
    nome: "Linhagem Dracônica",
    resumo: "Sangue de dragão: escamas, mais vida e um elemento preferido.",
    classe: "feiticeiro",
    niveis: [
      mais(
        comHabilidades(1, "resiliencia-draconica"),
        [
          {
            chave: "feiticeiro-ancestral",
            titulo: "Ancestral dracônico",
            tipo: "opcao",
            quantas: 1,
            opcoes: DRAGOES,
          },
        ],
        [
          { tipo: "idioma", idioma: "Dracônico" },
          { tipo: "pvPorNivel", bonus: 1 },
          { tipo: "ca", base: 13, somar: ["destreza"], habilidade: "resiliencia-draconica" },
        ],
      ),
      comHabilidades(6, "afinidade-elemental"),
      comHabilidades(14, "asas-de-dragao"),
      comHabilidades(18, "presenca-draconica"),
    ],
  },
  {
    chave: "escola-de-evocacao",
    nome: "Escola de Evocação",
    resumo: "Explosões mais fortes, que não ferem os aliados.",
    classe: "mago",
    niveis: [
      comHabilidades(2, "evocador-instruido", "esculpir-magias"),
      comHabilidades(6, "truque-potente"),
      comHabilidades(10, "evocacao-potencializada"),
      comHabilidades(14, "sobrecarga"),
    ],
  },
];
