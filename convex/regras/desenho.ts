import type { Infer } from "convex/values";
import type { vArea } from "../dados/desenho";
import { METROS_POR_CASA, centroDa } from "./mapa";
import type { Casa, Grade, Medidas, Ponto } from "./mapa";
import { nomeDaMedida } from "./textos";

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

export type Area = Infer<typeof vArea>;
export type Forma = Area["forma"];

/** "medida" completa o tamanho; "tamanhos" são os que mais aparecem nas magias. */
export const FORMAS: { chave: Forma; nome: string; medida: string; tamanhos: number[] }[] = [
  { chave: "circulo", nome: "Círculo", medida: " de raio", tamanhos: [1.5, 3, 4.5, 6, 9, 12] },
  { chave: "cone", nome: "Cone", medida: "", tamanhos: [4.5, 9, 18] },
  { chave: "linha", nome: "Linha", medida: "", tamanhos: [9, 18, 30] },
  { chave: "quadrado", nome: "Quadrado", medida: " de lado", tamanhos: [1.5, 3, 4.5, 6, 9, 12] },
];

export const METROS_MAXIMOS = 150;
export const metrosValem = (n: number) => Number.isFinite(n) && n >= 0.5 && n <= METROS_MAXIMOS;

export function nomeDaArea({ forma, metros }: Area) {
  const { nome, medida } = FORMAS.find((f) => f.chave === forma)!;
  return `${nome} de ${nomeDaMedida(metros)}${medida}`;
}

export const areaVale = (a: Area, { largura, altura }: Medidas) =>
  metrosValem(a.metros) &&
  a.x >= 0 && a.x <= largura &&
  a.y >= 0 && a.y <= altura &&
  Number.isInteger(a.angulo) && a.angulo >= 0 && a.angulo < 360;

/** As áreas saem do encontro das linhas, do meio de um lado ou do centro de um quadrado. */
export function encaixarNoGrid(p: Ponto, { lado, x, y }: Grade, { largura, altura }: Medidas): Ponto {
  const eixo = (n: number, inicio: number, maximo: number) =>
    Math.min(maximo, Math.max(0, inicio + (Math.round(((n - inicio) / lado) * 2) * lado) / 2));
  return { x: eixo(p.x, x, largura), y: eixo(p.y, y, altura) };
}

/** Para onde aponta, de 5 em 5 graus, para não tremer com o dedo. */
export const anguloEntre = (de: Ponto, ate: Ponto) =>
  (Math.round(((Math.atan2(ate.y - de.y, ate.x - de.x) * 180) / Math.PI) / 5) * 5 + 360) % 360;

/** Os cantos da área. O círculo não tem; é resolvido pelo raio. */
export function cantosDa({ forma, metros, x, y, angulo }: Area, { lado }: Grade): Ponto[] {
  const t = (metros / METROS_POR_CASA) * lado;
  const [c, s] = [Math.cos((angulo * Math.PI) / 180), Math.sin((angulo * Math.PI) / 180)];
  const em = (frente: number, ao: number): Ponto => ({ x: x + c * frente - s * ao, y: y + s * frente + c * ao });
  if (forma === "quadrado") {
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([h, v]) => ({ x: x + (h * t) / 2, y: y + (v * t) / 2 }));
  }
  // O cone é tão largo quanto a distância até a ponta. A linha tem um quadrado de largura.
  if (forma === "cone") return [em(0, 0), em(t, -t / 2), em(t, t / 2)];
  return [em(0, -lado / 2), em(t, -lado / 2), em(t, lado / 2), em(0, lado / 2)];
}

export const raioDa = (area: Area, { lado }: Grade) => (area.metros / METROS_POR_CASA) * lado;

export function estaNaArea(area: Area, grade: Grade, p: Ponto) {
  if (area.forma === "circulo") return Math.hypot(p.x - area.x, p.y - area.y) <= raioDa(area, grade);
  // Todos os cantos são dados no mesmo sentido: dentro é sempre do mesmo lado.
  const cantos = cantosDa(area, grade);
  return cantos.every((a, i) => {
    const b = cantos[(i + 1) % cantos.length];
    return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) >= -1e-6;
  });
}

const AMOSTRAS = [0.1, 0.3, 0.5, 0.7, 0.9];

/** Está dentro quem tem ao menos metade de um dos seus quadrados na área. */
export function estaDentro(area: Area, grade: Grade, lugar: Casa, casas: number) {
  for (let c = 0; c < casas; c++) {
    for (let l = 0; l < casas; l++) {
      const centro = centroDa(grade, { coluna: lugar.coluna + c, linha: lugar.linha + l });
      let tem = 0;
      for (const h of AMOSTRAS) {
        for (const v of AMOSTRAS) {
          const p = { x: centro.x + (h - 0.5) * grade.lado, y: centro.y + (v - 0.5) * grade.lado };
          if (estaNaArea(area, grade, p)) tem++;
        }
      }
      if (tem * 2 >= AMOSTRAS.length ** 2) return true;
    }
  }
  return false;
}
