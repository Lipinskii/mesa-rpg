/** Companheiro de patrulha, familiar, montaria e convocados: quem pode ser e o que muda. Sem banco. */
import type { Infer } from "convex/values";
import type { vFonte } from "../dados/companheiros";
import type { DadosDaCriatura } from "../dados/tipos";
import { nomeDoDesafio } from "./criaturas";
import { somarNaConta } from "./opcoes";

export type Fonte = Infer<typeof vFonte>;

export const MAXIMO_DE_COMPANHEIROS = 60;
export const MAXIMO_DO_MESTRE = 10;

const DO_FAMILIAR = [
  "bat", "cat", "crab", "frog", "hawk", "lizard", "octopus", "owl", "poisonous-snake", "quipper",
  "rat", "raven", "sea-horse", "spider", "weasel",
];
const DA_CORRENTE = ["imp", "pseudodragon", "quasit", "sprite"];
const DA_MONTARIA = ["warhorse", "pony", "camel", "elk", "mastiff"];

type Convocacao = {
  nome: string;
  tipos: string[];
  circulo: number;
  /** Vários, conforme o desafio. Sem isto, um só. */
  varios?: boolean;
  /** Os círculos em que a quantidade dobra, triplica e quadruplica. */
  aumenta?: number[];
  desafio: number;
  /** O mais forte, no círculo mais alto. */
  desafioMaximo?: number;
  livre?: boolean;
};

/** As magias que trazem criaturas enquanto a concentração durar. */
export const CONVOCAM: Record<string, Convocacao> = {
  "conjurar-animais": { nome: "animais", tipos: ["animal"], circulo: 3, varios: true, aumenta: [5, 7, 9], desafio: 2 },
  "conjurar-elementais-menores": { nome: "elementais", tipos: ["elemental"], circulo: 4, varios: true, aumenta: [6, 8], desafio: 2 },
  "conjurar-seres-da-floresta": { nome: "fadas", tipos: ["fada"], circulo: 4, varios: true, aumenta: [6, 8], desafio: 2 },
  "conjurar-elemental": { nome: "um elemental", tipos: ["elemental"], circulo: 5, desafio: 5, livre: true },
  "conjurar-fada": { nome: "uma fada", tipos: ["fada", "animal"], circulo: 6, desafio: 6, livre: true },
  "conjurar-celestial": { nome: "um celestial", tipos: ["celestial"], circulo: 7, desafio: 4, desafioMaximo: 5 },
};

/** Quantos daquele desafio a magia traz, no círculo em que ela é conjurada. */
export function quantosConvoca(magia: string, nd: number, circulo: number): number {
  const c = CONVOCAM[magia];
  if (!c) return 0;
  if (!c.varios) {
    const mais = Math.max(0, circulo - c.circulo);
    const ate = c.desafioMaximo ? (circulo >= 9 ? c.desafioMaximo : c.desafio) : c.desafio + mais;
    return nd <= ate ? 1 : 0;
  }
  const base = nd <= 0.25 ? 8 : nd <= 0.5 ? 4 : nd <= 1 ? 2 : nd <= 2 ? 1 : 0;
  return base * (1 + (c.aumenta ?? []).filter((de) => circulo >= de).length);
}

export type OQueOferece = {
  fonte: Fonte;
  magia?: string;
  /** O maior círculo que a ficha conjura. */
  circulo?: number;
  /** Tem o Pacto da Corrente. */
  corrente?: boolean;
};

type ParaEscolher = Pick<DadosDaCriatura, "tipo" | "tamanho" | "nd" | "enxame"> & { chave: string };

/** Vazio quando a criatura serve. */
export function motivoDoCompanheiro(c: ParaEscolher, o: OQueOferece): string {
  switch (o.fonte) {
    case "mestre":
      return "";
    case "familiar":
      return DO_FAMILIAR.includes(c.chave) || (o.corrente && DA_CORRENTE.includes(c.chave))
        ? "" : "O familiar só assume algumas formas.";
    case "montaria":
      return DA_MONTARIA.includes(c.chave) ? "" : "A montaria só assume algumas formas.";
    case "patrulha":
      if (c.tipo !== "animal" || c.enxame) return "O companheiro de patrulha é um animal.";
      if (!["Miúdo", "Pequeno", "Médio"].includes(c.tamanho)) return "Ele vai até o tamanho médio.";
      return c.nd > 0.25 ? `É desafio ${nomeDoDesafio(c.nd)}, e ele vai até 1/4.` : "";
    case "convocado": {
      const dados = CONVOCAM[o.magia ?? ""];
      if (!dados?.tipos.includes(c.tipo) || c.enxame) return `Esta magia traz ${dados?.nome ?? "outra coisa"}.`;
      return quantosConvoca(o.magia!, c.nd, o.circulo ?? dados.circulo) > 0
        ? "" : `É desafio ${nomeDoDesafio(c.nd)}, forte demais para a magia.`;
    }
  }
}

/** Age na vez do dono, sem iniciativa própria. */
export const ageJunto = (fonte: Fonte) => fonte === "patrulha" || fonte === "montaria";

/** Com 0 de vida, o corpo desaparece. Os outros ficam caídos. */
export const some = (fonte: Fonte) => fonte === "familiar" || fonte === "montaria" || fonte === "convocado";

const proficienciaDo = (nivel: number) => Math.ceil(nivel / 4) + 1;

const somarEmTudo = (de: Record<string, number> | undefined, n: number) =>
  de && Object.fromEntries(Object.entries(de).map(([chave, valor]) => [chave, valor + n]));

/** Os números que valem com este dono: o de patrulha ganha a proficiência e mais vida. */
export function numerosDoCompanheiro<C extends DadosDaCriatura>(criatura: C, fonte: Fonte, nivel: number): C {
  if (fonte !== "patrulha") return criatura;
  const p = proficienciaDo(nivel);
  return {
    ...criatura,
    ca: criatura.ca + p,
    pv: Math.max(criatura.pv, nivel * 4),
    dadosDeVida: undefined,
    percepcaoPassiva: criatura.percepcaoPassiva + (criatura.pericias?.percepcao === undefined ? 0 : p),
    pericias: somarEmTudo(criatura.pericias, p),
    resistencias: somarEmTudo(criatura.resistencias, p),
    acoes: criatura.acoes.map((a) => ({
      ...a,
      ...(a.acerto !== undefined && { acerto: a.acerto + p }),
      ...(a.acerto !== undefined && a.dano && { dano: somarNoDano(a.dano, p) }),
    })),
  };
}

/** "1" com mais 2 vira "3", e "1d6 + 1" vira "1d6 + 3". */
const somarNoDano = (dano: string, n: number) =>
  /^\d+$/.test(dano) ? String(Number(dano) + n) : somarNaConta(dano, n);

export type Ordem = { nome: string; texto: string };

export const ATACAR: Ordem = { nome: "Atacar", texto: "Role o ataque e o dano dele." };
const AJUDAR: Ordem = { nome: "Ajudar", texto: "Um aliado tem vantagem no próximo teste ou, se ele estiver a até 1,5 m do inimigo, no próximo ataque contra esse inimigo." };
const CORRER: Ordem = { nome: "Correr", texto: "Dobra o quanto ele anda neste turno." };
const DESENGAJAR: Ordem = { nome: "Desengajar", texto: "Ele sai de perto dos inimigos sem sofrer ataque de oportunidade." };
const ESQUIVAR: Ordem = { nome: "Esquivar", texto: "Até o próximo turno dele, quem o ataca tem desvantagem." };

/** O que dá para mandar fazer. A montaria, com alguém montado, só faz três coisas. */
export function ordensDo(fonte: Fonte): Ordem[] {
  if (fonte === "montaria") return [CORRER, DESENGAJAR, ESQUIVAR];
  return [...(fonte === "familiar" ? [] : [ATACAR]), AJUDAR, CORRER, DESENGAJAR, ESQUIVAR];
}

/** Como a ordem ao companheiro de patrulha fica marcada na ação do dono. */
export const ordemDada = (nome: string, ordem: Ordem) => `Mandar ${nome} ${ordem.nome.toLowerCase()}`;
export const mandouCorrer = (nome: string) => ordemDada(nome, CORRER);

export const NOME_DA_FONTE: Record<Fonte, string> = {
  patrulha: "Companheiro de patrulha",
  familiar: "Familiar",
  montaria: "Montaria",
  convocado: "Convocado pela magia",
  mestre: "Dado pelo mestre",
};
