import type { Efeito, Escolha } from "./tipos";

type Raca = {
  chave: string;
  nome: string;
  resumo: string;
  racaMae?: string;
  efeitos: Efeito[];
  escolhas: Escolha[];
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
];