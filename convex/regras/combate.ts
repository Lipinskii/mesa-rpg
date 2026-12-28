/** A ordem e os turnos do combate. Só contas, sem banco. */
import type { Infer } from "convex/values";
import type { vCombatente } from "../dados/combate";

export type Combatente = Infer<typeof vCombatente>;
export type Estado = "bem" | "ferido" | "caido";
export type Vez = { vez?: number; rodada: number };

export const ACABOU_DE_MUDAR = "A vez já mudou. Confira a ordem antes de tocar de novo.";
export const MAXIMO_DE_COMBATENTES = 100;

export const estadoDe = (pv: number, maximo: number): Estado =>
  pv <= 0 ? "caido" : pv * 2 <= maximo ? "ferido" : "bem";

export type Turno<C extends Combatente> = {
  grupo: number;
  iniciativa: number;
  bonus: number;
  membros: C[];
};

/** Quem age junto vira um turno só. Quem ainda não tem iniciativa fica fora. */
export function ordemDoCombate<C extends Combatente>(combatentes: C[]): Turno<C>[] {
  const turnos = new Map<number, Turno<C>>();
  for (const c of combatentes) {
    if (c.iniciativa === undefined) continue;
    const turno = turnos.get(c.grupo);
    if (turno) turno.membros.push(c);
    else {
      turnos.set(c.grupo, {
        grupo: c.grupo, iniciativa: c.iniciativa, bonus: c.bonus, membros: [c],
      });
    }
  }
  return [...turnos.values()].sort(
    (a, b) => b.iniciativa - a.iniciativa || b.bonus - a.bonus || a.grupo - b.grupo,
  );
}

/** Inimigos caídos perdem a vez. Personagem caído não: ele ainda joga pela própria vida. */
const age = (turno: Turno<Combatente>) =>
  turno.membros.some((c) => c.tipo === "personagem" || (c.pv ?? 1) > 0);

/** O primeiro turno de quem ainda pode agir. */
export const primeiraVez = (ordem: Turno<Combatente>[]) => ordem.find(age)?.grupo;

/** Para onde vai a vez. Ao passar do último, começa outra rodada. */
export function vezSeguinte(ordem: Turno<Combatente>[], { vez, rodada }: Vez): Vez {
  const aqui = ordem.findIndex((t) => t.grupo === vez);
  if (aqui < 0) return { vez: primeiraVez(ordem), rodada };
  for (let passo = 1; passo <= ordem.length; passo++) {
    const posicao = aqui + passo;
    const turno = ordem[posicao % ordem.length];
    if (age(turno)) {
      return { vez: turno.grupo, rodada: rodada + (posicao >= ordem.length ? 1 : 0) };
    }
  }
  return { vez, rodada };
}

/** Desfaz um toque a mais. No começo do combate não há para onde voltar. */
export function vezAnterior(ordem: Turno<Combatente>[], { vez, rodada }: Vez): Vez {
  const aqui = ordem.findIndex((t) => t.grupo === vez);
  for (let passo = 1; aqui >= 0 && passo <= ordem.length; passo++) {
    const posicao = aqui - passo;
    if (posicao < 0 && rodada <= 1) break;
    const turno = ordem[(posicao + ordem.length) % ordem.length];
    if (age(turno)) return { vez: turno.grupo, rodada: rodada - (posicao < 0 ? 1 : 0) };
  }
  return { vez, rodada };
}

/** Os jogadores só conhecem quem já agiu, ou quem o mestre revelou. */
export const conhecido = (c: Combatente) => !c.escondido && !!c.apareceu;

/** Os nomes que faltam para "Goblin", quando já existem Goblin 1 e Goblin 2. */
export function nomesDoGrupo(nome: string, quantidade: number, existentes: string[]): string[] {
  const numeros = existentes.flatMap((n) => {
    if (n === nome) return [1];
    const resto = n.startsWith(`${nome} `) ? n.slice(nome.length + 1) : "";
    return /^\d+$/.test(resto) ? [Number(resto)] : [];
  });
  const maior = Math.max(0, ...numeros);
  if (quantidade === 1 && maior === 0) return [nome];
  return Array.from({ length: quantidade }, (_, i) => `${nome} ${maior + i + 1}`);
}

/** Os nomes de um turno em uma linha: "Goblin 1 a 4" ou "Nim". */
export function nomeDoTurno(nomes: string[]): string {
  if (nomes.length < 2) return nomes[0] ?? "";
  const partes = nomes.map((n) => /^(.*) (\d+)$/.exec(n));
  const base = partes[0]?.[1];
  if (base && partes.every((p) => p?.[1] === base)) {
    const numeros = partes.map((p) => Number(p![2])).sort((a, b) => a - b);
    const seguidos = numeros.every((n, i) => i === 0 || n === numeros[i - 1] + 1);
    if (seguidos && numeros.length > 2) return `${base} ${numeros[0]} a ${numeros.at(-1)}`;
    return `${base} ${numeros.slice(0, -1).join(", ")} e ${numeros.at(-1)}`;
  }
  return `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`;
}
