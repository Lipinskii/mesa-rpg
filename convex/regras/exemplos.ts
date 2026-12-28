import { antecedentes } from "../dados/antecedentes";
import { categorias } from "../dados/categorias";
import { classes, subclasses } from "../dados/classes";
import { habilidades } from "../dados/habilidades";
import { itens } from "../dados/itens";
import { magias } from "../dados/magias";
import { racas } from "../dados/racas";
import { talentos } from "../dados/talentos";
import type { Catalogo, Escolhas } from "./ficha";

/** O catálogo como a tela recebe, sem passar pelo banco. */
export const catalogoDeTeste = {
  antecedentes, categorias, classes, subclasses, habilidades, itens, magias, racas, talentos,
} as unknown as Catalogo;

/** Três fichas completas de nível 3, usadas nos testes. */
export const ladina: Escolhas = {
  nome: "Nim Folhaseca",
  nivel: 3,
  raca: "halfling-pes-leves",
  classe: "ladino",
  antecedente: "acolito",
  metodoAtributos: "fixos",
  atributos: { forca: 8, destreza: 15, constituicao: 14, inteligencia: 13, sabedoria: 12, carisma: 10 },
  metodoPv: "media",
  pvPorNivel: [],
  respostas: {
    "antecedente-idiomas": ["Élfico", "Anão"],
    "classe-pericias": ["furtividade", "acrobacia", "percepcao", "investigacao"],
    "ladino-especializacao": ["furtividade", "ferramentas-de-ladrao"],
    subclasse: ["ladrao"],
  },
  equipamento: {
    "ladino:arma": { opcao: 0, escolhidos: [] },
    "ladino:segunda-arma": { opcao: 0, escolhidos: [] },
    "ladino:pacote": { opcao: 0, escolhidos: [] },
  },
};

export const druida: Escolhas = {
  nome: "Lia",
  nivel: 3,
  raca: "alto-elfo",
  classe: "druida",
  antecedente: "acolito",
  metodoAtributos: "fixos",
  atributos: { forca: 8, destreza: 13, constituicao: 14, inteligencia: 12, sabedoria: 15, carisma: 10 },
  metodoPv: "media",
  pvPorNivel: [],
  respostas: {
    "raca-truque": ["luz"],
    "raca-idioma": ["Dracônico"],
    "antecedente-idiomas": ["Celestial", "Silvestre"],
    "classe-pericias": ["natureza", "sobrevivencia"],
    "classe-truques": ["orientacao", "produzir-chama"],
    "subclasse-truque": ["bordao-mistico"],
    subclasse: ["circulo-da-terra"],
    "circulo-terreno": ["floresta"],
  },
  equipamento: {
    "druida:escudo-ou-arma": { opcao: 0, escolhidos: [] },
    "druida:arma": { opcao: 1, escolhidos: ["bordao"] },
    "druida:fixo": { opcao: 0, escolhidos: ["totem"] },
  },
  magiasPreparadas: ["curar-ferimentos", "palavra-curativa", "fogo-das-fadas", "raio-lunar"],
};

export const barbaro: Escolhas = {
  nome: "Kor",
  nivel: 3,
  raca: "humano",
  classe: "barbaro",
  antecedente: "personalizado",
  nomeDoAntecedente: "Caçador de recompensas",
  ouroDoAntecedente: 10,
  metodoAtributos: "pontos",
  atributos: { forca: 15, destreza: 13, constituicao: 14, inteligencia: 8, sabedoria: 12, carisma: 10 },
  metodoPv: "media",
  pvPorNivel: [],
  respostas: {
    "raca-idioma": ["Orc"],
    "antecedente-pericias": ["atletismo", "intimidacao"],
    "antecedente-idiomas-ou-ferramentas": ["Gigante", "ferramentas-de-ferreiro"],
    "classe-pericias": ["percepcao", "sobrevivencia"],
    subclasse: ["caminho-do-furioso"],
  },
  equipamento: {
    "barbaro:arma": { opcao: 0, escolhidos: [] },
    "barbaro:segunda-arma": { opcao: 1, escolhidos: ["arco-curto"] },
  },
};
