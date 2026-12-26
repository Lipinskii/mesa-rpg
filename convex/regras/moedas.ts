export type Moeda = "platina" | "ouro" | "electro" | "prata" | "cobre";

/** Da mais valiosa para a menos. O valor é em peças de cobre. */
export const MOEDAS: { chave: Moeda; sigla: string; cobres: number; explica: string }[] = [
  { chave: "platina", sigla: "PL", cobres: 1000, explica: "Cada uma vale 10 de ouro." },
  { chave: "ouro", sigla: "PO", cobres: 100, explica: "A moeda mais usada pelos aventureiros." },
  { chave: "electro", sigla: "PE", cobres: 50, explica: "Duas valem 1 de ouro. São raras." },
  { chave: "prata", sigla: "PP", cobres: 10, explica: "Dez valem 1 de ouro." },
  { chave: "cobre", sigla: "PC", cobres: 1, explica: "Cem valem 1 de ouro." },
];

const cobresDe = (moeda: Moeda) => MOEDAS.find((m) => m.chave === moeda)!.cobres;

/** Trocar 25 PP por ouro usa 20, dá 2 PO e deixa 5 PP como estavam. */
export function calcularTroca(de: Moeda, para: Moeda, quantidade: number) {
  const recebe = Math.floor((quantidade * cobresDe(de)) / cobresDe(para));
  const usa = (recebe * cobresDe(para)) / cobresDe(de);
  return { usa, recebe, sobra: quantidade - usa };
}

/** O mínimo que dá para trocar: 10 de prata para 1 de ouro. */
export const minimoParaTrocar = (de: Moeda, para: Moeda) =>
  Math.max(1, cobresDe(para) / cobresDe(de));
