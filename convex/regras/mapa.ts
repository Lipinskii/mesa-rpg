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
