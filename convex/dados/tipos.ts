import { v } from "convex/values";
import type { Infer } from "convex/values";

export const vAtributo = v.union(
  v.literal("forca"),
  v.literal("destreza"),
  v.literal("constituicao"),
  v.literal("inteligencia"),
  v.literal("sabedoria"),
  v.literal("carisma"),
);

export const vEfeito = v.union(
  v.object({
    tipo: v.literal("atributo"),
    atributo: vAtributo,
    bonus: v.number(),
    // Até onde o atributo pode chegar. Sem valor, 20. O da raça não tem limite.
    maximo: v.optional(v.number()),
  }),
  // Proficiência em mais um teste de resistência.
  v.object({ tipo: v.literal("resistencia"), atributo: vAtributo, habilidade: v.string() }),
  // Soma ao deslocamento de quem não usa armadura pesada.
  v.object({ tipo: v.literal("deslocamentoExtra"), metros: v.number(), habilidade: v.string() }),
  v.object({ tipo: v.literal("deslocamento"), metros: v.number() }),
  v.object({ tipo: v.literal("idioma"), idioma: v.string() }),
  v.object({ tipo: v.literal("proficiencia"), em: v.string() }),
  v.object({ tipo: v.literal("pvPorNivel"), bonus: v.number() }),
  v.object({
    tipo: v.literal("ca"),
    base: v.number(),
    somar: v.array(vAtributo),
    // Se o jogador tirar esta habilidade da ficha, a CA deixa de valer.
    habilidade: v.optional(v.string()),
  }),
  v.object({ tipo: v.literal("habilidade"), habilidade: v.string() }),
  v.object({
    tipo: v.literal("magia"),
    magia: v.string(),
    // A partir de qual nível do personagem. Sem valor, assim que ganha o efeito.
    nivel: v.optional(v.number()),
  }),
  v.object({ tipo: v.literal("texto"), nome: v.string(), texto: v.string() }),
);

export const vEscolha = v.object({
  chave: v.string(),
  titulo: v.string(),
  tipo: v.union(
    v.literal("idioma"),
    v.literal("pericia"),
    v.literal("ferramenta"),
    v.literal("truque"),
    v.literal("especializacao"),
    v.literal("subclasse"),
    v.literal("opcao"),
    v.literal("idioma-ou-ferramenta"),
    // +2 em um atributo, +1 em dois ou um talento.
    v.literal("melhoria"),
  ),
  quantas: v.number(),
  opcoes: v.optional(v.array(v.string())),
  classe: v.optional(v.string()),
  efeitosPorOpcao: v.optional(v.record(v.string(), v.array(vEfeito))),
});

export const vNivel = v.object({
  nivel: v.number(),
  efeitos: v.array(vEfeito),
  escolhas: v.array(vEscolha),
  espacos: v.optional(v.array(v.number())),
});

export const vOpcaoDeEquipamento = v.object({
  itens: v.array(v.object({ item: v.string(), quantidade: v.number() })),
  escolher: v.optional(v.object({ categoria: v.string(), quantidade: v.number() })),
});

export const camposDaClasse = {
  equipamento: v.array(v.object({ chave: v.string(), opcoes: v.array(vOpcaoDeEquipamento) })),
  dadoDeVida: v.number(),
  resistencias: v.array(vAtributo),
  ouroInicial: v.object({ dados: v.number(), faces: v.number(), vezes: v.number() }),
  conjuracao: v.optional(v.object({ atributo: vAtributo, prepara: v.boolean() })),
  niveis: v.array(vNivel),
};

export const camposDaHabilidade = {
  acao: v.union(
    v.literal("acao"),
    v.literal("bonus"),
    v.literal("reacao"),
    v.literal("passiva"),
    v.literal("especial"),
  ),
  // Sem limite a partir de um nível: "quantos" vale -1.
  usos: v.optional(v.array(v.object({ nivel: v.number(), quantos: v.number() }))),
  // O que cresce com o nível, como "2d6". Vale a última linha alcançada.
  porNivel: v.optional(v.array(v.object({ nivel: v.number(), valor: v.string() }))),
  voltaNo: v.optional(v.union(v.literal("curto"), v.literal("longo"))),
};

export const vPropriedade = v.union(
  v.literal("acuidade"),
  v.literal("alcance"),
  v.literal("arremesso"),
  v.literal("duas-maos"),
  v.literal("especial"),
  v.literal("leve"),
  v.literal("municao"),
  v.literal("pesada"),
  v.literal("recarga"),
  v.literal("versatil"),
);

export const camposDoItem = {
  categoria: v.string(),
  preco: v.number(),
  peso: v.number(),
  dano: v.optional(
    v.object({ dados: v.string(), tipo: v.string(), versatil: v.optional(v.string()) }),
  ),
  propriedades: v.optional(v.array(vPropriedade)),
  alcance: v.optional(v.object({ normal: v.number(), longo: v.number() })),
  ca: v.optional(
    v.union(
      v.object({ base: v.number(), maximoDestreza: v.optional(v.number()) }),
      v.object({ bonus: v.number() }),
    ),
  ),
  forcaMinima: v.optional(v.number()),
  atrapalhaFurtividade: v.optional(v.boolean()),
  metal: v.optional(v.boolean()),
  conteudo: v.optional(v.array(v.object({ item: v.string(), quantidade: v.number() }))),
  // Itens que lançam magias, como varinhas. "voltam" explica como as cargas são repostas.
  magias: v.optional(v.array(v.string())),
  cargas: v.optional(v.object({ total: v.number(), voltam: v.string() })),
  // Itens mágicos. Os de vestir só valem em uso; os de sintonia, também sintonizados.
  vestivel: v.optional(v.boolean()),
  sintonia: v.optional(v.boolean()),
  soConjurador: v.optional(v.boolean()),
  bonus: v.optional(
    v.object({
      ca: v.optional(v.number()),
      resistencias: v.optional(v.number()),
      semArmaduraNemEscudo: v.optional(v.boolean()),
    }),
  ),
};

/** Uma magia ou habilidade que o jogador escreveu. */
export const vPoderProprio = v.object({
  nome: v.string(),
  resumo: v.string(),
  usos: v.optional(v.number()),
  voltaNo: camposDaHabilidade.voltaNo,
});

/** Um item que o jogador inventou. Fica inteiro na ficha, fora do catálogo. */
export const vItemProprio = v.object({
  nome: v.string(),
  resumo: v.string(),
  categoria: v.string(),
  peso: v.optional(v.number()),
  dano: camposDoItem.dano,
  propriedades: camposDoItem.propriedades,
  ca: camposDoItem.ca,
  alcance: camposDoItem.alcance,
  vestivel: camposDoItem.vestivel,
  sintonia: camposDoItem.sintonia,
  bonus: camposDoItem.bonus,
});

export const camposDaMagia = {
  circulo: v.number(),
  escola: v.union(
    v.literal("abjuracao"),
    v.literal("adivinhacao"),
    v.literal("conjuracao"),
    v.literal("encantamento"),
    v.literal("evocacao"),
    v.literal("ilusao"),
    v.literal("necromancia"),
    v.literal("transmutacao"),
  ),
  tempo: v.string(),
  alcance: v.string(),
  duracao: v.string(),
  concentracao: v.optional(v.boolean()),
  ritual: v.optional(v.boolean()),
  componentes: v.object({
    verbal: v.optional(v.boolean()),
    somatico: v.optional(v.boolean()),
    material: v.optional(v.string()),
    precoDoMaterial: v.optional(v.number()),
    consomeMaterial: v.optional(v.boolean()),
  }),
  emNivelMaior: v.optional(v.string()),
  // Truques que atacam. O dano cresce com o nível do personagem.
  ataque: v.optional(
    v.object({
      corpo: v.optional(v.boolean()),
      dano: v.array(v.object({ nivel: v.number(), dados: v.string() })),
      tipo: v.string(),
    }),
  ),
  classes: v.array(v.string()),
};

export const camposDoTalento = {
  // Só avisa: o jogador pode pegar mesmo assim, e o mestre vê a marca.
  requisito: v.optional(v.object({ atributo: vAtributo, minimo: v.number() })),
  efeitos: v.array(vEfeito),
  escolhas: v.array(vEscolha),
};

export const camposDoAntecedente = {
  ouro: v.optional(v.number()),
  efeitos: v.array(vEfeito),
  escolhas: v.array(vEscolha),
  itens: v.array(v.object({ item: v.string(), quantidade: v.number() })),
};

export const camposComuns = {
  chave: v.string(),
  nome: v.string(),
  resumo: v.string(),
  fonte: v.string(),
  arquivado: v.boolean(),
  editado: v.optional(v.boolean()),
  campanhaId: v.optional(v.id("campanhas")),
};

export type Efeito = Infer<typeof vEfeito>;
export type Escolha = Infer<typeof vEscolha>;
export type Nivel = Infer<typeof vNivel>;
