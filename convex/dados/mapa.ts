import { v } from "convex/values";

/** O grid desenhado no mapa: o lado de um quadrado e onde começa o primeiro. */
export const vGrade = v.object({ lado: v.number(), x: v.number(), y: v.number() });
