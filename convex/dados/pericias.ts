import type { Infer } from "convex/values";
import type { vAtributo } from "./tipos";

type Atributo = Infer<typeof vAtributo>;

export const pericias: Record<string, { nome: string; atributo: Atributo }> = {
  "acrobacia": { nome: "Acrobacia", atributo: "destreza" },
  "arcanismo": { nome: "Arcanismo", atributo: "inteligencia" },
  "atletismo": { nome: "Atletismo", atributo: "forca" },
  "atuacao": { nome: "Atuação", atributo: "carisma" },
  "enganacao": { nome: "Enganação", atributo: "carisma" },
  "furtividade": { nome: "Furtividade", atributo: "destreza" },
  "historia": { nome: "História", atributo: "inteligencia" },
  "intimidacao": { nome: "Intimidação", atributo: "carisma" },
  "intuicao": { nome: "Intuição", atributo: "sabedoria" },
  "investigacao": { nome: "Investigação", atributo: "inteligencia" },
  "lidar-com-animais": { nome: "Lidar com animais", atributo: "sabedoria" },
  "medicina": { nome: "Medicina", atributo: "sabedoria" },
  "natureza": { nome: "Natureza", atributo: "inteligencia" },
  "percepcao": { nome: "Percepção", atributo: "sabedoria" },
  "persuasao": { nome: "Persuasão", atributo: "carisma" },
  "prestidigitacao": { nome: "Prestidigitação", atributo: "destreza" },
  "religiao": { nome: "Religião", atributo: "inteligencia" },
  "sobrevivencia": { nome: "Sobrevivência", atributo: "sabedoria" },
};
