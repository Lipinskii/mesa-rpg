import { v } from "convex/values";

export const vAtributos = v.object({
  forca: v.number(),
  destreza: v.number(),
  constituicao: v.number(),
  inteligencia: v.number(),
  sabedoria: v.number(),
  carisma: v.number(),
});

/** Um número que o jogador ou o mestre somou à mão. "alvo" diz onde: regras/ajustes.ts. */
export const vAjuste = v.object({
  id: v.string(),
  alvo: v.string(),
  valor: v.number(),
  motivo: v.string(),
  onde: v.optional(
    v.union(
      v.literal("valor"),
      v.literal("resistencia"),
      v.literal("acerto"),
      v.literal("dano"),
      v.literal("cd"),
      v.literal("ambos"),
    ),
  ),
});

/** O que um descanso muda na ficha. */
export const vEstadoDoDescanso = v.object({
  pvAtual: v.optional(v.number()),
  pvTemporario: v.optional(v.number()),
  gastos: v.optional(v.record(v.string(), v.number())),
  exaustao: v.optional(v.number()),
  trocaLiberada: v.optional(v.boolean()),
});

/** Os testes de quem está com 0 PV. Três sucessos: estável. Três falhas: morto. */
export const vMorte = v.object({ sucessos: v.number(), falhas: v.number() });

/** A magia que está sendo mantida, e os golpes que ainda esperam o teste. */
export const vConcentracao = v.object({
  magia: v.string(),
  nome: v.string(),
  golpes: v.array(v.object({ dano: v.number(), quando: v.number(), avulso: v.boolean() })),
});

/** O animal em que o druida está transformado. */
export const vForma = v.object({
  criatura: v.string(), // a chave no catálogo
  nome: v.string(),
  pv: v.number(),
  maximo: v.number(),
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
