/** Preenche os níveis de quem conjura, pelas tabelas das classes que já existem. */
import { GRUPO_DE_MAGIAS, comEspacos, comMeiosEspacos } from "../dados/moldes";
import type { Escolha, Nivel } from "../dados/tipos";

export const RITMOS = {
  completo: "Do nível 1 ao 20, como o mago e o clérigo",
  meio: "Metade, a partir do nível 2, como o paladino",
  "meio-cedo": "Metade, já a partir do nível 1",
  terco: "Um terço, a partir do nível 3, como o Cavaleiro arcano",
  pacto: "Poucos espaços fortes, como o bruxo",
} as const;
export type Ritmo = keyof typeof RITMOS;

const vazio = (nivel: number): Nivel => ({ nivel, efeitos: [], escolhas: [] });

export function espacosNoNivel(ritmo: Ritmo, n: number): number[] | undefined {
  switch (ritmo) {
    case "completo":
      return comEspacos(vazio(n)).espacos;
    case "meio":
      return comMeiosEspacos(vazio(n)).espacos;
    case "meio-cedo":
      return comEspacos(vazio(Math.ceil(n / 2))).espacos;
    case "terco":
      return n < 3 ? undefined : comEspacos(vazio(Math.ceil(n / 3))).espacos;
    case "pacto": {
      const circulo = Math.min(5, Math.ceil(n / 2));
      const quantos = n === 1 ? 1 : n < 11 ? 2 : n < 17 ? 3 : 4;
      return Array.from({ length: circulo }, (_, i) => (i + 1 === circulo ? quantos : 0));
    }
  }
}

const daqui = (tabela: number[]) => (n: number) => tabela[n - 1];
/** Quantas magias se conhece em cada nível. */
export const APRENDE = {
  prepara: { nome: "Prepara todo dia, da lista inteira", total: () => 0 },
  grimorio: { nome: "Guarda em um grimório, como o mago", total: (n: number) => 4 + 2 * n },
  bardo: {
    nome: "Conhece muitas, como o bardo",
    total: daqui([4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22]),
  },
  feiticeiro: {
    nome: "Conhece poucas, como o feiticeiro",
    total: daqui([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15]),
  },
  bruxo: {
    nome: "Conhece poucas, como o bruxo",
    total: daqui([2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15]),
  },
  patrulheiro: {
    nome: "Conhece bem poucas, como o patrulheiro",
    total: daqui([0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11]),
  },
  terco: {
    nome: "Conhece bem poucas, como o Cavaleiro arcano",
    total: daqui([0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13]),
  },
} as const;
export type Aprende = keyof typeof APRENDE;

/** Os truques no começo. Mais um no nível 4 e outro no 10. */
export const QUANTOS_TRUQUES = [0, 1, 2, 3, 4] as const;

const AUTOMATICAS = /^(classe-truques|classe-truque-\d+|magias-\d+|troca-magias-\d+)$/;

export type Conjura = { ritmo: Ritmo; aprende: Aprende; truques: number; lista: string; nomeDaLista: string };

/** As escolhas de magia que o app monta sozinho em um nível. */
function escolhasDoNivel(n: number, inicio: number, c: Conjura): Escolha[] {
  const { lista, nomeDaLista } = c;
  const escolhas: Escolha[] = [];
  const truques = n === inicio ? c.truques : c.truques > 0 && n > inicio && (n === 4 || n === 10) ? 1 : 0;
  if (truques > 0) {
    escolhas.push({
      chave: n === inicio ? "classe-truques" : `classe-truque-${n}`,
      titulo: n === inicio ? `Truques de ${nomeDaLista}` : `Mais um truque de ${nomeDaLista} (nível ${n})`,
      tipo: "truque", quantas: truques, classe: lista,
    });
  }
  const { total } = APRENDE[c.aprende];
  const antes = n > inicio ? total(n - 1) : 0;
  const novas = n < inicio ? 0 : total(n) - antes;
  if (novas > 0) {
    escolhas.push({
      chave: `magias-${n}`,
      titulo: c.aprende === "grimorio"
        ? `Magias para o grimório (nível ${n})`
        : `${novas === 1 ? "Magia nova" : "Magias novas"} de ${nomeDaLista} (nível ${n})`,
      tipo: "magia", quantas: novas, classe: lista, grupo: GRUPO_DE_MAGIAS,
    });
  }
  if (antes > 0 && c.aprende !== "grimorio") {
    escolhas.push({
      chave: `troca-magias-${n}`, titulo: "Trocar uma magia (opcional)", tipo: "troca", quantas: 2, grupo: GRUPO_DE_MAGIAS,
    });
  }
  return escolhas;
}

/** Troca só o que o app montou: o que foi escrito à mão nos níveis continua. */
export function comConjuracao(niveis: Nivel[], conjura: Conjura | null): Nivel[] {
  const inicio = [1, 2, 3].find((n) => conjura && espacosNoNivel(conjura.ritmo, n)) ?? 1;
  const porNumero = new Map(niveis.map((n) => [n.nivel, n]));
  const todos = conjura ? Array.from({ length: 20 }, (_, i) => i + 1) : niveis.map((n) => n.nivel);
  return todos.flatMap((n) => {
    const atual = porNumero.get(n);
    const { espacos: _, ...resto } = atual ?? vazio(n);
    void _;
    const feitas = resto.escolhas.filter((e) => !AUTOMATICAS.test(e.chave));
    const espacos = conjura ? espacosNoNivel(conjura.ritmo, n) : undefined;
    const novas = conjura ? escolhasDoNivel(n, inicio, conjura) : [];
    if (!atual && !espacos && novas.length === 0) return [];
    return [{ ...resto, escolhas: [...feitas, ...novas], ...(espacos && { espacos }) }];
  });
}

/** O que os níveis já têm, para abrir o formulário com a opção certa. Nulo se foi feito à mão. */
export function lerConjuracao(
  niveis: Nivel[], lista: string, { prepara, grimorio }: { prepara: boolean; grimorio?: boolean },
): { ritmo: Ritmo; aprende: Aprende; truques: number } | null {
  const por = new Map(niveis.map((n) => [n.nivel, n]));
  const ritmo = (Object.keys(RITMOS) as Ritmo[]).find((r) =>
    Array.from({ length: 20 }, (_, i) => i + 1).every(
      (n) => JSON.stringify(por.get(n)?.espacos ?? null) === JSON.stringify(espacosNoNivel(r, n) ?? null),
    ),
  );
  if (!ritmo) return null;
  const doNivel = (n: number, teste: (e: Escolha) => boolean) =>
    (por.get(n)?.escolhas ?? []).filter(teste).reduce((soma, e) => soma + e.quantas, 0);
  const truques = [1, 2, 3].map((n) => doNivel(n, (e) => e.chave === "classe-truques")).find((q) => q > 0) ?? 0;
  const conhecidas = (n: number) =>
    Array.from({ length: n }, (_, i) => doNivel(i + 1, (e) => /^magias-\d+$/.test(e.chave) && e.classe === lista))
      .reduce((a, b) => a + b, 0);
  const aprende = grimorio
    ? "grimorio"
    : prepara
      ? "prepara"
      : (["bruxo", "feiticeiro", "bardo", "patrulheiro", "terco"] as const).find((a) =>
          // O bardo, no nível 10, ganha as novas de outro jeito.
          [6, ...(a === "bardo" ? [9] : [10])].every((n) => conhecidas(n) === APRENDE[a].total(n)),
        );
  return aprende ? { ritmo, aprende, truques: Math.min(4, truques) } : null;
}
