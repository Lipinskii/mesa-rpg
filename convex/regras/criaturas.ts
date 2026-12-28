/** Animais e monstros: como mostrar e o que conferir. */
import type { Doc } from "../_generated/dataModel";
import type { DadosDaCriatura } from "../dados/tipos";
import { ATRIBUTOS, comSinal, nomeDaMedida } from "./textos";

export const TIPOS_DE_CRIATURA: Record<string, string> = {
  animal: "Animal",
  aberracao: "Aberração",
  celestial: "Celestial",
  constructo: "Constructo",
  corruptor: "Corruptor",
  dragao: "Dragão",
  elemental: "Elemental",
  fada: "Fada",
  gigante: "Gigante",
  humanoide: "Humanoide",
  limo: "Limo",
  monstruosidade: "Monstruosidade",
  "morto-vivo": "Morto-vivo",
  planta: "Planta",
};
export const TAMANHOS = ["Miúdo", "Pequeno", "Médio", "Grande", "Enorme", "Imenso"];
export const DESAFIOS = [0, 0.125, 0.25, 0.5, ...Array.from({ length: 30 }, (_, i) => i + 1)];

export const nomeDoDesafio = (nd: number) =>
  ({ 0.125: "1/8", 0.25: "1/4", 0.5: "1/2" })[nd] ?? String(nd);

export const modificador = (valor: number) => Math.floor((valor - 10) / 2);

const JEITOS = { andar: "", escalar: "escalada", nadar: "natação", voar: "voo", cavar: "escavação" } as const;

/** "12 m, natação 9 m" */
export function textoDoDeslocamento(d: DadosDaCriatura["deslocamento"]): string {
  const partes = (Object.keys(JEITOS) as (keyof typeof JEITOS)[]).flatMap((jeito) => {
    const metros = d[jeito];
    if (metros === undefined || (jeito === "andar" && metros === 0 && Object.keys(d).length > 1)) return [];
    return [`${JEITOS[jeito]} ${nomeDaMedida(metros)}`.trim()];
  });
  return partes.join(", ");
}

export const resumoDaCriatura = (c: Pick<Doc<"criaturas">, "tipo" | "enxame" | "tamanho" | "nd">) =>
  `${c.enxame ? "Enxame de animais" : (TIPOS_DE_CRIATURA[c.tipo] ?? c.tipo)}, ${c.tamanho.toLowerCase()}, desafio ${nomeDoDesafio(c.nd)}.`;

/** "7", "1d6 + 2", "2d6 + 1d4 + 3" */
const DANO = /^\d+(d\d+)?(\s*[+−-]\s*\d+(d\d+)?)*$/i;

/** Vazio quando está tudo certo. */
export function problemaDaCriatura(nome: string, c: DadosDaCriatura): string {
  const inteiro = (n: number, de: number, ate: number) => Number.isInteger(n) && n >= de && n <= ate;
  if (nome === "" || nome.length > 40) return "Dê um nome de até 40 letras.";
  if (!Object.hasOwn(TIPOS_DE_CRIATURA, c.tipo)) return "Escolha o tipo.";
  if (!TAMANHOS.includes(c.tamanho)) return "Escolha o tamanho.";
  if (!DESAFIOS.includes(c.nd)) return "Escolha o nível de desafio.";
  if (!inteiro(c.ca, 1, 99)) return "A CA vai de 1 a 99.";
  if (!inteiro(c.pv, 1, 9999)) return "Os pontos de vida vão de 1 a 9999.";
  if (!inteiro(c.percepcaoPassiva, 1, 99)) return "A Percepção passiva vai de 1 a 99.";
  for (const { chave, nome: atributo } of ATRIBUTOS) {
    if (!inteiro(c.atributos[chave], 1, 30)) return `${atributo} vai de 1 a 30.`;
  }
  for (const metros of Object.values(c.deslocamento)) {
    if (!(metros >= 0 && metros <= 300)) return "O deslocamento vai de 0 a 300 metros.";
  }
  const textos = [...(c.tracos ?? []), ...c.acoes];
  if (textos.length > 30) return "São no máximo 30 ações e traços.";
  if (textos.some((t) => t.nome.trim() === "" || t.nome.length > 60)) {
    return "Toda ação e todo traço precisa de um nome de até 60 letras.";
  }
  if (c.acoes.some((a) => a.acerto !== undefined && !inteiro(a.acerto, -10, 30))) {
    return "O bônus para acertar vai de −10 a 30.";
  }
  if (c.acoes.some((a) => a.dano && !DANO.test(a.dano))) return "Escreva o dano como 1d6 + 2.";
  const longos = [
    ...textos.map((t) => t.texto ?? ""), c.sentidos ?? "", c.defesas ?? "", c.dadosDeVida ?? "",
    ...c.acoes.flatMap((a) => [a.dano ?? "", a.alcance ?? "", a.tipoDeDano ?? ""]),
  ];
  return longos.some((t) => t.length > 1000) ? "Um dos textos passou de 1000 letras." : "";
}

/** "+4 para acertar, 1,5 m, 2d4 + 2 de perfuração" */
export const linhaDoAtaque = (a: DadosDaCriatura["acoes"][number]) =>
  [
    a.acerto !== undefined && `${comSinal(a.acerto)} para acertar`,
    a.alcance,
    a.dano && `${a.dano}${a.tipoDeDano ? ` de ${a.tipoDeDano}` : ""}`,
  ].filter(Boolean).join(", ");
