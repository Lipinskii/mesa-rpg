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
  // Soma o atributo em todos os testes de resistência, pelo menos 1.
  v.object({ tipo: v.literal("somaNasResistencias"), atributo: vAtributo, habilidade: v.string() }),
  // Soma ao deslocamento de quem não usa armadura pesada.
  v.object({
    tipo: v.literal("deslocamentoExtra"),
    metros: v.number(),
    habilidade: v.string(),
    // Só vale sem armadura nenhuma e sem escudo.
    semArmadura: v.optional(v.boolean()),
  }),
  // Metade da proficiência nos testes de atributo em que ela ainda não entra.
  v.object({
    tipo: v.literal("meiaProficiencia"),
    habilidade: v.string(),
    // Sem valor, vale para todos os atributos.
    atributos: v.optional(v.array(vAtributo)),
    paraCima: v.optional(v.boolean()),
  }),
  // Estilos de luta que mudam as contas dos ataques ou da CA.
  v.object({
    tipo: v.literal("estilo"),
    estilo: v.union(
      v.literal("arquearia"),
      v.literal("defesa"),
      v.literal("duas-armas"),
      v.literal("duelismo"),
    ),
    habilidade: v.string(),
  }),
  // Destreza e um dado maior nos golpes desarmados e nas armas de monge.
  v.object({ tipo: v.literal("artesMarciais"), dado: v.string(), habilidade: v.string() }),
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
    semEscudo: v.optional(v.boolean()),
  }),
  v.object({ tipo: v.literal("habilidade"), habilidade: v.string() }),
  v.object({
    tipo: v.literal("magia"),
    magia: v.string(),
    // A partir de qual nível do personagem. Sem valor, assim que ganha o efeito.
    nivel: v.optional(v.number()),
    // A habilidade que conta os usos, quando a magia não gasta espaço.
    recurso: v.optional(v.string()),
    atributo: v.optional(vAtributo),
  }),
  // Entra na lista da classe: ainda é preciso aprender ou preparar.
  v.object({ tipo: v.literal("magiaNaLista"), magia: v.string() }),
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
    // Uma magia que passa a ser conhecida, ou que entra no grimório.
    v.literal("magia"),
    // Ao subir de nível, troca uma opção do mesmo grupo por outra. Não é obrigatória.
    v.literal("troca"),
  ),
  quantas: v.number(),
  opcoes: v.optional(v.array(v.string())),
  classe: v.optional(v.string()),
  efeitosPorOpcao: v.optional(v.record(v.string(), v.array(vEfeito))),
  // Cada opção é a chave de uma habilidade, e escolher dá a habilidade.
  daHabilidade: v.optional(v.boolean()),
  // Escolhas do mesmo grupo não repetem opções entre si.
  grupo: v.optional(v.string()),
  // O que é preciso para uma opção aparecer.
  requisitos: v.optional(
    v.record(v.string(), v.object({ nivel: v.optional(v.number()), opcao: v.optional(v.string()) })),
  ),
  // A escolha só existe para quem tem esta opção, como o Pacto do Tomo.
  seOpcao: v.optional(v.string()),
  // Só nas magias. Sem "classe", valem as de todas.
  circulo: v.optional(v.number()),
  soRituais: v.optional(v.boolean()),
  recurso: v.optional(v.string()),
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
  // Só para quem tem esta proficiência.
  pede: v.optional(v.string()),
});

export const camposDaClasse = {
  equipamento: v.array(v.object({ chave: v.string(), opcoes: v.array(vOpcaoDeEquipamento) })),
  dadoDeVida: v.number(),
  resistencias: v.array(vAtributo),
  ouroInicial: v.object({ dados: v.number(), faces: v.number(), vezes: v.number() }),
  // Os atributos que mais importam, para orientar quem está começando.
  principais: v.optional(v.array(vAtributo)),
  conjuracao: v.optional(
    v.object({
      atributo: vAtributo,
      prepara: v.boolean(),
      // Prepara com metade do nível, como o paladino.
      metade: v.optional(v.boolean()),
      // Só prepara o que está no grimório.
      grimorio: v.optional(v.boolean()),
      // Poucos espaços, todos do mesmo círculo, que voltam no descanso curto.
      pacto: v.optional(v.boolean()),
      ritual: v.optional(v.boolean()),
      // A categoria dos focos que a classe usa. A bolsa de componentes sempre serve.
      foco: v.optional(v.string()),
    }),
  ),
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
  // A CD para resistir é 8 mais a proficiência e este atributo.
  cd: v.optional(vAtributo),
  // Soma o modificador deste atributo aos usos, com pelo menos 1.
  usosSomam: v.optional(vAtributo),
  // O que cresce com o nível, como "2d6". Vale a última linha alcançada.
  porNivel: v.optional(v.array(v.object({ nivel: v.number(), valor: v.string() }))),
  voltaNo: v.optional(v.union(v.literal("curto"), v.literal("longo"))),
  // A partir deste nível, os usos também voltam no descanso curto.
  voltaNoCurtoDesde: v.optional(v.number()),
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
