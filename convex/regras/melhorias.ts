/**
 * "Atributo ou talento", nos níveis que dão uma melhoria.
 * A resposta é ["forca", "forca"] para +2, ["forca", "destreza"] para +1 em dois,
 * ou ["talento:agarrador"].
 */
import type { Doc } from "../_generated/dataModel";
import type { Atributos } from "./atributos";
import type { Catalogo } from "./ficha";
import { ATRIBUTOS, nomeDoAtributo } from "./textos";

export const LIMITE_COMUM = 20;
const PREFIXO = "talento:";

export type Aumento = { atributo: keyof Atributos; bonus: number; maximo: number };

export const respostaDeTalento = (chave: string) => PREFIXO + chave;

export const talentoDaResposta = (resposta: string[] = []) =>
  resposta.find((r) => r.startsWith(PREFIXO))?.slice(PREFIXO.length);

/** As chaves dos talentos que aparecem nas respostas, para ler só eles do banco. */
export const talentosEscolhidos = (respostas: Record<string, string[]>): string[] => [
  ...new Set(Object.values(respostas).flatMap((r) => talentoDaResposta(r) ?? [])),
];

export const atributosDaResposta = (resposta: string[] = []) =>
  resposta.filter((r) => ATRIBUTOS.some((a) => a.chave === r)).slice(0, 2) as (keyof Atributos)[];

/** Soma sem passar do limite, e sem baixar quem já estava acima dele. */
export const aumentar = (valor: number, { bonus, maximo }: Aumento) =>
  Math.max(valor, Math.min(valor + bonus, maximo));

/**
 * As respostas que valem, sabendo quanto a pessoa já tem.
 * Um talento vale por dois pontos; por isso "faltam" conta de 0 a 2.
 */
export function lerMelhoria(
  resposta: string[] | undefined,
  antes: Atributos | null,
  jaTem: string[],
  catalogo: Pick<Catalogo, "talentos">,
  soTalento = false,
): { validas: string[]; faltam: number; problema: string; talento?: Doc<"talentos"> } {
  const chave = talentoDaResposta(resposta);
  if (chave) {
    const talento = catalogo.talentos.find((t) => t.chave === chave);
    if (!talento) return { validas: [], faltam: 2, problema: "Esse talento não está mais no catálogo." };
    if (jaTem.includes(chave) && !talento.repete) {
      return { validas: [], faltam: 2, problema: `${talento.nome}: você já tem este talento.` };
    }
    return { validas: [respostaDeTalento(chave)], faltam: 0, problema: "", talento };
  }
  if (soTalento) return { validas: [], faltam: 2, problema: "" };
  const validas: string[] = [];
  let problema = "";
  for (const atributo of atributosDaResposta(resposta)) {
    const ja = validas.filter((v) => v === atributo).length;
    if (antes && antes[atributo] + ja >= LIMITE_COMUM) {
      problema = `${nomeDoAtributo(atributo)} não passa de ${LIMITE_COMUM}. Escolha outro.`;
    } else validas.push(atributo);
  }
  return { validas, faltam: 2 - validas.length, problema };
}

/** Vazio quando o personagem cumpre o que o talento pede. */
export function avisoDoTalento(
  { nome, requisito }: Pick<Doc<"talentos">, "nome" | "requisito">,
  atributos: Atributos | null,
  { proficiencias, conjura, nomeDe }: {
    proficiencias: string[];
    conjura: boolean;
    nomeDe: (chave: string) => string;
  },
): string {
  if (!requisito) return "";
  const { atributo, ou, minimo = 0, proficiencia, conjurador } = requisito;
  const pedidos = [atributo, ou].filter((a) => a !== undefined);
  if (atributos && pedidos.length > 0 && pedidos.every((a) => atributos[a] < minimo)) {
    return pedidos.length === 1
      ? `${nome} pede ${nomeDoAtributo(pedidos[0])} ${minimo}, e a sua é ${atributos[pedidos[0]]}.`
      : `${nome} pede ${pedidos.map(nomeDoAtributo).join(" ou ")} ${minimo}.`;
  }
  if (proficiencia && !proficiencias.includes(proficiencia)) {
    return `${nome} pede proficiência em ${nomeDe(proficiencia).toLowerCase()}.`;
  }
  if (conjurador && !conjura) return `${nome} pede saber conjurar ao menos uma magia.`;
  return "";
}
