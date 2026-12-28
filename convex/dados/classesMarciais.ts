/** Guerreiro, monge, paladino e patrulheiro. */
import {
  comHabilidades,
  comMagiasConhecidas,
  comMeiosEspacos,
  comMelhoria,
  daHabilidade,
  estiloDeLuta,
  itens,
  mais,
  pericias,
  proficiencias,
  sempreProntas,
  subclasse,
} from "./moldes";
import type { Classe, Subclasse } from "./moldes";
import type { Efeito, Escolha, Nivel } from "./tipos";
import { ferramentasDeArtesao, instrumentos } from "./ferramentas";

const PACOTES = {
  chave: "pacote",
  opcoes: [
    { itens: itens("pacote-de-explorador-de-masmorras") },
    { itens: itens("pacote-de-aventureiro") },
  ],
};

const ARMA_E_ESCUDO = {
  chave: "arma-e-escudo",
  opcoes: [
    { itens: itens("escudo"), escolher: { categoria: "armas-marciais", quantidade: 1 } },
    { itens: [], escolher: { categoria: "armas-marciais", quantidade: 2 } },
  ],
};

const INIMIGOS =
  "aberracoes bestas celestiais constructos corruptores dragoes elementais fadas gigantes humanoides limos monstruosidades mortos-vivos plantas";
const TERRENOS = "artico costa deserto floresta montanha pantano pradaria subterraneo";

const inimigoFavorito = (nivel: number): Escolha[] => [
  {
    chave: `inimigo-favorito-${nivel}`,
    titulo: nivel === 1 ? "Inimigo favorito" : `Mais um inimigo favorito (nível ${nivel})`,
    tipo: "opcao",
    quantas: 1,
    grupo: "inimigos",
    opcoes: INIMIGOS.split(" "),
  },
  {
    chave: `idioma-do-inimigo-${nivel}`,
    titulo: nivel === 1 ? "Idioma do inimigo favorito" : `Idioma do inimigo (nível ${nivel})`,
    tipo: "idioma",
    quantas: 1,
  },
];

const terrenoFavorito = (nivel: number): Escolha => ({
  chave: `terreno-favorito-${nivel}`,
  titulo: nivel === 1 ? "Terreno favorito" : `Mais um terreno favorito (nível ${nivel})`,
  tipo: "opcao",
  quantas: 1,
  grupo: "terrenos",
  opcoes: TERRENOS.split(" "),
});

/** O monge anda mais em vários níveis: aqui vai só o que cada um soma. */
const maisRapido = (metros: number): Efeito => ({
  tipo: "deslocamentoExtra",
  metros,
  habilidade: "movimento-sem-armadura",
  semArmadura: true,
});
const punho = (dado: string): Efeito => ({
  tipo: "artesMarciais",
  dado,
  habilidade: "artes-marciais",
});

const niveisDoPatrulheiro: Nivel[] = [
  {
    nivel: 1,
    efeitos: [
      ...proficiencias("armaduras-leves armaduras-medias escudos armas-simples armas-marciais"),
      ...daHabilidade("inimigo-favorito", "explorador-natural"),
    ],
    escolhas: [
      pericias(
        3,
        "atletismo furtividade intuicao investigacao lidar-com-animais natureza percepcao sobrevivencia",
      ),
      ...inimigoFavorito(1),
      terrenoFavorito(1),
    ],
  },
  mais(comHabilidades(2), [
    estiloDeLuta("estilo-de-luta", "Estilo de luta", "arquearia defesa duas-armas duelismo"),
  ]),
  mais(comHabilidades(3, "prontidao-primitiva"), [subclasse("Arquétipo de patrulheiro")]),
  comMelhoria(4),
  comHabilidades(5, "ataque-extra"),
  mais(comHabilidades(6), [...inimigoFavorito(6), terrenoFavorito(6)]),
  comHabilidades(7),
  comMelhoria(8, "passo-da-terra"),
  comHabilidades(9),
  mais(comHabilidades(10, "camuflagem"), [terrenoFavorito(10)]),
  comHabilidades(11),
  comMelhoria(12),
  comHabilidades(13),
  mais(comHabilidades(14, "desaparecer"), inimigoFavorito(14)),
  comHabilidades(15),
  comMelhoria(16),
  comHabilidades(17),
  comHabilidades(18, "sentidos-selvagens"),
  comMelhoria(19),
  comHabilidades(20, "matador-de-inimigos"),
];

export const classesMarciais: Classe[] = [
  {
    chave: "guerreiro",
    nome: "Guerreiro",
    resumo: "Mestre de armas e armaduras. Ataca mais que qualquer um.",
    principais: ["forca", "constituicao"],
    dadoDeVida: 10,
    resistencias: ["forca", "constituicao"],
    ouroInicial: { dados: 5, faces: 4, vezes: 10 },
    equipamento: [
      {
        chave: "armadura",
        opcoes: [
          { itens: itens("cota-de-malha") },
          { itens: itens("armadura-de-couro arco-longo flecha:20") },
        ],
      },
      ARMA_E_ESCUDO,
      {
        chave: "arma-extra",
        opcoes: [{ itens: itens("besta-leve virote:20") }, { itens: itens("machadinha:2") }],
      },
      PACOTES,
    ],
    niveis: [
      {
        nivel: 1,
        efeitos: [
          ...proficiencias(
            "armaduras-leves armaduras-medias armaduras-pesadas escudos armas-simples armas-marciais",
          ),
          ...daHabilidade("retomar-o-folego"),
        ],
        escolhas: [
          pericias(
            2,
            "acrobacia atletismo historia intimidacao intuicao lidar-com-animais percepcao sobrevivencia",
          ),
          estiloDeLuta(
            "estilo-de-luta",
            "Estilo de luta",
            "arquearia armas-grandes defesa duas-armas duelismo protecao",
          ),
        ],
      },
      comHabilidades(2, "surto-de-acao"),
      mais(comHabilidades(3), [subclasse("Arquétipo marcial")]),
      comMelhoria(4),
      comHabilidades(5, "ataque-extra-do-guerreiro"),
      comMelhoria(6),
      comHabilidades(7),
      comMelhoria(8),
      comHabilidades(9, "indomavel"),
      comHabilidades(10),
      comHabilidades(11),
      comMelhoria(12),
      comHabilidades(13),
      comMelhoria(14),
      comHabilidades(15),
      comMelhoria(16),
      comHabilidades(17),
      comHabilidades(18),
      comMelhoria(19),
      comHabilidades(20),
    ],
  },
  {
    chave: "monge",
    nome: "Monge",
    resumo: "Luta com o próprio corpo, rápido e sem armadura, guiado pelo chi.",
    principais: ["destreza", "sabedoria"],
    dadoDeVida: 8,
    resistencias: ["forca", "destreza"],
    ouroInicial: { dados: 5, faces: 4, vezes: 1 },
    equipamento: [
      {
        chave: "arma",
        opcoes: [
          { itens: itens("espada-curta") },
          { itens: [], escolher: { categoria: "armas-simples", quantidade: 1 } },
        ],
      },
      PACOTES,
      { chave: "fixo", opcoes: [{ itens: itens("dardo:10") }] },
    ],
    niveis: [
      {
        nivel: 1,
        efeitos: [
          ...proficiencias("armas-simples espada-curta"),
          ...daHabilidade("defesa-sem-armadura-do-monge", "artes-marciais"),
          {
            tipo: "ca",
            base: 10,
            somar: ["destreza", "sabedoria"],
            habilidade: "defesa-sem-armadura-do-monge",
            semEscudo: true,
          },
          punho("1d4"),
        ],
        escolhas: [
          pericias(2, "acrobacia atletismo furtividade historia intuicao religiao"),
          {
            chave: "classe-ferramenta",
            titulo: "Ferramenta de artesão ou instrumento",
            tipo: "ferramenta",
            quantas: 1,
            opcoes: [...ferramentasDeArtesao, ...instrumentos],
          },
        ],
      },
      mais(
        comHabilidades(2, "chi", "rajada-de-golpes", "defesa-paciente", "passo-do-vento", "movimento-sem-armadura"),
        [],
        [maisRapido(3)],
      ),
      mais(comHabilidades(3, "defletir-projeteis"), [subclasse("Tradição monástica")]),
      comMelhoria(4, "queda-lenta"),
      mais(comHabilidades(5, "ataque-extra", "ataque-atordoante"), [], [punho("1d6")]),
      mais(comHabilidades(6, "golpes-de-chi"), [], [maisRapido(1.5)]),
      comHabilidades(7, "evasao", "mente-tranquila"),
      comMelhoria(8),
      comHabilidades(9),
      mais(comHabilidades(10, "pureza-corporal"), [], [maisRapido(1.5)]),
      mais(comHabilidades(11), [], [punho("1d8")]),
      comMelhoria(12),
      comHabilidades(13, "idiomas-do-sol-e-da-lua"),
      mais(
        comHabilidades(14, "alma-de-diamante"),
        [],
        [
          maisRapido(1.5),
          ...(["constituicao", "inteligencia", "sabedoria", "carisma"] as const).map(
            (atributo): Efeito => ({ tipo: "resistencia", atributo, habilidade: "alma-de-diamante" }),
          ),
        ],
      ),
      comHabilidades(15, "corpo-atemporal-do-monge"),
      comMelhoria(16),
      mais(comHabilidades(17), [], [punho("1d10")]),
      mais(comHabilidades(18, "corpo-vazio"), [], [maisRapido(1.5)]),
      comMelhoria(19),
      comHabilidades(20, "auto-aperfeicoamento"),
    ],
  },
  {
    chave: "paladino",
    nome: "Paladino",
    resumo: "Guerreiro sagrado, preso a um juramento. Cura, protege e pune.",
    principais: ["forca", "carisma"],
    dadoDeVida: 10,
    resistencias: ["sabedoria", "carisma"],
    ouroInicial: { dados: 5, faces: 4, vezes: 10 },
    conjuracao: { atributo: "carisma", prepara: true, metade: true, foco: "simbolos-sagrados" },
    equipamento: [
      ARMA_E_ESCUDO,
      {
        chave: "arma-extra",
        opcoes: [
          { itens: itens("azagaia:5") },
          { itens: [], escolher: { categoria: "armas-simples-corpo", quantidade: 1 } },
        ],
      },
      {
        chave: "pacote",
        opcoes: [{ itens: itens("pacote-de-sacerdote") }, { itens: itens("pacote-de-aventureiro") }],
      },
      { chave: "fixo", opcoes: [{ itens: itens("cota-de-malha simbolo-sagrado") }] },
    ],
    niveis: [
      {
        nivel: 1,
        efeitos: [
          ...proficiencias(
            "armaduras-leves armaduras-medias armaduras-pesadas escudos armas-simples armas-marciais",
          ),
          ...daHabilidade("sentido-divino", "cura-pelas-maos"),
        ],
        escolhas: [pericias(2, "atletismo intimidacao intuicao medicina persuasao religiao")],
      },
      mais(comHabilidades(2, "destruicao-divina"), [
        estiloDeLuta("estilo-de-luta", "Estilo de luta", "armas-grandes defesa duelismo protecao"),
      ]),
      mais(comHabilidades(3, "saude-divina"), [subclasse("Juramento sagrado")]),
      comMelhoria(4),
      comHabilidades(5, "ataque-extra"),
      mais(
        comHabilidades(6, "aura-de-protecao"),
        [],
        [{ tipo: "somaNasResistencias", atributo: "carisma", habilidade: "aura-de-protecao" }],
      ),
      comHabilidades(7),
      comMelhoria(8),
      comHabilidades(9),
      comHabilidades(10, "aura-de-coragem"),
      comHabilidades(11, "destruicao-divina-aprimorada"),
      comMelhoria(12),
      comHabilidades(13),
      comHabilidades(14, "toque-purificador"),
      comHabilidades(15),
      comMelhoria(16),
      comHabilidades(17),
      comHabilidades(18),
      comMelhoria(19),
      comHabilidades(20),
    ].map(comMeiosEspacos),
  },
  {
    chave: "patrulheiro",
    nome: "Patrulheiro",
    resumo: "Caçador das terras selvagens, com arco, faro e um pouco de magia.",
    principais: ["destreza", "sabedoria"],
    dadoDeVida: 10,
    resistencias: ["forca", "destreza"],
    ouroInicial: { dados: 5, faces: 4, vezes: 10 },
    // Não usa foco: só a bolsa de componentes.
    conjuracao: { atributo: "sabedoria", prepara: false },
    equipamento: [
      {
        chave: "armadura",
        opcoes: [{ itens: itens("armadura-de-escamas") }, { itens: itens("armadura-de-couro") }],
      },
      {
        chave: "arma",
        opcoes: [
          { itens: itens("espada-curta:2") },
          { itens: [], escolher: { categoria: "armas-simples-corpo", quantidade: 2 } },
        ],
      },
      PACOTES,
      { chave: "fixo", opcoes: [{ itens: itens("arco-longo aljava flecha:20") }] },
    ],
    niveis: comMagiasConhecidas(
      "patrulheiro",
      [0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11],
      niveisDoPatrulheiro.map(comMeiosEspacos),
    ),
  },
];

const MAGIAS_DA_DEVOCAO: Record<number, string> = {
  3: "protecao-contra-o-bem-e-mal santuario",
  5: "restauracao-menor zona-da-verdade",
  9: "sinal-de-esperanca dissipar-magia",
  13: "movimentacao-livre guardiao-da-fe",
  17: "comunhao coluna-de-chamas",
};
const daDevocao = (nivel: number, ...habilidades: string[]) =>
  mais(comHabilidades(nivel, ...habilidades), [], sempreProntas(MAGIAS_DA_DEVOCAO, nivel));

/** O caçador escolhe uma habilidade entre algumas. */
const deCacador = (nivel: number, titulo: string, opcoes: string): Nivel => ({
  nivel,
  efeitos: [],
  escolhas: [
    {
      chave: `cacador-${nivel}`,
      titulo,
      tipo: "opcao",
      quantas: 1,
      daHabilidade: true,
      opcoes: opcoes.split(" "),
    },
  ],
});

export const subclassesMarciais: Subclasse[] = [
  {
    chave: "campeao",
    nome: "Campeão",
    resumo: "Força física pura: acerta críticos com mais facilidade.",
    classe: "guerreiro",
    niveis: [
      comHabilidades(3, "critico-aprimorado"),
      mais(
        comHabilidades(7, "atleta-extraordinario"),
        [],
        [
          {
            tipo: "meiaProficiencia",
            habilidade: "atleta-extraordinario",
            atributos: ["forca", "destreza", "constituicao"],
            paraCima: true,
          },
        ],
      ),
      mais(comHabilidades(10), [
        estiloDeLuta(
          "estilo-de-luta-10",
          "Mais um estilo de luta",
          "arquearia armas-grandes defesa duas-armas duelismo protecao",
        ),
      ]),
      comHabilidades(18, "sobrevivente"),
    ],
  },
  {
    chave: "caminho-da-mao-aberta",
    nome: "Caminho da Mão Aberta",
    resumo: "Derruba, empurra e desnorteia com as mãos nuas.",
    classe: "monge",
    niveis: [
      comHabilidades(3, "tecnica-da-mao-aberta"),
      comHabilidades(6, "integridade-corporal"),
      comHabilidades(11, "tranquilidade"),
      comHabilidades(17, "palma-vibrante"),
    ],
  },
  {
    chave: "juramento-de-devocao",
    nome: "Juramento de Devoção",
    resumo: "O cavaleiro da honra, da verdade e da justiça.",
    classe: "paladino",
    niveis: [
      daDevocao(3, "canalizar-divindade-do-paladino", "arma-sagrada", "expulsar-o-profano"),
      daDevocao(5),
      comHabilidades(7, "aura-de-devocao"),
      daDevocao(9),
      daDevocao(13),
      comHabilidades(15, "pureza-de-espirito"),
      daDevocao(17),
      comHabilidades(20, "halo-sagrado"),
    ],
  },
  {
    chave: "cacador",
    nome: "Caçador",
    resumo: "Técnicas para enfrentar hordas, gigantes e feras.",
    classe: "patrulheiro",
    niveis: [
      deCacador(3, "Presa do caçador", "assassino-de-colossos destruidor-de-hordas matador-de-gigantes"),
      deCacador(7, "Táticas defensivas", "defesa-contra-multiplos-ataques escapar-da-horda vontade-de-aco"),
      deCacador(11, "Ataque múltiplo", "ataque-giratorio saraivada"),
      deCacador(15, "Defesa superior", "esquiva-sobrenatural evasao manter-se-contra-a-mare"),
    ],
  },
];
