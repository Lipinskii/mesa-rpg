import { v } from "convex/values";

/** O grid desenhado no mapa: o lado de um quadrado e onde começa o primeiro. */
export const vGrade = v.object({ lado: v.number(), x: v.number(), y: v.number() });

/** O quadrado onde a miniatura está, em cada mapa em que foi posta. */
export const vCasa = v.object({ coluna: v.number(), linha: v.number() });
export const vLugar = v.object({ mapaId: v.id("mapas"), coluna: v.number(), linha: v.number() });
