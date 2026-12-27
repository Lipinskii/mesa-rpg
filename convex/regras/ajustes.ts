/**
 * O ajuste manual: um efeito que não vem de item, habilidade ou magia da ficha.
 * Cada número que aceita ajuste tem um "alvo", como "ca" ou "pericia:furtividade".
 */
import type { Infer } from "convex/values";
import type { vAjuste } from "../dados/personagem";
import { pericias } from "../dados/pericias";
import { ATRIBUTOS, comSinal, emNumero, nomeDoAtributo } from "./textos";

export type Ajuste = Infer<typeof vAjuste>;
export type Onde = NonNullable<Ajuste["onde"]>;

export const PASSO_DO_DESLOCAMENTO = 1.5;
export const MAXIMO_DE_AJUSTES = 60;

/** Os alvos que perguntam onde somar, na ordem em que aparecem na tela. */
export function ondesDoAlvo(alvo: string): Onde[] {
  const tipo = alvo.split(":")[0];
  if (tipo === "atributo") return ["valor", "resistencia"];
  if (tipo === "cd") return ["cd", "acerto", "ambos"];
  if (tipo === "arma" || tipo === "ataque" || tipo === "magia") return ["acerto", "dano", "ambos"];
  return [];
}

const NOMES_DOS_ALVOS: Record<string, string> = {
  ca: "Armadura (CA)",
  iniciativa: "Iniciativa",
  deslocamento: "Deslocamento",
  pv: "Máximo de pontos de vida",
  "percepcao-passiva": "Percepção passiva",
  "limite-de-preparadas": "Limite de magias preparadas",
  carga: "Carga máxima",
};

/** Vazio quando o alvo depende da ficha (arma, magia, habilidade) ou não existe. */
export function nomeDoAlvo(alvo: string): string {
  const [tipo, chave] = alvo.split(":");
  if (tipo === "atributo" && ATRIBUTOS.some((a) => a.chave === chave)) return nomeDoAtributo(chave);
  if (tipo === "pericia") return Object.hasOwn(pericias, chave) ? pericias[chave].nome : "";
  return chave === undefined && Object.hasOwn(NOMES_DOS_ALVOS, tipo) ? NOMES_DOS_ALVOS[tipo] : "";
}

const vale = (ajuste: Ajuste, alvo: string, onde?: Onde) =>
  ajuste.alvo === alvo && (!onde || ajuste.onde === onde || ajuste.onde === "ambos");

export const ajustesDe = (ajustes: Ajuste[] | undefined, alvo: string, onde?: Onde) =>
  (ajustes ?? []).filter((a) => vale(a, alvo, onde));

export const somarAjustes = (ajustes: Ajuste[] | undefined, alvo: string, onde?: Onde) =>
  ajustesDe(ajustes, alvo, onde).reduce((soma, a) => soma + a.valor, 0);

export function escreverValor(valor: number, alvo: string): string {
  const texto = emNumero(Math.abs(valor));
  const unidade = alvo === "deslocamento" ? " m" : alvo === "carga" ? " kg" : "";
  return Number.isInteger(valor) ? comSinal(valor) + unidade : `${valor < 0 ? "−" : "+"}${texto}${unidade}`;
}

const ONDE: Record<Onde, string> = {
  valor: "no valor",
  resistencia: "na resistência",
  acerto: "no acerto",
  dano: "no dano",
  cd: "na CD",
  ambos: "no acerto e no dano",
};

export const escreverOnde = (onde: Onde, alvo: string) =>
  alvo.startsWith("cd:") && onde !== "cd"
    ? onde === "ambos"
      ? "na CD e no ataque"
      : "no ataque"
    : ONDE[onde];

/** "+1 no dano: bênção do templo" */
export function escreverAjuste({ alvo, valor, onde, motivo }: Omit<Ajuste, "id">): string {
  return `${escreverValor(valor, alvo)}${onde ? ` ${escreverOnde(onde, alvo)}` : ""}: ${motivo}`;
}

/** Para quando o ajuste veio de outro número: " Ajuste manual de +1 (bênção do templo)." */
export function explicarAjustes(ajustes: Ajuste[] | undefined, alvo: string, onde?: Onde): string {
  return ajustesDe(ajustes, alvo, onde)
    .map((a) => ` Ajuste manual de ${escreverValor(a.valor, alvo)} (${a.motivo}).`)
    .join("");
}
