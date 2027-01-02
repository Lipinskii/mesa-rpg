import { v } from "convex/values";

/** De onde o companheiro veio. Muda o que ele pode ser e como ele age. */
export const vFonte = v.union(
  v.literal("patrulha"), // o do Mestre das Bestas
  v.literal("familiar"),
  v.literal("montaria"),
  v.literal("convocado"), // some junto com a concentração
  v.literal("mestre"), // dado pelo mestre
);

export const camposDoCompanheiro = {
  personagemId: v.id("personagens"),
  fonte: vFonte,
  magia: v.optional(v.string()), // a que mantém o convocado
  criatura: v.string(), // a chave no catálogo
  nome: v.string(),
  pv: v.optional(v.number()), // sem valor, está cheio
  condicoes: v.optional(v.array(v.string())),
  fora: v.optional(v.boolean()), // o familiar ou a montaria que sumiu
  // O PV antes do último descanso longo, para dar para desfazer.
  pvAntes: v.optional(v.number()),
};
