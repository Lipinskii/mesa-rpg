/**
 * Ao subir de nível, algumas classes trocam uma magia ou invocação por outra.
 * A resposta fica guardada como "troca-magias-5": ["sai", "entra"], e a original não muda.
 * Assim, voltar de nível desfaz a troca sozinho.
 */
import type { Parte } from "./ficha";

export type Trocas = Map<string, { tinha: string[]; resposta: string[] }>;

export function aplicarTrocas(originais: Record<string, string[]>, partes: Parte[]) {
  const respostas = { ...originais };
  const trocas: Trocas = new Map();
  const todas = partes
    .flatMap((parte) => parte.escolhas.map((escolha) => ({ escolha, nivel: parte.nivel ?? 0 })))
    .sort((a, b) => a.nivel - b.nivel);
  for (const { escolha, nivel } of todas) {
    if (escolha.tipo !== "troca") continue;
    // Só o que já se tinha antes deste nível pode sair.
    const chaves = todas
      .filter((t) => t.escolha.tipo !== "troca" && t.escolha.grupo === escolha.grupo && t.nivel < nivel)
      .map((t) => t.escolha.chave);
    const resposta = (originais[escolha.chave] ?? []).slice(0, 2);
    trocas.set(escolha.chave, { tinha: chaves.flatMap((c) => respostas[c] ?? []), resposta });
    const [sai, entra] = resposta;
    const onde = chaves.find((c) => respostas[c]?.includes(sai));
    if (!entra || !onde) continue;
    respostas[onde] = respostas[onde].map((r) => (r === sai ? entra : r));
  }
  return { respostas, trocas };
}

/**
 * Na criação, as magias de todos os níveis aparecem em uma lista só.
 * As de círculo maior ficam nos níveis mais altos, para que voltar de nível tire as certas.
 */
export function distribuirMagias(
  escolhas: { chave: string; quantas: number }[],
  marcadas: string[],
  circuloDe: (magia: string) => number,
): Record<string, string[]> {
  const fila = [...marcadas].sort((a, b) => circuloDe(a) - circuloDe(b));
  return Object.fromEntries(escolhas.map((e) => [e.chave, fila.splice(0, e.quantas)]));
}
