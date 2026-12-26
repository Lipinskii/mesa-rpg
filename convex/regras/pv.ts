/** A média fixa de um dado, já arredondada para cima: d8 dá 5, d12 dá 7. */
export function mediaDoDado(dado: number): number {
  return dado / 2 + 1;
}

/**
 * O PV máximo.
 * No nível 1, vale o dado inteiro. Depois, o que saiu em cada nível.
 * Todo nível soma o modificador de Constituição e rende pelo menos 1 PV.
 */
export function pvMaximo(dado: number, modConstituicao: number, porNivel: number[]): number {
  let total = Math.max(1, dado + modConstituicao);
  for (const resultado of porNivel) {
    let ganho = resultado + modConstituicao;
    if (ganho < 1) {
      ganho = 1;
    }
    total += ganho;
  }
  return total;
}
