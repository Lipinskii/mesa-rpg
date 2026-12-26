import type { Infer } from "convex/values";
import type { vAtributos } from "../dados/personagem";

export type Atributos = Infer<typeof vAtributos>;
export type MetodoAtributos = "fixos" | "pontos" | "rolagem";

export const VALORES_FIXOS = [15, 14, 13, 12, 10, 8];
export const TOTAL_DE_PONTOS = 27;

/** Quanto custa cada valor na compra de pontos. */
const CUSTO: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };

/** O modificador de um atributo: 10 e 11 dão 0, e cada 2 pontos mudam 1. */
export function modificador(valor: number): number {
  return Math.floor((valor-10)/2);
}

/** A soma dos custos, ou null se algum valor não puder ser comprado. */
export function pontosGastos(atributos: Atributos): number | null {
  let total = 0;
  for (const valor of Object.values(atributos)) {
    const custo = CUSTO[valor];
    if (custo === undefined) return null;
    total += custo;
  }
  return total;
}

/** O que está errado nos valores escolhidos, ou null se estiver tudo certo. */
export function problemaNosAtributos(
  metodo: MetodoAtributos,
  atributos: Atributos,
): string | null {
  const valores = Object.values(atributos);

  if (metodo === "fixos") {
    const emOrdem = [...valores].sort((a, b) => b - a);
    const certo = emOrdem.every((valor, i) => valor === VALORES_FIXOS[i]);
    return certo ? null : "Use cada valor uma vez: 15, 14, 13, 12, 10 e 8.";
  }

  if (metodo === "pontos") {
    const gastos = pontosGastos(atributos);
    if (gastos === null) return "Cada atributo vai de 8 a 15.";
    if (gastos > TOTAL_DE_PONTOS) return "Passou dos 27 pontos.";
    const sobra = TOTAL_DE_PONTOS - gastos;
    if (sobra === 1) return "Ainda há 1 ponto para usar.";
    return sobra > 0 ? `Ainda há ${sobra} pontos para usar.` : null;
  }

  const possiveis = valores.every((v) => Number.isInteger(v) && v >= 3 && v <= 18);
  return possiveis ? null : "Cada rolagem vai de 3 a 18.";
}
