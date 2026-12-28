/**
 * Ao subir de nível, algumas classes trocam uma magia ou invocação por outra.
 * A resposta fica guardada como "troca-magias-5": ["sai", "entra"], e a original não muda.
 * Assim, voltar de nível desfaz a troca sozinho.
 */
import type { Parte } from "./ficha";

/** "onde" é a escolha de que saiu a magia: a nova precisa caber nela. */
export type Trocas = Map<string, { tinha: string[]; resposta: string[]; onde?: string }>;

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
    const [sai, entra] = resposta;
    const onde = chaves.find((c) => respostas[c]?.includes(sai));
    trocas.set(escolha.chave, { tinha: chaves.flatMap((c) => respostas[c] ?? []), resposta, onde });
    if (!entra || !onde) continue;
    respostas[onde] = respostas[onde].map((r) => (r === sai ? entra : r));
  }
  return { respostas, trocas };
}

/**
 * Na criação, as magias de todos os níveis aparecem em uma lista só.
 * As de círculo maior ficam nos níveis mais altos, para que voltar de nível tire as certas.
 * As de fora das escolas permitidas só cabem nas vagas livres.
 */
export function distribuirMagias(
  escolhas: { chave: string; quantas: number; escolas?: string[] }[],
  marcadas: string[],
  dadosDe: (magia: string) => { circulo: number; escola: string } | undefined,
): Record<string, string[]> {
  const escolas = escolhas.find((e) => e.escolas)?.escolas;
  const naOrdem = [...marcadas].sort(
    (a, b) => (dadosDe(a)?.circulo ?? 0) - (dadosDe(b)?.circulo ?? 0),
  );
  const deFora = naOrdem.filter((m) => escolas && !escolas.includes(dadosDe(m)?.escola ?? ""));
  const resultado = Object.fromEntries(escolhas.map((e) => [e.chave, [] as string[]]));
  const encher = (vagas: typeof escolhas, fila: string[]) => {
    for (const e of vagas) {
      while (fila.length > 0 && resultado[e.chave].length < e.quantas) {
        resultado[e.chave].push(fila.shift()!);
      }
    }
  };
  encher(escolhas.filter((e) => !e.escolas), [...deFora]);
  encher(escolhas, naOrdem.filter((m) => !deFora.includes(m)));
  return resultado;
}
