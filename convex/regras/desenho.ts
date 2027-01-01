import type { Medidas, Ponto } from "./mapa";

/** Os desenhos por cima do mapa, nas medidas da imagem. */
export const CORES = [
  { chave: "vermelho", nome: "Vermelho", cor: "#D62828" },
  { chave: "azul", nome: "Azul", cor: "#1D6FD6" },
  { chave: "verde", nome: "Verde", cor: "#2E9E4F" },
  { chave: "amarelo", nome: "Amarelo", cor: "#F5D000" },
  { chave: "roxo", nome: "Roxo", cor: "#8A35C9" },
  { chave: "branco", nome: "Branco", cor: "#FFFFFF" },
  { chave: "preto", nome: "Preto", cor: "#111111" },
];

export const corDe = (chave: string) => (CORES.find((c) => c.chave === chave) ?? CORES[0]).cor;

export const MAXIMO_DE_DESENHOS = 200; // em cada mapa
export const MAXIMO_DO_TRACO = 3000; // letras, perto de 300 pontos

/** Tira os pontos que não mudam o risco, para ele ocupar pouco espaço. */
export function simplificar(pontos: Ponto[], folga: number): Ponto[] {
  if (pontos.length < 3) return pontos;
  const fica = new Set([0, pontos.length - 1]);
  const pilha: [number, number][] = [[0, pontos.length - 1]];
  while (pilha.length > 0) {
    const [a, b] = pilha.pop()!;
    let longe = 0;
    let onde = -1;
    for (let i = a + 1; i < b; i++) {
      const d = ateOSegmento(pontos[i], pontos[a], pontos[b]);
      if (d > longe) [longe, onde] = [d, i];
    }
    if (longe <= folga) continue;
    fica.add(onde);
    pilha.push([a, onde], [onde, b]);
  }
  return pontos.filter((_, i) => fica.has(i));
}

function ateOSegmento(p: Ponto, a: Ponto, b: Ponto) {
  const [x, y] = [b.x - a.x, b.y - a.y];
  const tamanho = x * x + y * y;
  const t = tamanho === 0 ? 0 : Math.min(1, Math.max(0, ((p.x - a.x) * x + (p.y - a.y) * y) / tamanho));
  return Math.hypot(p.x - a.x - t * x, p.y - a.y - t * y);
}

/** "10 20 30 40" são dois pontos. Um toque só vira um ponto repetido, que aparece como um pingo. */
export function escreverTraco(pontos: Ponto[], { largura, altura }: Medidas, folga: number) {
  const dentro = (n: number, maximo: number) => Math.round(Math.min(maximo, Math.max(0, n)));
  for (let f = folga; ; f = f * 1.6 + 0.5) {
    const poucos = simplificar(pontos, f);
    const todos = poucos.length === 1 ? [poucos[0], poucos[0]] : poucos;
    const texto = todos.map((p) => `${dentro(p.x, largura)} ${dentro(p.y, altura)}`).join(" ");
    if (texto.length <= MAXIMO_DO_TRACO) return texto;
  }
}

export function lerTraco(traco: string): Ponto[] {
  const n = traco.split(" ").map(Number);
  return Array.from({ length: Math.floor(n.length / 2) }, (_, i) => ({ x: n[2 * i], y: n[2 * i + 1] }));
}

export const tracoVale = (traco: string, { largura, altura }: Medidas) =>
  traco.length <= MAXIMO_DO_TRACO &&
  /^\d{1,5} \d{1,5}( \d{1,5} \d{1,5})+$/.test(traco) &&
  lerTraco(traco).every((p) => p.x <= largura && p.y <= altura);

/** A distância do ponto ao risco, para a borracha. */
export function ateOTraco(ponto: Ponto, traco: string) {
  const pontos = lerTraco(traco);
  return Math.min(...pontos.slice(1).map((p, i) => ateOSegmento(ponto, pontos[i], p)));
}
