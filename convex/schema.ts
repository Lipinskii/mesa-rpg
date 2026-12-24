import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    nome: v.string(),
    email: v.optional(v.string()),
  }),

  campanhas: defineTable({
    nome: v.string(),
    mestreId: v.id("users"),
    codigo: v.string(),
  }).index("por_codigo", ["codigo"]),

  participacoes: defineTable({
    campanhaId: v.id("campanhas"),
    usuarioId: v.id("users"),
    papel: v.union(v.literal("mestre"), v.literal("jogador")),
  })
    .index("por_usuario", ["usuarioId"])
    .index("por_campanha_e_usuario", ["campanhaId", "usuarioId"]),
});