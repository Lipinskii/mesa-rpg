import { v } from "convex/values";
import { vCaminho, vLugar } from "./mapa";
import { vForma } from "./personagem";

/** O que foi feito no turno, com o que gastou, para dar para desfazer. */
const vFeito = v.object({
  nome: v.string(),
  recurso: v.optional(v.string()),
  quantos: v.optional(v.number()),
  itemId: v.optional(v.id("itensDoPersonagem")),
  magia: v.optional(v.number()), // o círculo, quando foi uma magia
  concentra: v.optional(v.string()), // a magia que passou a manter
  furia: v.optional(v.boolean()),
  forma: v.optional(v.boolean()), // virou um animal
  formaAntes: v.optional(vForma), // deixou de ser este
});

export const vGasto = v.union(
  v.literal("acao"),
  v.literal("bonus"),
  v.literal("reacao"),
  v.literal("livre"),
);

export const camposDoCombatente = {
  combateId: v.id("combates"),
  tipo: v.union(v.literal("personagem"), v.literal("inimigo"), v.literal("aliado")),
  nome: v.string(), // o do personagem vem da ficha
  personagemId: v.optional(v.id("personagens")),
  // Só dos aliados: o familiar ou animal de um personagem. Os números ficam na ficha do dono.
  companheiroId: v.optional(v.id("companheiros")),
  donoId: v.optional(v.id("personagens")),
  iniciativa: v.optional(v.number()), // o total, já com o bônus
  bonus: v.number(), // desempata
  grupo: v.number(), // quem tem o mesmo número age junto
  // Só dos inimigos: o PV do personagem fica na ficha.
  pv: v.optional(v.number()),
  pvMaximo: v.optional(v.number()),
  ca: v.optional(v.number()),
  criatura: v.optional(v.string()), // a chave no catálogo, se veio de lá
  // Só dos personagens e dos aliados.
  usou: v.optional(
    v.object({
      acao: v.optional(vFeito),
      bonus: v.optional(vFeito),
      reacao: v.optional(vFeito),
      livre: v.optional(vFeito), // o último gasto que não ocupa a ação
    }),
  ),
  plano: v.optional(v.array(v.string())), // só o dono da ficha vê
  rolouMorte: v.optional(v.number()), // a rodada do último teste contra a morte
  furia: v.optional(v.number()), // a rodada em que a Fúria começou
  condicoes: v.optional(v.array(v.string())), // só dos inimigos: as do personagem ficam na ficha
  escondido: v.optional(v.boolean()),
  agiuNa: v.optional(v.number()), // a última rodada em que terminou o turno
  apareceu: v.optional(v.boolean()), // os jogadores já viram agir
  lugares: v.optional(v.array(vLugar)), // a miniatura, um por mapa
  caminho: v.optional(vCaminho),
  casas: v.optional(v.number()), // o lado, em quadrados, se o mestre mudou
};

export const vCombatente = v.object(camposDoCombatente);
