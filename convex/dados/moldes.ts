/** Peças que se repetem em todas as classes. */
import type { ObjectType } from "convex/values";
import type { Efeito, Escolha, Nivel, camposDaClasse, camposDaSubclasse } from "./tipos";

export type Classe = { chave: string; nome: string; resumo: string } & ObjectType<
  typeof camposDaClasse
>;
export type Subclasse = { chave: string; nome: string; resumo: string } & ObjectType<
  typeof camposDaSubclasse
>;

/** "a b c" vira uma proficiência em cada. */
export const proficiencias = (chaves: string): Efeito[] =>
  chaves.split(" ").map((em) => ({ tipo: "proficiencia", em }));

export const daHabilidade = (...chaves: string[]): Efeito[] =>
  chaves.map((habilidade) => ({ tipo: "habilidade", habilidade }));

/** Um nível que só dá habilidades. */
export const comHabilidades = (nivel: number, ...habilidades: string[]): Nivel => ({
  nivel,
  efeitos: daHabilidade(...habilidades),
  escolhas: [],
});

export const melhoria = (nivel: number): Escolha => ({
  chave: `melhoria-${nivel}`,
  titulo: "Atributo ou talento",
  tipo: "melhoria",
  quantas: 2,
});

/** O nível de aumentar atributos, com o que mais ele der. */
export const comMelhoria = (nivel: number, ...habilidades: string[]): Nivel => ({
  ...comHabilidades(nivel, ...habilidades),
  escolhas: [melhoria(nivel)],
});

/** Espaços de magia de quem conjura desde o nível 1. */
const ESPACOS = [
  [2],
  [3],
  [4, 2],
  [4, 3],
  [4, 3, 2],
  [4, 3, 3],
  [4, 3, 3, 1],
  [4, 3, 3, 2],
  [4, 3, 3, 3, 1],
  [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1],
];

export const comEspacos = (nivel: Nivel): Nivel => ({
  ...nivel,
  espacos: ESPACOS[nivel.nivel - 1],
});

/** O paladino e o patrulheiro andam na metade da velocidade, a partir do 2º nível. */
export const comMeiosEspacos = (nivel: Nivel): Nivel =>
  nivel.nivel < 2 ? nivel : { ...nivel, espacos: ESPACOS[Math.ceil(nivel.nivel / 2) - 1] };

export const pericias = (quantas: number, opcoes: string): Escolha => ({
  chave: "classe-pericias",
  titulo: "Perícias da classe",
  tipo: "pericia",
  quantas,
  opcoes: opcoes.split(" "),
});

export const subclasse = (titulo: string): Escolha => ({
  chave: "subclasse",
  titulo,
  tipo: "subclasse",
  quantas: 1,
});

const NOMES: Record<string, string> = {
  bardo: "bardo",
  bruxo: "bruxo",
  clerigo: "clérigo",
  druida: "druida",
  feiticeiro: "feiticeiro",
  mago: "mago",
  patrulheiro: "patrulheiro",
};

export const truques = (classe: string, quantas: number): Escolha => ({
  chave: "classe-truques",
  titulo: `Truques de ${NOMES[classe]}`,
  tipo: "truque",
  quantas,
  classe,
});

export const maisUmTruque = (classe: string, nivel: number): Escolha => ({
  chave: `classe-truque-${nivel}`,
  titulo: `Mais um truque de ${NOMES[classe]} (nível ${nivel})`,
  tipo: "truque",
  quantas: 1,
  classe,
});

export const GRUPO_DE_MAGIAS = "magias";

/** As magias que se aprende em um nível, ou que entram no grimório. */
export const magiasNovas = (classe: string, nivel: number, quantas: number): Escolha => ({
  chave: `magias-${nivel}`,
  titulo:
    classe === "mago"
      ? `Magias para o grimório (nível ${nivel})`
      : `${quantas === 1 ? "Magia nova" : "Magias novas"} de ${NOMES[classe]} (nível ${nivel})`,
  tipo: "magia",
  quantas,
  classe,
  grupo: GRUPO_DE_MAGIAS,
});

/** Uma magia do grimório que passa a sair sem gastar espaço. */
export const doGrimorio = (chave: string, titulo: string, circulo: number, recurso: string): Escolha => ({
  chave,
  titulo,
  tipo: "magia",
  quantas: 1,
  classe: "mago",
  circulo,
  recurso,
  doGrimorio: true,
});

export const trocarMagia = (nivel: number): Escolha => ({
  chave: `troca-magias-${nivel}`,
  titulo: "Trocar uma magia (opcional)",
  tipo: "troca",
  quantas: 2,
  grupo: GRUPO_DE_MAGIAS,
});

/** Junta escolhas a um nível. */
export const mais = (nivel: Nivel, escolhas: Escolha[], efeitos: Efeito[] = []): Nivel => ({
  ...nivel,
  efeitos: [...nivel.efeitos, ...efeitos],
  escolhas: [...nivel.escolhas, ...escolhas],
});

/**
 * Soma as magias conhecidas a cada nível, pela tabela da classe.
 * Do segundo nível com magias em diante, também dá para trocar uma.
 */
export const comMagiasConhecidas = (
  classe: string,
  tabela: number[],
  niveis: Nivel[],
  semNovas: number[] = [],
): Nivel[] =>
  niveis.map((nivel, i) => {
    const antes = tabela[i - 1] ?? 0;
    const novas = semNovas.includes(nivel.nivel) ? 0 : tabela[i] - antes;
    return mais(nivel, [
      ...(novas > 0 ? [magiasNovas(classe, nivel.nivel, novas)] : []),
      ...(antes > 0 ? [trocarMagia(nivel.nivel)] : []),
    ]);
  });

/** Um item, uma quantidade: "flecha:20 aljava". */
export const itens = (texto: string) =>
  texto.split(" ").map((parte) => {
    const [item, quantidade = "1"] = parte.split(":");
    return { item, quantidade: Number(quantidade) };
  });

/** Magias sempre preparadas da subclasse, por nível: { 1: "bencao curar-ferimentos" }. */
export const sempreProntas = (porNivel: Record<number, string>, nivel: number): Efeito[] =>
  (porNivel[nivel] ?? "")
    .split(" ")
    .filter(Boolean)
    .map((magia) => ({ tipo: "magia", magia }));

const ESTILOS = {
  arquearia: "estilo-arquearia",
  defesa: "estilo-defesa",
  "duas-armas": "estilo-duas-armas",
  duelismo: "estilo-duelismo",
} as const;

/** A escolha de estilo de luta. Proteção e Armas grandes não mudam as contas. */
export const estiloDeLuta = (chave: string, titulo: string, quais: string): Escolha => {
  const opcoes = quais.split(" ").map((q) => `estilo-${q}`);
  return {
    chave,
    titulo,
    tipo: "opcao",
    quantas: 1,
    daHabilidade: true,
    grupo: "estilos",
    opcoes,
    efeitosPorOpcao: Object.fromEntries(
      Object.entries(ESTILOS)
        .filter(([, habilidade]) => opcoes.includes(habilidade))
        .map(([estilo, habilidade]) => [
          habilidade,
          [{ tipo: "estilo", estilo: estilo as keyof typeof ESTILOS, habilidade }],
        ]),
    ),
  };
};
