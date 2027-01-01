import { v } from "convex/values";

/** A área de uma magia: de onde sai, o tamanho em metros e para onde aponta, em graus. */
export const vArea = v.object({
  forma: v.union(v.literal("circulo"), v.literal("cone"), v.literal("linha"), v.literal("quadrado")),
  metros: v.number(),
  x: v.number(),
  y: v.number(),
  angulo: v.number(),
});
