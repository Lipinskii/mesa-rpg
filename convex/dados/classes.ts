import type { ObjectType } from "convex/values";
import type { Nivel, camposDaClasse } from "./tipos";

type Classe = { chave: string; nome: string; resumo: string } & ObjectType<typeof camposDaClasse>;
type Subclasse = {
  chave: string;
  nome: string;
  resumo: string;
  classe: string;
  niveis: Nivel[];
};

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
    ],
  },
];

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
              ],
              costa: [
                { tipo: "magia", magia: "reflexos" },
                { tipo: "magia", magia: "passo-nebuloso" },
              ],
              deserto: [
                { tipo: "magia", magia: "nublar" },
                { tipo: "magia", magia: "silencio" },
              ],
              floresta: [
                { tipo: "magia", magia: "pele-de-arvore" },
                { tipo: "magia", magia: "patas-de-aranha" },
              ],
              montanha: [
                { tipo: "magia", magia: "patas-de-aranha" },
                { tipo: "magia", magia: "crescer-espinhos" },
              ],
              pantano: [
                { tipo: "magia", magia: "escuridao" },
                { tipo: "magia", magia: "flecha-acida" },
              ],
              pradaria: [
                { tipo: "magia", magia: "invisibilidade" },
                { tipo: "magia", magia: "passos-sem-pegadas" },
              ],
            },
          },
        ],
      },
    ],
  },
  {
    chave: "caminho-do-furioso",
    nome: "Caminho do Furioso",
    resumo: "Leva a fúria ao limite, com mais ataques e um preço depois.",
    classe: "barbaro",
    niveis: [
      { nivel: 3, efeitos: [{ tipo: "habilidade", habilidade: "frenesi" }], escolhas: [] },
    ],
  },
];
