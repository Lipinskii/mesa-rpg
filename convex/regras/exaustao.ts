export const MAXIMO_DE_EXAUSTAO = 6;

/** Cada nível soma o seu efeito aos anteriores. */
const EFEITOS = [
  "Desvantagem em testes de atributo e de perícia.",
  "Deslocamento pela metade.",
  "Desvantagem em ataques e em testes de resistência.",
  "Máximo de pontos de vida pela metade.",
  "Deslocamento zero.",
  "Morte.",
];

export const efeitosDaExaustao = (nivel: number) => EFEITOS.slice(0, nivel);

export const deslocamentoComExaustao = (metros: number, nivel: number) =>
  nivel >= 5 ? 0 : nivel >= 2 ? metros / 2 : metros;

export const pvComExaustao = (maximo: number, nivel: number) =>
  nivel >= 4 ? Math.max(1, Math.floor(maximo / 2)) : maximo;
