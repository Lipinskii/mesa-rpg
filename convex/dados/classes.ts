import type { ObjectType } from "convex/values";
import type { Efeito, Escolha, Nivel, camposDaClasse } from "./tipos";

type Classe = { chave: string; nome: string; resumo: string } & ObjectType<typeof camposDaClasse>;
type Subclasse = {
  chave: string;
  nome: string;
  resumo: string;
  classe: string;
  niveis: Nivel[];
};

/** Um nível que só dá habilidades. */
const comHabilidades = (nivel: number, ...habilidades: string[]): Nivel => ({
  nivel,
  efeitos: habilidades.map((habilidade): Efeito => ({ tipo: "habilidade", habilidade })),
  escolhas: [],
});

const melhoria = (nivel: number): Escolha => ({
  chave: `melhoria-${nivel}`,
  titulo: "Atributo ou talento",
  tipo: "melhoria",
  quantas: 2,
});

/** O nível de aumentar atributos, com o que mais ele der. */
const comMelhoria = (nivel: number, ...habilidades: string[]): Nivel => ({
  ...comHabilidades(nivel, ...habilidades),
  escolhas: [melhoria(nivel)],
});

/** Espaços de magia de quem conjura desde o nível 1, do 4º nível em diante. */
const ESPACOS: Record<number, number[]> = {
  4: [4, 3],
  5: [4, 3, 2],
  6: [4, 3, 3],
  7: [4, 3, 3, 1],
  8: [4, 3, 3, 2],
  9: [4, 3, 3, 3, 1],
  10: [4, 3, 3, 3, 2],
  11: [4, 3, 3, 3, 2, 1],
  12: [4, 3, 3, 3, 2, 1],
  13: [4, 3, 3, 3, 2, 1, 1],
  14: [4, 3, 3, 3, 2, 1, 1],
  15: [4, 3, 3, 3, 2, 1, 1, 1],
  16: [4, 3, 3, 3, 2, 1, 1, 1],
  17: [4, 3, 3, 3, 2, 1, 1, 1, 1],
  18: [4, 3, 3, 3, 3, 1, 1, 1, 1],
  19: [4, 3, 3, 3, 3, 2, 1, 1, 1],
  20: [4, 3, 3, 3, 3, 2, 2, 1, 1],
};

const comEspacos = (nivel: Nivel): Nivel => ({ ...nivel, espacos: ESPACOS[nivel.nivel] });

const truqueDeDruida = (nivel: number): Escolha => ({
  chave: `classe-truque-${nivel}`,
  titulo: `Mais um truque de druida (nível ${nivel})`,
  tipo: "truque",
  quantas: 1,
  classe: "druida",
});

export const classes: Classe[] = [
  {
    chave: "ladino",
    nome: "Ladino",
    resumo: "Furtivo e preciso. Vive de perícias e do golpe certo na hora certa.",
    dadoDeVida: 8,
    resistencias: ["destreza", "inteligencia"],
    ouroInicial: { dados: 4, faces: 4, vezes: 10 },
    equipamento: [
      {
        chave: "arma",
        opcoes: [
          { itens: [{ item: "rapieira", quantidade: 1 }] },
          { itens: [{ item: "espada-curta", quantidade: 1 }] },
        ],
      },
      {
        chave: "segunda-arma",
        opcoes: [
          { itens: [{ item: "arco-curto", quantidade: 1 }, { item: "aljava", quantidade: 1 }, { item: "flecha", quantidade: 20 }] },
          { itens: [{ item: "espada-curta", quantidade: 1 }] },
        ],
      },
      {
        chave: "pacote",
        opcoes: [
          { itens: [{ item: "pacote-de-assaltante", quantidade: 1 }] },
          { itens: [{ item: "pacote-de-explorador-de-masmorras", quantidade: 1 }] },
          { itens: [{ item: "pacote-de-aventureiro", quantidade: 1 }] },
        ],
      },
      {
        chave: "fixo",
        opcoes: [
          { itens: [{ item: "armadura-de-couro", quantidade: 1 }, { item: "adaga", quantidade: 2 }, { item: "ferramentas-de-ladrao", quantidade: 1 }] },
        ],
      },
    ],
    niveis: [
      {
        nivel: 1,
        efeitos: [
          { tipo: "proficiencia", em: "armaduras-leves" },
          { tipo: "proficiencia", em: "armas-simples" },
          { tipo: "proficiencia", em: "besta-de-mao" },
          { tipo: "proficiencia", em: "espada-curta" },
          { tipo: "proficiencia", em: "espada-longa" },
          { tipo: "proficiencia", em: "rapieira" },
          { tipo: "proficiencia", em: "ferramentas-de-ladrao" },
          { tipo: "habilidade", habilidade: "ataque-furtivo" },
          { tipo: "habilidade", habilidade: "giria-de-ladrao" },
        ],
        escolhas: [
          {
            chave: "classe-pericias",
            titulo: "Perícias da classe",
            tipo: "pericia",
            quantas: 4,
            opcoes: [
              "acrobacia", "atletismo", "atuacao", "enganacao", "furtividade", "intimidacao",
              "intuicao", "investigacao", "percepcao", "persuasao", "prestidigitacao",
            ],
          },
          {
            chave: "ladino-especializacao",
            titulo: "Especialização: dobro da proficiência",
            tipo: "especializacao",
            quantas: 2,
          },
        ],
      },
      {
        nivel: 2,
        efeitos: [{ tipo: "habilidade", habilidade: "acao-ardilosa" }],
        escolhas: [],
      },
      {
        nivel: 3,
        efeitos: [],
        escolhas: [
          { chave: "subclasse", titulo: "Arquétipo de ladino", tipo: "subclasse", quantas: 1 },
        ],
      },
      comMelhoria(4),
      comHabilidades(5, "esquiva-sobrenatural"),
      {
        nivel: 6,
        efeitos: [],
        escolhas: [
          {
            chave: "ladino-especializacao-6",
            titulo: "Mais especialização: dobro da proficiência",
            tipo: "especializacao",
            quantas: 2,
          },
        ],
      },
      comHabilidades(7, "evasao"),
      comMelhoria(8),
      comHabilidades(9),
      comMelhoria(10),
      comHabilidades(11, "talento-confiavel"),
      comMelhoria(12),
      comHabilidades(13),
      comHabilidades(14, "sentido-cego"),
      {
        nivel: 15,
        efeitos: [
          { tipo: "habilidade", habilidade: "mente-escorregadia" },
          { tipo: "resistencia", atributo: "sabedoria", habilidade: "mente-escorregadia" },
        ],
        escolhas: [],
      },
      comMelhoria(16),
      comHabilidades(17),
      comHabilidades(18, "elusivo"),
      comMelhoria(19),
      comHabilidades(20, "golpe-de-sorte"),
    ],
  },
  {
    chave: "druida",
    nome: "Druida",
    resumo: "Conjura a magia da natureza e se transforma em animais.",
    dadoDeVida: 8,
    resistencias: ["inteligencia", "sabedoria"],
    ouroInicial: { dados: 2, faces: 4, vezes: 10 },
    conjuracao: { atributo: "sabedoria", prepara: true },
    equipamento: [
      {
        chave: "escudo-ou-arma",
        opcoes: [
          { itens: [{ item: "escudo", quantidade: 1 }] },
          { itens: [], escolher: { categoria: "armas-simples", quantidade: 1 } },
        ],
      },
      {
        chave: "arma",
        opcoes: [
          { itens: [{ item: "cimitarra", quantidade: 1 }] },
          { itens: [], escolher: { categoria: "armas-simples-corpo", quantidade: 1 } },
        ],
      },
      {
        chave: "fixo",
        opcoes: [
          { itens: [{ item: "armadura-de-couro", quantidade: 1 }, { item: "pacote-de-aventureiro", quantidade: 1 }], escolher: { categoria: "focos-druidicos", quantidade: 1 } },
        ],
      },
    ],
    niveis: [
      {
        nivel: 1,
        espacos: [2],
        efeitos: [
          { tipo: "proficiencia", em: "armaduras-leves" },
          { tipo: "proficiencia", em: "armaduras-medias" },
          { tipo: "proficiencia", em: "escudos" },
          { tipo: "proficiencia", em: "adaga" },
          { tipo: "proficiencia", em: "azagaia" },
          { tipo: "proficiencia", em: "bordao" },
          { tipo: "proficiencia", em: "cimitarra" },
          { tipo: "proficiencia", em: "clava" },
          { tipo: "proficiencia", em: "dardo" },
          { tipo: "proficiencia", em: "foice-curta" },
          { tipo: "proficiencia", em: "funda" },
          { tipo: "proficiencia", em: "lanca" },
          { tipo: "proficiencia", em: "maca" },
          { tipo: "proficiencia", em: "kit-de-herbalismo" },
          { tipo: "habilidade", habilidade: "druidico" },
          {
            tipo: "texto",
            nome: "Sem metal",
            texto: "Druidas não usam armadura nem escudo de metal.",
          },
        ],
        escolhas: [
          {
            chave: "classe-pericias",
            titulo: "Perícias da classe",
            tipo: "pericia",
            quantas: 2,
            opcoes: [
              "arcanismo", "intuicao", "lidar-com-animais", "medicina",
              "natureza", "percepcao", "religiao", "sobrevivencia",
            ],
          },
          {
            chave: "classe-truques",
            titulo: "Truques de druida",
            tipo: "truque",
            quantas: 2,
            classe: "druida",
          },
        ],
      },
      {
        nivel: 2,
        espacos: [3],
        efeitos: [{ tipo: "habilidade", habilidade: "forma-selvagem" }],
        escolhas: [
          { chave: "subclasse", titulo: "Círculo druídico", tipo: "subclasse", quantas: 1 },
        ],
      },
      { nivel: 3, espacos: [4, 2], efeitos: [], escolhas: [] },
      comEspacos({ nivel: 4, efeitos: [], escolhas: [melhoria(4), truqueDeDruida(4)] }),
      comEspacos(comHabilidades(5)),
      comEspacos(comHabilidades(6)),
      comEspacos(comHabilidades(7)),
      comEspacos(comMelhoria(8)),
      comEspacos(comHabilidades(9)),
      comEspacos({ nivel: 10, efeitos: [], escolhas: [truqueDeDruida(10)] }),
      comEspacos(comHabilidades(11)),
      comEspacos(comMelhoria(12)),
      comEspacos(comHabilidades(13)),
      comEspacos(comHabilidades(14)),
      comEspacos(comHabilidades(15)),
      comEspacos(comMelhoria(16)),
      comEspacos(comHabilidades(17)),
      comEspacos(comHabilidades(18, "corpo-atemporal", "magias-na-forma-selvagem")),
      comEspacos(comMelhoria(19)),
      comEspacos(comHabilidades(20, "arquidruida")),
    ],
  },
  {
    chave: "barbaro",
    nome: "Bárbaro",
    resumo: "Aguenta pancada e bate forte, movido pela fúria.",
    dadoDeVida: 12,
    resistencias: ["forca", "constituicao"],
    ouroInicial: { dados: 2, faces: 4, vezes: 10 },
    equipamento: [
      {
        chave: "arma",
        opcoes: [
          { itens: [{ item: "machado-grande", quantidade: 1 }] },
          { itens: [], escolher: { categoria: "armas-marciais-corpo", quantidade: 1 } },
        ],
      },
      {
        chave: "segunda-arma",
        opcoes: [
          { itens: [{ item: "machadinha", quantidade: 2 }] },
          { itens: [], escolher: { categoria: "armas-simples", quantidade: 1 } },
        ],
      },
      {
        chave: "fixo",
        opcoes: [
          { itens: [{ item: "pacote-de-aventureiro", quantidade: 1 }, { item: "azagaia", quantidade: 4 }] },
        ],
      },
    ],
    niveis: [
      {
        nivel: 1,
        efeitos: [
          { tipo: "proficiencia", em: "armaduras-leves" },
          { tipo: "proficiencia", em: "armaduras-medias" },
          { tipo: "proficiencia", em: "escudos" },
          { tipo: "proficiencia", em: "armas-simples" },
          { tipo: "proficiencia", em: "armas-marciais" },
          { tipo: "habilidade", habilidade: "furia" },
          { tipo: "habilidade", habilidade: "defesa-sem-armadura" },
          {
            tipo: "ca",
            base: 10,
            somar: ["destreza", "constituicao"],
            habilidade: "defesa-sem-armadura",
          },
        ],
        escolhas: [
          {
            chave: "classe-pericias",
            titulo: "Perícias da classe",
            tipo: "pericia",
            quantas: 2,
            opcoes: [
              "atletismo", "intimidacao", "lidar-com-animais",
              "natureza", "percepcao", "sobrevivencia",
            ],
          },
        ],
      },
      {
        nivel: 2,
        efeitos: [
          { tipo: "habilidade", habilidade: "ataque-descuidado" },
          { tipo: "habilidade", habilidade: "sentido-de-perigo" },
        ],
        escolhas: [],
      },
      {
        nivel: 3,
        efeitos: [],
        escolhas: [
          { chave: "subclasse", titulo: "Caminho primitivo", tipo: "subclasse", quantas: 1 },
        ],
      },
      comMelhoria(4),
      {
        nivel: 5,
        efeitos: [
          { tipo: "habilidade", habilidade: "ataque-extra" },
          { tipo: "habilidade", habilidade: "movimento-rapido" },
          { tipo: "deslocamentoExtra", metros: 3, habilidade: "movimento-rapido" },
        ],
        escolhas: [],
      },
      comHabilidades(6),
      comHabilidades(7, "instinto-selvagem"),
      comMelhoria(8),
      comHabilidades(9, "critico-brutal"),
      comHabilidades(10),
      comHabilidades(11, "furia-implacavel"),
      comMelhoria(12),
      comHabilidades(13),
      comHabilidades(14),
      comHabilidades(15, "furia-persistente"),
      comMelhoria(16),
      comHabilidades(17),
      comHabilidades(18, "forca-indomavel"),
      comMelhoria(19),
      {
        nivel: 20,
        efeitos: [
          { tipo: "habilidade", habilidade: "campeao-primitivo" },
          { tipo: "atributo", atributo: "forca", bonus: 4, maximo: 24 },
          { tipo: "atributo", atributo: "constituicao", bonus: 4, maximo: 24 },
        ],
        escolhas: [],
      },
    ],
  },
];

/** As duas magias que o terreno dá em cada um dos níveis 5, 7 e 9. */
const magiasDoTerreno = (...porNivel: [string, string, string]): Efeito[] =>
  porNivel.flatMap((chaves, i) =>
    chaves.split(" ").map((magia): Efeito => ({ tipo: "magia", magia, nivel: 5 + i * 2 })),
  );

export const subclasses: Subclasse[] = [
  {
    chave: "ladrao",
    nome: "Ladrão",
    resumo: "Mãos leves, escalada e truques rápidos.",
    classe: "ladino",
    niveis: [
      {
        nivel: 3,
        efeitos: [
          { tipo: "habilidade", habilidade: "maos-rapidas" },
          { tipo: "habilidade", habilidade: "andarilho-de-telhados" },
        ],
        escolhas: [],
      },
      comHabilidades(9, "furtividade-suprema"),
      comHabilidades(13, "usar-objeto-magico"),
      comHabilidades(17, "reflexos-de-ladrao"),
    ],
  },
  {
    chave: "circulo-da-terra",
    nome: "Círculo da Terra",
    resumo: "Druida ligado a um tipo de terreno, com mais magia no dia.",
    classe: "druida",
    niveis: [
      {
        nivel: 2,
        efeitos: [{ tipo: "habilidade", habilidade: "recuperacao-natural" }],
        escolhas: [
          {
            chave: "subclasse-truque",
            titulo: "Truque extra de druida",
            tipo: "truque",
            quantas: 1,
            classe: "druida",
          },
        ],
      },
      {
        nivel: 3,
        efeitos: [],
        escolhas: [
          {
            chave: "circulo-terreno",
            titulo: "Terreno do círculo",
            tipo: "opcao",
            quantas: 1,
            opcoes: ["artico", "costa", "deserto", "floresta", "montanha", "pantano", "pradaria"],
            efeitosPorOpcao: {
              artico: [
                { tipo: "magia", magia: "imobilizar-pessoa" },
                { tipo: "magia", magia: "crescer-espinhos" },
                ...magiasDoTerreno("nevasca lentidao", "movimentacao-livre tempestade-de-gelo", "comunhao-com-a-natureza cone-de-frio"),
              ],
              costa: [
                { tipo: "magia", magia: "reflexos" },
                { tipo: "magia", magia: "passo-nebuloso" },
                ...magiasDoTerreno("respirar-na-agua andar-sobre-a-agua", "controlar-a-agua movimentacao-livre", "conjurar-elemental videncia"),
              ],
              deserto: [
                { tipo: "magia", magia: "nublar" },
                { tipo: "magia", magia: "silencio" },
                ...magiasDoTerreno("criar-comida-e-agua protecao-contra-energia", "malogro terreno-alucinogeno", "praga-de-insetos muralha-de-pedra"),
              ],
              floresta: [
                { tipo: "magia", magia: "pele-de-arvore" },
                { tipo: "magia", magia: "patas-de-aranha" },
                ...magiasDoTerreno("convocar-relampagos crescer-plantas", "adivinhacao movimentacao-livre", "comunhao-com-a-natureza passo-arboreo"),
              ],
              montanha: [
                { tipo: "magia", magia: "patas-de-aranha" },
                { tipo: "magia", magia: "crescer-espinhos" },
                ...magiasDoTerreno("relampago fundir-se-as-rochas", "moldar-rochas pele-de-pedra", "criar-passagem muralha-de-pedra"),
              ],
              pantano: [
                { tipo: "magia", magia: "escuridao" },
                { tipo: "magia", magia: "flecha-acida" },
                ...magiasDoTerreno("andar-sobre-a-agua nevoa-fetida", "movimentacao-livre localizar-criatura", "praga-de-insetos videncia"),
              ],
              pradaria: [
                { tipo: "magia", magia: "invisibilidade" },
                { tipo: "magia", magia: "passos-sem-pegadas" },
                ...magiasDoTerreno("luz-do-dia velocidade", "adivinhacao movimentacao-livre", "sonho praga-de-insetos"),
              ],
            },
          },
        ],
      },
      comHabilidades(6, "passo-da-terra"),
      comHabilidades(10, "protecao-da-natureza"),
      comHabilidades(14, "santuario-da-natureza"),
    ],
  },
  {
    chave: "caminho-do-furioso",
    nome: "Caminho do Furioso",
    resumo: "Leva a fúria ao limite, com mais ataques e um preço depois.",
    classe: "barbaro",
    niveis: [
      { nivel: 3, efeitos: [{ tipo: "habilidade", habilidade: "frenesi" }], escolhas: [] },
      comHabilidades(6, "furia-irracional"),
      comHabilidades(10, "presenca-intimidante"),
      comHabilidades(14, "retaliacao"),
    ],
  },
];
