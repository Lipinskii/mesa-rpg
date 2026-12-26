import { v } from "convex/values";
import type { Infer } from "convex/values";

export const vAtributo = v.union(
  v.literal("forca"),
  v.literal("destreza"),
  v.literal("constituicao"),
  v.literal("inteligencia"),
  v.literal("sabedoria"),
  v.literal("carisma"),
);

export const vEfeito = v.union(
  v.object({ tipo: v.literal("atributo"), atributo: vAtributo, bonus: v.number() }),
  v.object({ tipo: v.literal("deslocamento"), metros: v.number() }),
  v.object({ tipo: v.literal("idioma"), idioma: v.string() }),
  v.object({ tipo: v.literal("proficiencia"), em: v.string() }),
  v.object({ tipo: v.literal("pvPorNivel"), bonus: v.number() }),
  v.object({ tipo: v.literal("texto"), nome: v.string(), texto: v.string() }),
);

export const vEscolha = v.object({
  chave: v.string(),
  titulo: v.string(),
  tipo: v.union(
    v.literal("idioma"),
    v.literal("pericia"),
    v.literal("ferramenta"),
    v.literal("truque"),
  ),
  quantas: v.number(),
  opcoes: v.optional(v.array(v.string())),
  classe: v.optional(v.string()),
});

export const camposComuns = {
  chave: v.string(),
  nome: v.string(),
  resumo: v.string(),
  fonte: v.string(),
  arquivado: v.boolean(),
  editado: v.optional(v.boolean()),
  campanhaId: v.optional(v.id("campanhas")),
};

export type Efeito = Infer<typeof vEfeito>;
export type Escolha = Infer<typeof vEscolha>;