/** Condições, concentração e testes contra a morte. Só contas, sem banco. */
import type { Infer } from "convex/values";
import type { vConcentracao, vMorte } from "../dados/personagem";

export type Morte = Infer<typeof vMorte>;
export type Concentracao = Infer<typeof vConcentracao>;

export type Condicao = {
  chave: string;
  nome: string;
  texto: string;
  /** Não pode usar ação, ação bônus nem reação. Também acaba com a concentração. */
  semAgir?: boolean;
  /** Deslocamento zero. */
  parado?: boolean;
};

export const CONDICOES: Condicao[] = [
  {
    chave: "agarrado",
    nome: "Agarrado",
    texto: "Deslocamento zero. Para escapar, gaste a ação: Atletismo ou Acrobacia contra o Atletismo de quem agarrou.",
    parado: true,
  },
  {
    chave: "amedrontado",
    nome: "Amedrontado",
    texto: "Enquanto vê o que causa o medo, tem desvantagem em testes e ataques, e não pode chegar mais perto por vontade própria.",
  },
  {
    chave: "atordoado",
    nome: "Atordoado",
    texto: "Não age, não reage e não anda. Falha nas resistências de Força e Destreza, e quem ataca tem vantagem.",
    semAgir: true,
    parado: true,
  },
  {
    chave: "cego",
    nome: "Cego",
    texto: "Falha no que depende da visão. Ataca com desvantagem, e quem ataca tem vantagem.",
  },
  {
    chave: "derrubado",
    nome: "Derrubado",
    texto: "Está no chão. Ataca com desvantagem. Quem ataca a até 1,5 m tem vantagem, e de mais longe, desvantagem. Levantar custa metade do deslocamento; sem levantar, só rasteja.",
  },
  {
    chave: "enfeiticado",
    nome: "Enfeitiçado",
    texto: "Não pode atacar quem enfeitiçou nem mirar nele algo que faça mal. Quem enfeitiçou tem vantagem para convencer.",
  },
  {
    chave: "envenenado",
    nome: "Envenenado",
    texto: "Desvantagem em ataques e testes de atributo. As resistências não mudam.",
  },
  {
    chave: "impedido",
    nome: "Impedido",
    texto: "Deslocamento zero. Ataca com desvantagem, quem ataca tem vantagem, e as resistências de Destreza têm desvantagem.",
    parado: true,
  },
  {
    chave: "incapacitado",
    nome: "Incapacitado",
    texto: "Não pode usar ações nem reações. Ainda pode andar.",
    semAgir: true,
  },
  {
    chave: "inconsciente",
    nome: "Inconsciente",
    texto: "Cai no chão, larga o que segura e não percebe nada. Falha nas resistências de Força e Destreza. Quem ataca tem vantagem, e a até 1,5 m todo acerto é crítico.",
    semAgir: true,
    parado: true,
  },
  {
    chave: "invisivel",
    nome: "Invisível",
    texto: "Só dá para notar com magia, pelo barulho ou por rastros. Ataca com vantagem, e quem ataca tem desvantagem.",
  },
  {
    chave: "paralisado",
    nome: "Paralisado",
    texto: "Não age, não anda e não fala. Falha nas resistências de Força e Destreza. Quem ataca tem vantagem, e a até 1,5 m todo acerto é crítico.",
    semAgir: true,
    parado: true,
  },
  {
    chave: "petrificado",
    nome: "Petrificado",
    texto: "Virou pedra: não age nem percebe nada. Falha nas resistências de Força e Destreza, quem ataca tem vantagem, e todo dano cai pela metade.",
    semAgir: true,
    parado: true,
  },
  {
    chave: "surdo",
    nome: "Surdo",
    texto: "Não ouve, e falha em qualquer teste que dependa da audição.",
  },
];

/** As marcadas, na ordem da lista. */
export const condicoesDe = (chaves: string[] | undefined) =>
  CONDICOES.filter((c) => chaves?.includes(c.chave));

/** A primeira condição que impede de agir, se houver. */
export const oQueImpede = (chaves: string[] | undefined) =>
  condicoesDe(chaves).find((c) => c.semAgir);

export const estaParado = (chaves: string[] | undefined) =>
  condicoesDe(chaves).some((c) => c.parado);

export const mudarNaLista = (chaves: string[] | undefined, chave: string, tem: boolean) => {
  const outras = (chaves ?? []).filter((c) => c !== chave);
  return tem ? [...outras, chave] : outras;
};

/** A CD para manter a magia: 10, ou metade do dano se for mais. */
export const cdDaConcentracao = (dano: number) => Math.max(10, Math.floor(dano / 2));

/** Toques seguidos no − são um golpe só, e não um teste para cada ponto. */
const MESMO_GOLPE = 5000;
export function somarGolpe(golpes: Concentracao["golpes"], dano: number, quando: number, avulso: boolean) {
  const ultimo = golpes.at(-1);
  if (avulso && ultimo?.avulso && quando - ultimo.quando < MESMO_GOLPE) {
    return [...golpes.slice(0, -1), { dano: ultimo.dano + dano, quando, avulso }];
  }
  return [...golpes, { dano, quando, avulso }].slice(-10);
}

export const SEM_TESTES: Morte = { sucessos: 0, falhas: 0 };
export const estaMorto = (pv: number, morte: Morte | undefined) => pv <= 0 && (morte?.falhas ?? 0) >= 3;
export const estaEstavel = (morte: Morte | undefined) =>
  (morte?.sucessos ?? 0) >= 3 && (morte?.falhas ?? 0) < 3;

/** O que o dano faz com quem vai a 0, ou já estava em 0. "Sobra" já desconta os temporários. */
export function morteDepoisDoDano(
  pv: number,
  maximo: number,
  sobra: number,
  morte: Morte | undefined,
): Morte | undefined {
  if (pv > 0) {
    if (sobra < pv) return undefined;
    // O que passou de 0 alcança o máximo: morre na hora.
    return sobra - pv >= maximo ? { sucessos: 0, falhas: 3 } : SEM_TESTES;
  }
  const atual = morte ?? SEM_TESTES;
  if (sobra <= 0 || atual.falhas >= 3) return atual;
  if (sobra >= maximo) return { ...atual, falhas: 3 };
  if (estaEstavel(atual)) return { sucessos: 0, falhas: 1 };
  return { ...atual, falhas: atual.falhas + 1 };
}

/** O d20 contra a morte. Com 20, a pessoa acorda com 1 PV. */
export function rolarContraAMorte(d20: number, morte: Morte | undefined): Morte | "acorda" {
  const { sucessos, falhas } = morte ?? SEM_TESTES;
  if (d20 === 20) return "acorda";
  if (d20 >= 10) return { sucessos: Math.min(3, sucessos + 1), falhas };
  return { sucessos, falhas: Math.min(3, falhas + (d20 === 1 ? 2 : 1)) };
}

/** Uma linha para o mestre, como "Morte: 1 sucesso, 2 falhas". */
export function resumoDaMorte(morte: Morte | undefined): string {
  const { sucessos, falhas } = morte ?? SEM_TESTES;
  if (falhas >= 3) return "Morto";
  if (sucessos >= 3) return "Estável";
  const conta = (n: number, um: string) => `${n} ${n === 1 ? um : `${um}s`}`;
  return `Morte: ${conta(sucessos, "sucesso")}, ${conta(falhas, "falha")}`;
}

export const RODADAS_DA_FURIA = 10;
export const FURIA = "habilidade:furia";
