import { pericias } from "../dados/pericias";
import type { Efeito } from "../dados/tipos";
import type { Atributos } from "./atributos";
import type { Catalogo } from "./ficha";
import type { DadosDoItem } from "./mesa";


export const ATRIBUTOS: { chave: keyof Atributos; nome: string }[] = [
  { chave: "forca", nome: "Força" },
  { chave: "destreza", nome: "Destreza" },
  { chave: "constituicao", nome: "Constituição" },
  { chave: "inteligencia", nome: "Inteligência" },
  { chave: "sabedoria", nome: "Sabedoria" },
  { chave: "carisma", nome: "Carisma" },
];

const PROPRIEDADES: Record<string, string> = {
  acuidade: "acuidade",
  alcance: "alcance",
  arremesso: "arremesso",
  "duas-maos": "duas mãos",
  especial: "especial",
  leve: "leve",
  municao: "munição",
  pesada: "pesada",
  recarga: "recarga",
};

const DANOS: Record<string, string> = {
  concussao: "concussão",
  corte: "corte",
  perfuracao: "perfuração",
  eletrico: "eletricidade",
  fogo: "fogo",
  frio: "frio",
  necrotico: "energia necrótica",
};

const GRUPOS_DE_EQUIPAMENTO: Record<string, string> = {
  arma: "Arma",
  "segunda-arma": "Segunda arma",
  "escudo-ou-arma": "Escudo ou arma",
  pacote: "Pacote",
  fixo: "Você também recebe",
};

const OPCOES: Record<string, string> = {
  artico: "Ártico",
  costa: "Costa",
  deserto: "Deserto",
  floresta: "Floresta",
  montanha: "Montanha",
  pantano: "Pântano",
  pradaria: "Pradaria",
};

export const nomeDoDano = (tipo: string) => DANOS[tipo] ?? tipo;
export const comSinal = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
/** "1d8 + 3", ou só "1d8" quando não há o que somar. */
export const somarNoDado = (dados: string, soma: number) =>
  soma === 0 ? dados : `${dados} ${soma < 0 ? "−" : "+"} ${Math.abs(soma)}`;
export const emNumero = (n: number) => String(n).replace(".", ",");
/** 1250 cobres viram "12 PO e 5 PP". */
export function escreverPreco(cobres: number): string {
  const partes = [];
  const ouro = Math.floor(cobres / 100);
  const prata = Math.floor((cobres % 100) / 10);
  const cobre = Math.round((cobres % 10) * 100) / 100;
  if (ouro) partes.push(`${ouro} PO`);
  if (prata) partes.push(`${prata} PP`);
  if (cobre) partes.push(`${emNumero(cobre)} PC`);
  return juntar(partes);
}

/** 7.125 vira "7,13 kg". */
export const emQuilos = (kg: number) => `${emNumero(Math.round(kg * 100) / 100)} kg`;

export const semAcento = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

/** Acha "Cota de malha" com "cota malha", em qualquer ordem e sem acento. */
export const combina = (nome: string, busca: string) =>
  semAcento(busca)
    .split(/\s+/)
    .every((palavra) => semAcento(nome).includes(palavra));

/** Lê "1.000" como mil. O que não for um inteiro vira NaN. */
export function lerInteiro(texto: string): number {
  const limpo = texto.trim();
  if (/^\d+$/.test(limpo)) return Number(limpo);
  if (/^\d{1,3}(\.\d{3})+$/.test(limpo)) return Number(limpo.replaceAll(".", ""));
  return NaN;
}

export const nomeDaMedida = (metros: number) => `${emNumero(metros)} m`;
export const nomeDoAtributo = (chave: string) =>
  ATRIBUTOS.find((a) => a.chave === chave)?.nome ?? chave;
export const nomeDoGrupo = (chave: string) => GRUPOS_DE_EQUIPAMENTO[chave] ?? chave;
export const nomeDaOpcao = (chave: string) => OPCOES[chave] ?? chave;

export function juntar(partes: string[]): string {
  if (partes.length < 2) return partes.join("");
  return `${partes.slice(0, -1).join(", ")} e ${partes[partes.length - 1]}`;
}

/** O nome de uma perícia, de um item ou de uma categoria. */
export function nomeDe(chave: string, catalogo: Catalogo): string {
  return (
    pericias[chave]?.nome ??
    catalogo.itens.find((i) => i.chave === chave)?.nome ??
    catalogo.categorias.find((c) => c.chave === chave)?.nome ??
    chave
  );
}

/** "Armas marciais, corpo a corpo" */
export function nomeDaCategoria(chave: string, catalogo: Catalogo): string {
  const nome = nomeDe(chave, catalogo);
  const ehArma = chave.startsWith("armas-") && !nome.startsWith("Armas");
  return ehArma ? `Armas ${nome.charAt(0).toLowerCase()}${nome.slice(1)}` : nome;
}

export function descreverItem(item: DadosDoItem): string {
  const partes: string[] = [];
  if (item.dano) {
    const tipo = DANOS[item.dano.tipo] ?? item.dano.tipo;
    partes.push(`${item.dano.dados} de ${tipo}`);
    if (item.dano.versatil) partes.push(`${item.dano.versatil} com as duas mãos`);
  }
  if (item.ca) {
    partes.push("bonus" in item.ca ? `+${item.ca.bonus} na CA` : `CA ${item.ca.base}`);
  }
  for (const propriedade of item.propriedades ?? []) {
    if (propriedade !== "versatil") partes.push(PROPRIEDADES[propriedade]);
  }
  if (item.alcance) {
    partes.push(`${emNumero(item.alcance.normal)}/${emNumero(item.alcance.longo)} m`);
  }
  return partes.join(", ");
}

export function descreverEfeito(
  efeito: Efeito,
  catalogo: Catalogo,
): { nome: string; texto: string } {
  switch (efeito.tipo) {
    case "atributo":
      return { nome: nomeDoAtributo(efeito.atributo), texto: `${comSinal(efeito.bonus)}.` };
    case "resistencia":
      return {
        nome: "Resistência",
        texto: `Proficiência em resistências de ${nomeDoAtributo(efeito.atributo)}.`,
      };
    case "deslocamentoExtra":
      return { nome: "Deslocamento", texto: `Mais ${emNumero(efeito.metros)} m sem armadura pesada.` };
    case "deslocamento":
      return { nome: "Deslocamento", texto: `${emNumero(efeito.metros)} m.` };
    case "idioma":
      return { nome: "Idioma", texto: `${efeito.idioma}.` };
    case "proficiencia":
      return { nome: "Proficiência", texto: `${nomeDe(efeito.em, catalogo)}.` };
    case "pvPorNivel":
      return { nome: "Pontos de vida", texto: `${comSinal(efeito.bonus)} por nível.` };
    case "ca":
      return {
        nome: "CA sem armadura",
        texto: `${efeito.base} mais ${juntar(efeito.somar.map(nomeDoAtributo))}.`,
      };
    case "habilidade": {
      const habilidade = catalogo.habilidades.find((h) => h.chave === efeito.habilidade);
      return { nome: habilidade?.nome ?? efeito.habilidade, texto: habilidade?.resumo ?? "" };
    }
    case "magia": {
      const magia = catalogo.magias.find((m) => m.chave === efeito.magia);
      return { nome: magia?.nome ?? efeito.magia, texto: "Sempre preparada, fora do limite." };
    }
    case "texto":
      return { nome: efeito.nome, texto: efeito.texto };
  }
}

/** Os efeitos em linhas, com idiomas e proficiências reunidos em uma linha só. */
export function descreverEfeitos(efeitos: Efeito[], catalogo: Catalogo) {
  const linhas = efeitos
    .filter((e) => !["idioma", "proficiencia", "resistencia", "deslocamentoExtra"].includes(e.tipo))
    .map((e) => descreverEfeito(e, catalogo));
  const idiomas = efeitos.flatMap((e) => (e.tipo === "idioma" ? [e.idioma] : []));
  const proficiencias = efeitos.flatMap((e) =>
    e.tipo === "proficiencia" ? [nomeDe(e.em, catalogo)] : [],
  );
  if (idiomas.length) linhas.push({ nome: "Idiomas", texto: `${juntar(idiomas)}.` });
  if (proficiencias.length) {
    linhas.push({ nome: "Proficiências", texto: `${juntar([...new Set(proficiencias)])}.` });
  }
  return linhas;
}
