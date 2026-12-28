/** A forma selvagem do druida: o que ele pode virar e o que muda. */
import type { Infer } from "convex/values";
import { pericias } from "../dados/pericias";
import type { vForma } from "../dados/personagem";
import type { DadosDaCriatura } from "../dados/tipos";
import { modificador, nomeDoDesafio, textoDoDeslocamento } from "./criaturas";
import type { FichaMontada } from "./ficha";
import type { numerosDaMesa } from "./mesa";
import { comSinal, nomeDoAtributo } from "./textos";

export type Forma = Infer<typeof vForma>;
export const MAXIMO_DE_FORMAS = 40;

export type Criterios = {
  /** A habilidade que conta os usos. */
  chave: string;
  gasto: "acao" | "bonus";
  desafio: number;
  nada: boolean;
  voa: boolean;
  elementais: boolean;
  horas: number;
  conjura: boolean;
};

/** Indefinido para quem não tem forma selvagem. */
export function criteriosDaForma(ficha: Pick<FichaMontada, "partes" | "nivel" | "removidas">): Criterios | undefined {
  const tem = (chave: string) =>
    !ficha.removidas.includes(chave) &&
    ficha.partes.some((p) => p.efeitos.some((e) => e.tipo === "habilidade" && e.habilidade === chave));
  const daLua = tem("forma-selvagem-de-combate");
  if (!daLua && !tem("forma-selvagem")) return undefined;
  const { nivel } = ficha;
  const comum = nivel >= 8 ? 1 : nivel >= 4 ? 0.5 : 0.25;
  return {
    chave: daLua ? "forma-selvagem-de-combate" : "forma-selvagem",
    gasto: daLua ? "bonus" : "acao",
    desafio: daLua ? Math.max(1, nivel >= 6 ? Math.floor(nivel / 3) : 0) : comum,
    nada: nivel >= 4,
    voa: nivel >= 8,
    elementais: tem("forma-selvagem-elemental"),
    horas: Math.floor(nivel / 2),
    conjura: tem("magias-na-forma-selvagem"),
  };
}

/** Em frases curtas, para a pessoa ver antes de escolher. */
export function textosDosCriterios(c: Criterios): string[] {
  const proibido = [!c.nada && "natação", !c.voa && "voo"].filter(Boolean).join(" nem ");
  return [
    `Desafio de até ${nomeDoDesafio(c.desafio)}${proibido ? `, sem deslocamento de ${proibido}` : ", com qualquer deslocamento"}.`,
    ...(c.elementais ? ["Também os quatro elementais, gastando 2 usos."] : []),
    "Precisa ser um animal que o seu personagem já viu. Isso é com você e o mestre.",
    `Vira com a ${c.gasto === "bonus" ? "ação bônus" : "ação"}, e dura até ${c.horas} ${c.horas === 1 ? "hora" : "horas"}. Volta antes com a ação bônus.`,
  ];
}

/** Vazio quando pode. */
export function motivoDaForma(
  criatura: Pick<DadosDaCriatura, "tipo" | "enxame" | "nd" | "deslocamento">,
  c: Criterios,
): string {
  if (criatura.tipo === "elemental") {
    return c.elementais && criatura.nd === 5 ? "" : "Só o druida do Círculo da Lua vira elemental, a partir do nível 10.";
  }
  if (criatura.tipo !== "animal") return "A forma selvagem é só de animais.";
  if (criatura.enxame) return "Um enxame são muitos animais, e a forma é de um só.";
  if (criatura.nd > c.desafio) {
    return `É desafio ${nomeDoDesafio(criatura.nd)}, e você chega até ${nomeDoDesafio(c.desafio)}.`;
  }
  if (criatura.deslocamento.voar && !c.voa) return "Voa, e isso só a partir do nível 8.";
  if (criatura.deslocamento.nadar && !c.nada) return "Nada, e isso só a partir do nível 4.";
  return "";
}

export const custoDaForma = (criatura: Pick<DadosDaCriatura, "tipo">) => (criatura.tipo === "elemental" ? 2 : 1);

/** A vida que vale agora: a do animal, se houver um. */
export function vidaDeAgora(
  p: { pvAtual?: number; forma?: Forma },
  maximo: number,
): { pv: number; maximo: number; forma?: string } {
  if (p.forma) return { pv: p.forma.pv, maximo: p.forma.maximo, forma: p.forma.nome };
  return { pv: Math.min(p.pvAtual ?? maximo, maximo), maximo };
}

/** O dano come primeiro o PV do animal. O que passar volta para a pessoa. */
export function danoNaForma(forma: Forma, dano: number): { forma: Forma | undefined; sobra: number } {
  return dano < forma.pv
    ? { forma: { ...forma, pv: forma.pv - dano }, sobra: 0 }
    : { forma: undefined, sobra: dano - forma.pv };
}

type Numeros = ReturnType<typeof numerosDaMesa>;

/** Do corpo são Força, Destreza e Constituição. A mente e o treino continuam da pessoa. */
const DO_CORPO = ["forca", "destreza", "constituicao"] as const;

/** Os números da ficha no corpo do animal. Entre o treino dos dois, vale o maior. */
export function numerosNaForma(
  numeros: Numeros,
  animal: DadosDaCriatura & { chave: string; nome: string },
): Numeros {
  const doCorpo = (chave: string) => (DO_CORPO as readonly string[]).includes(chave);
  const muda = (chave: string) => {
    const meu = numeros.atributos.find((a) => a.chave === chave)?.mod ?? 0;
    return doCorpo(chave) ? modificador(animal.atributos[chave as "forca"]) - meu : 0;
  };
  const listaDePericias = numeros.pericias.map((p) => {
    const atributo = pericias[p.chave].atributo;
    const comigo = p.bonus + muda(atributo);
    const doAnimal = animal.pericias?.[p.chave] ?? -Infinity;
    if (doAnimal > comigo) return { ...p, bonus: doAnimal, origem: `É a do animal, ${animal.nome}.` };
    return doCorpo(atributo)
      ? { ...p, bonus: comigo, origem: `${p.origem} Com ${nomeDoAtributo(atributo)} do animal: ${comSinal(comigo)}.` }
      : p;
  });
  return {
    ...numeros,
    ca: { valor: animal.ca, origem: `É a do animal, ${animal.nome}.`, avisos: [] },
    iniciativa: {
      valor: numeros.iniciativa.valor + muda("destreza"),
      origem: `Com a Destreza do animal, ${comSinal(modificador(animal.atributos.destreza))}.`,
    },
    deslocamento: {
      valor: animal.deslocamento.andar,
      origem: `É o do animal, ${animal.nome}: ${textoDoDeslocamento(animal.deslocamento)}.`,
    },
    atributos: numeros.atributos.map((a) => {
      const doAnimal = animal.resistencias?.[a.chave] ?? -Infinity;
      const resistencia = Math.max(a.resistencia + muda(a.chave), doAnimal);
      if (!doCorpo(a.chave)) return { ...a, resistencia };
      const valor = animal.atributos[a.chave];
      return {
        ...a, valor, mod: modificador(valor), resistencia,
        origem: `Valor ${valor}, do animal. O seu é ${a.valor}.`,
      };
    }),
    pericias: listaDePericias,
    percepcaoPassiva: Math.max(numeros.percepcaoPassiva, animal.percepcaoPassiva),
    notaDosAtaques: "",
    ataques: animal.acoes
      .filter((a) => !a.reacao)
      .map((a, i) => ({
        chave: `animal-${i}`,
        nome: a.nome,
        alvo: "",
        acaoBonus: false,
        acerto: a.acerto === undefined ? "" : comSinal(a.acerto),
        dano: a.dano ?? "",
        tipoDeDano: a.tipoDeDano ?? "",
        duasMaos: null,
        uso: a.texto ?? "",
        origem: [a.alcance && `Alcance: ${a.alcance}.`, `É do animal, ${animal.nome}.`].filter(Boolean).join(" "),
      })),
  };
}

/** No corpo de um animal, só quem aprendeu conjura, e sem componentes materiais. */
export const conjuraNaForma = (
  criterios: Criterios | undefined,
  magia: { componentes: { material?: string } } | undefined,
) => !!criterios?.conjura && !magia?.componentes.material;
