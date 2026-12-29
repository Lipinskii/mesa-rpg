/** As contas do mapa, iguais no servidor e na tela. Tudo em pontos da imagem. */
export type Grade = { lado: number; x: number; y: number };
export type Medidas = { largura: number; altura: number };

export const MAXIMO_DE_MAPAS = 30;
export const LADO_MAXIMO = 3000; // maior que isso, a imagem é reduzida antes de enviar
export const BYTES_MAXIMOS = 3_000_000;
export const MAXIMO_DE_QUADRADOS = 200; // em cada direção

/** Quantos quadrados cabem, contando os cortados pela borda quando passam da metade. */
export const quadradosDe = ({ largura, altura }: Medidas, { lado }: Grade) => ({
  colunas: Math.max(1, Math.round(largura / lado)),
  linhas: Math.max(1, Math.round(altura / lado)),
});

export const gradeVale = ({ largura, altura }: Medidas, { lado, x, y }: Grade) =>
  [lado, x, y].every(Number.isFinite) &&
  lado >= Math.max(largura, altura) / MAXIMO_DE_QUADRADOS &&
  lado <= Math.max(largura, altura) &&
  Math.abs(x) <= lado &&
  Math.abs(y) <= lado;

/** O que o mestre mexe na tela: quantos quadrados na largura e um ajuste fino, em partes de um quadrado. */
export type Ajuste = { colunas: number; tamanho: number; x: number; y: number };

export function gradeDoAjuste({ largura }: Medidas, a: Ajuste): Grade {
  const lado = (largura / a.colunas) * (1 + a.tamanho / 100);
  return { lado, x: a.x * lado, y: a.y * lado };
}

export function ajusteDaGrade(medidas: Medidas, grade: Grade): Ajuste {
  const { colunas } = quadradosDe(medidas, grade);
  const tamanho = ((grade.lado * colunas) / medidas.largura - 1) * 100;
  return { colunas, tamanho, x: grade.x / grade.lado, y: grade.y / grade.lado };
}

/** Onde passam as linhas, só dentro da imagem. */
export function linhasDaGrade({ largura, altura }: Medidas, { lado, x, y }: Grade) {
  const ate = (inicio: number, fim: number) => {
    const linhas = [];
    for (let i = Math.ceil(-inicio / lado); inicio + i * lado <= fim; i++) linhas.push(inicio + i * lado);
    return linhas;
  };
  return { verticais: ate(x, largura), horizontais: ate(y, altura) };
}

export type Casa = { coluna: number; linha: number };
export type Ponto = { x: number; y: number };

/** Sem grid ajustado, as miniaturas usam quadrados de um tamanho estimado. */
export const gradeDe = (mapa: Medidas & { grade?: Grade }): Grade =>
  mapa.grade ?? { lado: Math.max(mapa.largura, mapa.altura) / 24, x: 0, y: 0 };

/** Quem ocupa mais de um quadrado é guardado pelo primeiro, o de cima à esquerda. */
export const centroDa = ({ lado, x, y }: Grade, { coluna, linha }: Casa, casas = 1): Ponto => ({
  x: x + (coluna + casas / 2) * lado,
  y: y + (linha + casas / 2) * lado,
});

/** O quadrado mais perto do ponto, para caber inteira na imagem com o centro no ponto. */
export function casaEm({ largura, altura }: Medidas, { lado, x, y }: Grade, ponto: Ponto, casas = 1): Casa {
  const recuo = ((casas - 1) / 2) * lado;
  const eixo = (inicio: number, total: number, onde: number) => {
    const primeira = Math.ceil(-inicio / lado - 0.5);
    const ultima = Math.max(primeira, Math.ceil((total - inicio) / lado - 0.5) - 1);
    const casa = Math.max(primeira, Math.min(ultima - casas + 1, Math.floor((onde - recuo - inicio) / lado)));
    return casa || 0; // sem -0
  };
  return { coluna: eixo(x, largura, ponto.x), linha: eixo(y, altura, ponto.y) };
}

export function casaVale(medidas: Medidas, grade: Grade, casa: Casa) {
  if (!Number.isInteger(casa.coluna) || !Number.isInteger(casa.linha)) return false;
  const perto = casaEm(medidas, grade, centroDa(grade, casa));
  return perto.coluna === casa.coluna && perto.linha === casa.linha;
}

/** O que cabe na miniatura: "Goblin 12" vira "G12" e "Nim", "Ni". */
export function siglaDe(nome: string) {
  const [, letra, numero] = /^(.).*? (\d{1,3})$/u.exec(nome) ?? [];
  return numero ? letra.toUpperCase() + numero : [...nome].slice(0, 2).join("");
}

export const METROS_POR_CASA = 1.5;
export const MAXIMO_DE_CASAS = 4;

/** O lado do espaço que a criatura ocupa. Até médio, um quadrado. */
export const casasDoTamanho = (tamanho: string | undefined) =>
  ({ Grande: 2, Enorme: 3, Imenso: 4 })[tamanho ?? ""] ?? 1;

/** A diagonal conta como um quadrado, na regra comum. */
export const distancia = (a: Casa, b: Casa) =>
  Math.max(Math.abs(a.coluna - b.coluna), Math.abs(a.linha - b.linha)) * METROS_POR_CASA;

export const comprimento = (caminho: Casa[]) =>
  caminho.slice(1).reduce((total, casa, i) => total + distancia(caminho[i], casa), 0);
