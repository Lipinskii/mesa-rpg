import type { ObjectType } from "convex/values";
import type { camposDoTalento } from "./tipos";

type Talento = { chave: string; nome: string; resumo: string } & ObjectType<typeof camposDoTalento>;

export const talentos: Talento[] = [
  {
    chave: "agarrador",
    nome: "Agarrador",
    resumo: "Vantagem para atacar quem você agarra, e pode imobilizar o alvo.",
    requisito: { atributo: "forca", minimo: 13 },
    efeitos: [{ tipo: "habilidade", habilidade: "agarrador" }],
    escolhas: [],
  },
];
