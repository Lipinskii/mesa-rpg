import { pericias } from "./pericias";
import type { Efeito, Escolha } from "./tipos";

type Raca = {
  chave: string;
  nome: string;
  resumo: string;
  racaMae?: string;
  efeitos: Efeito[];
  escolhas: Escolha[];
};

/** O dragão define o tipo de dano, a forma do sopro e como se resiste a ele. */
const linhagem = (dano: string, forma: string): Efeito[] => [
  { tipo: "texto", nome: "Forma do sopro", texto: `${forma}. Dano ${dano}.` },
  { tipo: "texto", nome: "Resistência dracônica", texto: `Sofre metade do dano ${dano}.` },
];
const LINHA = "Linha de 9 m por 1,5 m, e o alvo resiste com Destreza";
const CONE = "Cone de 4,5 m, e o alvo resiste com Destreza";
const CONE_FRIO = "Cone de 4,5 m, e o alvo resiste com Constituição";
const linhagens = {
  "dragao-azul": linhagem("elétrico", LINHA),
  "dragao-branco": linhagem("de frio", CONE_FRIO),
  "dragao-de-bronze": linhagem("elétrico", LINHA),
  "dragao-de-cobre": linhagem("de ácido", LINHA),
  "dragao-dourado": linhagem("de fogo", CONE),
  "dragao-de-latao": linhagem("de fogo", LINHA),
  "dragao-negro": linhagem("de ácido", LINHA),
  "dragao-prateado": linhagem("de frio", CONE_FRIO),
  "dragao-verde": linhagem("de veneno", CONE_FRIO),
  "dragao-vermelho": linhagem("de fogo", CONE),
};
const ancestralDoDraconato: Escolha = {
  chave: "raca-draconato",
  titulo: "Ancestral dracônico",
  tipo: "opcao",
  quantas: 1,
  opcoes: Object.keys(linhagens),
  efeitosPorOpcao: linhagens,
};

export const racas: Raca[] = [
  {
    chave: "humano",
    nome: "Humano",
    resumo: "Versátil: melhora um pouco em tudo.",
    efeitos: [
      { tipo: "atributo", atributo: "forca", bonus: 1 },
      { tipo: "atributo", atributo: "destreza", bonus: 1 },
      { tipo: "atributo", atributo: "constituicao", bonus: 1 },
      { tipo: "atributo", atributo: "inteligencia", bonus: 1 },
      { tipo: "atributo", atributo: "sabedoria", bonus: 1 },
      { tipo: "atributo", atributo: "carisma", bonus: 1 },
      { tipo: "deslocamento", metros: 9 },
      { tipo: "idioma", idioma: "Comum" },
    ],
    escolhas: [
      { chave: "raca-idioma", titulo: "Idioma extra", tipo: "idioma", quantas: 1 },
    ],
  },
  
  {
    chave: "halfling",
    nome: "Halfling",
    resumo: "Pequeno, ágil e com sorte.",
    efeitos: [
      { tipo: "atributo", atributo: "destreza", bonus: 2 },
      { tipo: "deslocamento", metros: 7.5 },
      { tipo: "idioma", idioma: "Comum" },
      { tipo: "idioma", idioma: "Halfling" },
      {
        tipo: "texto",
        nome: "Sortudo",
        texto: "Se tirar 1 no d20 em um ataque, teste ou resistência, role de novo e fique com o novo resultado.",
      },
      {
        tipo: "texto",
        nome: "Corajoso",
        texto: "Vantagem nos testes de resistência para não ficar amedrontado.",
      },
      {
        tipo: "texto",
        nome: "Agilidade halfling",
        texto: "Pode passar pelo espaço de uma criatura maior que você.",
      },
    ],
    escolhas: [],
  },
  {
    chave: "halfling-pes-leves",
    nome: "Halfling pés-leves",
    resumo: "Simpático e bom em se esconder.",
    racaMae: "halfling",
    efeitos: [
      { tipo: "atributo", atributo: "carisma", bonus: 1 },
      {
        tipo: "texto",
        nome: "Furtividade natural",
        texto: "Pode tentar se esconder atrás de uma criatura maior que você.",
      },
    ],
    escolhas: [],
  },
  {
    chave: "elfo",
    nome: "Elfo",
    resumo: "Gracioso, atento e de vida longa.",
    efeitos: [
      { tipo: "atributo", atributo: "destreza", bonus: 2 },
      { tipo: "deslocamento", metros: 9 },
      { tipo: "idioma", idioma: "Comum" },
      { tipo: "idioma", idioma: "Élfico" },
      { tipo: "proficiencia", em: "percepcao" },
      {
        tipo: "texto",
        nome: "Visão no escuro",
        texto: "Enxerga até 18 m na penumbra como se fosse luz plena, e no escuro como se fosse penumbra, sem cores.",
      },
      {
        tipo: "texto",
        nome: "Ancestral feérico",
        texto: "Vantagem para resistir a ser enfeitiçado, e magia não faz você dormir.",
      },
      {
        tipo: "texto",
        nome: "Transe",
        texto: "Medita por 4 horas em vez de dormir 8.",
      },
    ],
    escolhas: [],
  },
  {
    chave: "alto-elfo",
    nome: "Alto elfo",
    resumo: "Estudioso, sabe um truque de mago.",
    racaMae: "elfo",
    efeitos: [
      { tipo: "atributo", atributo: "inteligencia", bonus: 1 },
      { tipo: "proficiencia", em: "espada-curta" },
      { tipo: "proficiencia", em: "espada-longa" },
      { tipo: "proficiencia", em: "arco-curto" },
      { tipo: "proficiencia", em: "arco-longo" },
    ],
    escolhas: [
      { chave: "raca-truque", titulo: "Truque de mago", tipo: "truque", quantas: 1, classe: "mago" },
      { chave: "raca-idioma", titulo: "Idioma extra", tipo: "idioma", quantas: 1 },
    ],
  },
  {
    chave: "anao",
    nome: "Anão",
    resumo: "Baixo e robusto.",
    efeitos: [
        { tipo: "atributo", atributo: "constituicao", bonus: 2 },
        { tipo: "deslocamento", metros: 7.5 },
        { tipo: "idioma", idioma: "Comum" },
        { tipo: "idioma", idioma: "Anão" },
        { tipo: "proficiencia", em: "machado-de-batalha" },
        { tipo: "proficiencia", em: "machadinha" },
        { tipo: "proficiencia", em: "martelo-leve" },
        { tipo: "proficiencia", em: "martelo-de-guerra" },
        {
            tipo: "texto",
            nome: "Visão no escuro",
            texto: "Enxerga até 18 m na penumbra como se fosse luz plena, e no escuro como se fosse penumbra, sem cores.",
        },
        {
            tipo: "texto",
            nome: "Resiliência anã",
            texto: "Vantagem para resistir veneno e resistência a dano de veneno.",
        },
        {
            tipo: "texto",
            nome: "Conhecimento de pedras",
            texto: "Dobro da proficiência em História sobre trabalhos em pedra.",
        },
        {
            tipo: "texto",
            nome: "Passo firme",
            texto: "Armadura pesada não diminui o deslocamento.",
        },
    ],
    escolhas: [
        {
            chave: "raca-ferramenta",
            titulo: "Ferramenta de artesão",
            tipo: "ferramenta",
            quantas: 1,
            opcoes: ["ferramentas-de-ferreiro", "ferramentas-de-cervejeiro", "ferramentas-de-pedreiro"],
        },
    ],
  },
  {
    chave: "anao-da-colina",
    nome: "Anão da colina",
    resumo: "Sábio e mais resistente ainda.",
    racaMae: "anao",
    efeitos: [
        { tipo: "atributo", atributo: "sabedoria", bonus: 1 },
        { tipo: "pvPorNivel", bonus: 1 },
    ],
    escolhas: [],
  },
  {
    chave: "draconato",
    nome: "Draconato",
    resumo: "Orgulhoso descendente de dragões, com um sopro de energia.",
    efeitos: [
      { tipo: "atributo", atributo: "forca", bonus: 2 },
      { tipo: "atributo", atributo: "carisma", bonus: 1 },
      { tipo: "deslocamento", metros: 9 },
      { tipo: "idioma", idioma: "Comum" },
      { tipo: "idioma", idioma: "Dracônico" },
      { tipo: "habilidade", habilidade: "sopro-de-dragao" },
    ],
    escolhas: [
      ancestralDoDraconato,
    ],
  },
  {
    chave: "gnomo",
    nome: "Gnomo",
    resumo: "Pequeno, curioso e muito inteligente.",
    efeitos: [
      { tipo: "atributo", atributo: "inteligencia", bonus: 2 },
      { tipo: "deslocamento", metros: 7.5 },
      { tipo: "idioma", idioma: "Comum" },
      { tipo: "idioma", idioma: "Gnômico" },
      {
        tipo: "texto",
        nome: "Visão no escuro",
        texto: "Enxerga até 18 m na penumbra como se fosse luz plena, e no escuro como se fosse penumbra, sem cores.",
      },
      {
        tipo: "texto",
        nome: "Esperteza gnômica",
        texto: "Vantagem para resistir a magias que testam Inteligência, Sabedoria ou Carisma.",
      },
    ],
    escolhas: [],
  },
  {
    chave: "gnomo-das-rochas",
    nome: "Gnomo das rochas",
    resumo: "Inventor nato e mais resistente.",
    racaMae: "gnomo",
    efeitos: [
      { tipo: "atributo", atributo: "constituicao", bonus: 1 },
      { tipo: "proficiencia", em: "ferramentas-de-funileiro" },
      {
        tipo: "texto",
        nome: "Conhecimento de artífice",
        texto: "Dobro da proficiência em História sobre itens mágicos, objetos alquímicos e engenhocas.",
      },
      {
        tipo: "texto",
        nome: "Engenhoqueiro",
        texto: "Com 1 hora e 10 PO, monta um aparelho Miúdo com CA 5 e 1 PV: um brinquedo, um isqueiro ou uma caixa de música. Dura 24 horas, e dá para ter até três.",
      },
    ],
    escolhas: [],
  },
  {
    chave: "meio-elfo",
    nome: "Meio-elfo",
    resumo: "Entre dois mundos: carismático e bom em muita coisa.",
    efeitos: [
      { tipo: "atributo", atributo: "carisma", bonus: 2 },
      { tipo: "deslocamento", metros: 9 },
      { tipo: "idioma", idioma: "Comum" },
      { tipo: "idioma", idioma: "Élfico" },
      {
        tipo: "texto",
        nome: "Visão no escuro",
        texto: "Enxerga até 18 m na penumbra como se fosse luz plena, e no escuro como se fosse penumbra, sem cores.",
      },
      {
        tipo: "texto",
        nome: "Ancestral feérico",
        texto: "Vantagem para resistir a ser enfeitiçado, e magia não faz você dormir.",
      },
    ],
    escolhas: [
      {
        chave: "raca-atributos",
        titulo: "Mais 1 em dois atributos",
        tipo: "opcao",
        quantas: 2,
        opcoes: ["forca", "destreza", "constituicao", "inteligencia", "sabedoria"],
        efeitosPorOpcao: {
          forca: [{ tipo: "atributo", atributo: "forca", bonus: 1 }],
          destreza: [{ tipo: "atributo", atributo: "destreza", bonus: 1 }],
          constituicao: [{ tipo: "atributo", atributo: "constituicao", bonus: 1 }],
          inteligencia: [{ tipo: "atributo", atributo: "inteligencia", bonus: 1 }],
          sabedoria: [{ tipo: "atributo", atributo: "sabedoria", bonus: 1 }],
        },
      },
      {
        chave: "raca-pericias",
        titulo: "Perícias do meio-elfo",
        tipo: "pericia",
        quantas: 2,
        opcoes: Object.keys(pericias),
      },
      { chave: "raca-idioma", titulo: "Idioma extra", tipo: "idioma", quantas: 1 },
    ],
  },
  {
    chave: "meio-orc",
    nome: "Meio-orc",
    resumo: "Forte, resistente e difícil de derrubar.",
    efeitos: [
      { tipo: "atributo", atributo: "forca", bonus: 2 },
      { tipo: "atributo", atributo: "constituicao", bonus: 1 },
      { tipo: "deslocamento", metros: 9 },
      { tipo: "idioma", idioma: "Comum" },
      { tipo: "idioma", idioma: "Orc" },
      { tipo: "proficiencia", em: "intimidacao" },
      {
        tipo: "texto",
        nome: "Visão no escuro",
        texto: "Enxerga até 18 m na penumbra como se fosse luz plena, e no escuro como se fosse penumbra, sem cores.",
      },
      { tipo: "habilidade", habilidade: "resistencia-implacavel" },
      {
        tipo: "texto",
        nome: "Ataques selvagens",
        texto: "Em um acerto crítico corpo a corpo com arma, rola mais um dado de dano dela.",
      },
    ],
    escolhas: [],
  },
  {
    chave: "tiefling",
    nome: "Tiefling",
    resumo: "Herdeiro de um pacto infernal, com chifres e magia própria.",
    efeitos: [
      { tipo: "atributo", atributo: "inteligencia", bonus: 1 },
      { tipo: "atributo", atributo: "carisma", bonus: 2 },
      { tipo: "deslocamento", metros: 9 },
      { tipo: "idioma", idioma: "Comum" },
      { tipo: "idioma", idioma: "Infernal" },
      {
        tipo: "texto",
        nome: "Visão no escuro",
        texto: "Enxerga até 18 m na penumbra como se fosse luz plena, e no escuro como se fosse penumbra, sem cores.",
      },
      {
        tipo: "texto",
        nome: "Resistência infernal",
        texto: "Sofre metade do dano de fogo.",
      },
      { tipo: "habilidade", habilidade: "legado-infernal" },
      { tipo: "habilidade", habilidade: "legado-repreensao" },
      { tipo: "habilidade", habilidade: "legado-escuridao" },
      { tipo: "magia", magia: "taumaturgia", atributo: "carisma" },
      { tipo: "magia", magia: "repreensao-infernal", nivel: 3, recurso: "legado-repreensao", atributo: "carisma" },
      { tipo: "magia", magia: "escuridao", nivel: 5, recurso: "legado-escuridao", atributo: "carisma" },
    ],
    escolhas: [],
  },
];
