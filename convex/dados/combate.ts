import { v } from "convex/values";

/** O que foi feito no turno, com o que gastou, para dar para desfazer. */
const vFeito = v.object({
  nome: v.string(),
  recurso: v.optional(v.string()),
  quantos: v.optional(v.number()),
  itemId: v.optional(v.id("itensDoPersonagem")),
  magia: v.optional(v.number()), // o círculo, quando foi uma magia
});

export const vGasto = v.union(
  v.literal("acao"),
  v.literal("bonus"),
  v.literal("reacao"),
  v.literal("livre"),
);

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
  // Só dos personagens.
  usou: v.optional(
    v.object({
      acao: v.optional(vFeito),
      bonus: v.optional(vFeito),
      reacao: v.optional(vFeito),
      livre: v.optional(vFeito), // o último gasto que não ocupa a ação
    }),
  ),
  plano: v.optional(v.array(v.string())), // só o dono da ficha vê
  escondido: v.optional(v.boolean()),
  agiuNa: v.optional(v.number()), // a última rodada em que terminou o turno
  apareceu: v.optional(v.boolean()), // os jogadores já viram agir
};

export const vCombatente = v.object(camposDoCombatente);
