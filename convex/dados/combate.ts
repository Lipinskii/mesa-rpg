import { v } from "convex/values";

export const camposDoCombatente = {
  combateId: v.id("combates"),
  tipo: v.union(v.literal("personagem"), v.literal("inimigo")),
  nome: v.string(), // o do personagem vem da ficha
  personagemId: v.optional(v.id("personagens")),
  iniciativa: v.optional(v.number()), // o total, já com o bônus
  bonus: v.number(), // desempata
  grupo: v.number(), // quem tem o mesmo número age junto
  // Só dos inimigos: o PV do personagem fica na ficha.
  pv: v.optional(v.number()),
  pvMaximo: v.optional(v.number()),
  ca: v.optional(v.number()),
  escondido: v.optional(v.boolean()),
  apareceu: v.optional(v.boolean()), // os jogadores já viram agir
};

export const vCombatente = v.object(camposDoCombatente);
