import { v } from "convex/values";

export const vAtributos = v.object({
  forca: v.number(),
  destreza: v.number(),
  constituicao: v.number(),
  inteligencia: v.number(),
  sabedoria: v.number(),
  carisma: v.number(),
});

/** O que o jogador preenche na criação. É só isto que a tela pode mudar. */
export const camposDaCriacao = {
  nome: v.string(),
  nivel: v.number(),
  raca: v.optional(v.string()),
  classe: v.optional(v.string()),
  antecedente: v.optional(v.string()),
  nomeDoAntecedente: v.optional(v.string()),
  metodoAtributos: v.optional(
    v.union(v.literal("fixos"), v.literal("pontos"), v.literal("rolagem")),
  ),
  atributos: v.optional(vAtributos),
  metodoPv: v.optional(v.union(v.literal("media"), v.literal("rolagem"))),
  pvPorNivel: v.array(v.number()),
  respostas: v.record(v.string(), v.array(v.string())),
  equipamento: v.record(
    v.string(),
    v.object({ opcao: v.number(), escolhidos: v.array(v.string()) }),
  ),
  magiasPreparadas: v.optional(v.array(v.string())),
  trocaPorOuro: v.optional(v.boolean()),
  ouroDoAntecedente: v.optional(v.number()),
  ouroRolado: v.optional(v.number()),
};

export const vMudancas = v.object(camposDaCriacao).partial();
