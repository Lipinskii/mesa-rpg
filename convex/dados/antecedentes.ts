import type { ObjectType } from "convex/values";
import { pericias } from "./pericias";
import type { camposDoAntecedente } from "./tipos";

type Antecedente = { chave: string; nome: string; resumo: string } & ObjectType<
  typeof camposDoAntecedente
>;

export const antecedentes: Antecedente[] = [
  {
    chave: "acolito",
    nome: "Acólito",
    resumo: "Você serviu em um templo, ligado a uma fé.",
    ouro: 15,
    efeitos: [
      { tipo: "proficiencia", em: "intuicao" },
      { tipo: "proficiencia", em: "religiao" },
      {
        tipo: "texto",
        nome: "Abrigo dos fiéis",
        texto: "Templos da sua fé dão cura e cuidado a você e ao grupo, e os fiéis sustentam o seu modo de vida, mas só o seu.",
      },
    ],
    escolhas: [
      { chave: "antecedente-idiomas", titulo: "Idiomas", tipo: "idioma", quantas: 2 },
    ],
    itens: [
      { item: "simbolo-sagrado", quantidade: 1 },
      { item: "livro-de-oracoes", quantidade: 1 },
      { item: "incenso", quantidade: 5 },
      { item: "vestes-cerimoniais", quantidade: 1 },
      { item: "roupas-comuns", quantidade: 1 },
      { item: "bolsa", quantidade: 1 },
    ],
  },
  {
    // Sem "ouro": o jogador digita o valor combinado com o mestre.
    chave: "personalizado",
    nome: "Personalizado",
    resumo: "Conte a sua própria história, combinando com o mestre.",
    efeitos: [],
    escolhas: [
      {
        chave: "antecedente-pericias",
        titulo: "Perícias do antecedente",
        tipo: "pericia",
        quantas: 2,
        opcoes: Object.keys(pericias),
      },
      {
        chave: "antecedente-idiomas-ou-ferramentas",
        titulo: "Idiomas ou ferramentas",
        tipo: "idioma-ou-ferramenta",
        quantas: 2,
      },
    ],
    itens: [],
  },
];
