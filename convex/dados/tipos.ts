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
    // Vale até com armadura pesada, como no talento Mobilidade.
    comPesada: v.optional(v.boolean()),
  }),
  // Soma na iniciativa: um número, um atributo, ou os dois.
  v.object({
    tipo: v.literal("iniciativa"),
    bonus: v.optional(v.number()),
    atributo: v.optional(vAtributo),
    habilidade: v.string(),
  }),
  v.object({ tipo: v.literal("percepcaoPassiva"), bonus: v.number(), habilidade: v.string() }),
  // Soma o atributo no dano dos truques de uma lista, como a de clérigo.
  v.object({
    tipo: v.literal("danoDeTruque"),
    lista: v.string(),
    atributo: vAtributo,
    habilidade: v.string(),
  }),
  // O dado do soco de quem não é monge.
  v.object({ tipo: v.literal("desarmado"), dado: v.string(), habilidade: v.string() }),
  // Mais usos de uma habilidade. Quem não a tem passa a ter, só com estes usos.
  v.object({ tipo: v.literal("maisUsos"), habilidade: v.string(), quantos: v.number() }),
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
      // +1 na CA com uma arma em cada mão, mesmo que não sejam leves.
      v.literal("ambidestro"),
      // Até +3 de Destreza, e sem atrapalhar a furtividade.
      v.literal("armadura-media"),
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
    // Quantos usos ela gasta, como 2 pontos de chi. Sem valor, 1.
    custo: v.optional(v.number()),
    // Gastando mais, ela sai em um círculo maior: quanto custa cada um, e o máximo por nível.
    maisForte: v.optional(
      v.object({
        porCirculo: v.number(),
        ate: v.array(v.object({ nivel: v.number(), total: v.number() })),
      }),
    ),
    atributo: v.optional(vAtributo),
    // Só dá para conjurar como ritual.
    soRitual: v.optional(v.boolean()),
    // Entra no grimório, e ainda precisa ser preparada.
    noGrimorio: v.optional(v.boolean()),
    // Não pede foco nem bolsa de componentes.
    semMaterial: v.optional(v.boolean()),
  }),
  // Entra na lista da classe: ainda é preciso aprender ou preparar.
  v.object({ tipo: v.literal("magiaNaLista"), magia: v.string() }),
  v.object({ tipo: v.literal("texto"), nome: v.string(), texto: v.string() }),
);

export const vEscola = v.union(
  v.literal("abjuracao"),
  v.literal("adivinhacao"),
  v.literal("conjuracao"),
  v.literal("encantamento"),
  v.literal("evocacao"),
  v.literal("ilusao"),
  v.literal("necromancia"),
  v.literal("transmutacao"),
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
    v.literal("pericia-ou-ferramenta"),
    // +2 em um atributo, +1 em dois ou um talento.
    v.literal("melhoria"),
    // Uma magia que passa a ser conhecida, ou que entra no grimório.
    v.literal("magia"),
    // Ao subir de nível, troca uma opção do mesmo grupo por outra. Não é obrigatória.
    v.literal("troca"),
  ),
  quantas: v.number(),
  opcoes: v.optional(v.array(v.string())),
  // Nas ferramentas e armas: qualquer item destas categorias.
  categorias: v.optional(v.array(v.string())),
  // Como cada opção aparece, quando ela não é um item, uma perícia ou uma habilidade.
  nomes: v.optional(v.record(v.string(), v.object({ nome: v.string(), resumo: v.string() }))),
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
  // Só destas escolas, como as do Cavaleiro Arcano.
  escolas: v.optional(v.array(vEscola)),
  // Uma que já está no grimório e passa a sair sem gastar espaço, contada no "recurso".
  doGrimorio: v.optional(v.boolean()),
  // E ainda fica sempre preparada, fora do limite.
  semprePronta: v.optional(v.boolean()),
  // Só nos truques: os que pedem uma jogada de ataque.
  comAtaque: v.optional(v.boolean()),
  // Só nas perícias: a proficiência já conta em dobro.
  dobro: v.optional(v.boolean()),
  // Só nas melhorias: um talento, sem a opção de aumentar atributos.
  soTalento: v.optional(v.boolean()),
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

export const vGrupoDeEquipamento = v.object({
  chave: v.string(),
  // O título na tela. Os que se repetem nas classes já têm nome no app.
  nome: v.optional(v.string()),
  opcoes: v.array(vOpcaoDeEquipamento),
});

export const vConjuracao = v.object({
  atributo: vAtributo,
  prepara: v.boolean(),
  // De qual classe é a lista de magias, quando não é a própria.
  lista: v.optional(v.string()),
  // A lista de uma classe nova. Estas entram nela, além das que já dizem ser da classe.
  magias: v.optional(v.array(v.string())),
  // Prepara com metade do nível, como o paladino.
  metade: v.optional(v.boolean()),
  // Só prepara o que está no grimório.
  grimorio: v.optional(v.boolean()),
  // Poucos espaços, todos do mesmo círculo, que voltam no descanso curto.
  pacto: v.optional(v.boolean()),
  ritual: v.optional(v.boolean()),
  // A categoria dos focos que a classe usa. A bolsa de componentes sempre serve.
  foco: v.optional(v.string()),
});

export const camposDaClasse = {
  equipamento: v.array(vGrupoDeEquipamento),
  dadoDeVida: v.number(),
  resistencias: v.array(vAtributo),
  ouroInicial: v.object({ dados: v.number(), faces: v.number(), vezes: v.number() }),
  // Os atributos que mais importam, para orientar quem está começando.
  principais: v.optional(v.array(vAtributo)),
  conjuracao: v.optional(vConjuracao),
  niveis: v.array(vNivel),
};

export const camposDaSubclasse = {
  classe: v.string(),
  // Para quem só conjura por causa da subclasse. Os espaços ficam nos níveis dela.
  conjuracao: v.optional(vConjuracao),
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
  // Com mais de um atributo, vale o maior.
  cd: v.optional(v.union(vAtributo, v.array(vAtributo))),
  // Esconde esta outra na ficha, porque a nova já diz tudo o que ela dizia.
  substitui: v.optional(v.string()),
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
  // O item que a arma dispara, como "flecha".
  municao: v.optional(v.string()),
  forcaMinima: v.optional(v.number()),
  atrapalhaFurtividade: v.optional(v.boolean()),
  metal: v.optional(v.boolean()),
  // Só nos mágicos: "incomum", "raro"...
  raridade: v.optional(v.string()),
  // O +1, +2 ou +3 de uma arma, armadura ou escudo. Entra na mochila já somando.
  magico: v.optional(v.number()),
  conteudo: v.optional(v.array(v.object({ item: v.string(), quantidade: v.number() }))),
  // Itens que lançam magias, como varinhas. "voltam" explica como as cargas são repostas.
  magias: v.optional(v.array(v.string())),
  cargas: v.optional(v.object({ total: v.number(), voltam: v.string() })),
  // Quantas cargas cada magia gasta. Sem valor, 1. Com "sobeAte", cada carga a mais sobe um círculo.
  custos: v.optional(
    v.record(v.string(), v.object({ cargas: v.number(), sobeAte: v.optional(v.number()) })),
  ),
  // Com qual arma comum ela se parece, para valer a mesma proficiência.
  base: v.optional(v.string()),
  // Enquanto vale, o atributo passa a ser este, se for maior que o da pessoa.
  atributos: v.optional(v.record(v.string(), v.number())),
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
  escola: vEscola,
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
  // Truques que causam dano. Ele cresce com o nível do personagem.
  ataque: v.optional(
    v.object({
      corpo: v.optional(v.boolean()),
      // O alvo resiste com este atributo, no lugar de você rolar para acertar.
      resiste: v.optional(vAtributo),
      dano: v.array(v.object({ nivel: v.number(), dados: v.string() })),
      tipo: v.string(),
    }),
  ),
  classes: v.array(v.string()),
};

export const camposDoTalento = {
  // Só avisa: o jogador pode pegar mesmo assim, e o mestre vê a marca.
  requisito: v.optional(
    v.object({
      atributo: v.optional(vAtributo),
      // Vale ter este no lugar do primeiro.
      ou: v.optional(vAtributo),
      minimo: v.optional(v.number()),
      proficiencia: v.optional(v.string()),
      conjurador: v.optional(v.boolean()),
    }),
  ),
  // Dá para pegar mais de uma vez, com outra escolha.
  repete: v.optional(v.boolean()),
  efeitos: v.array(vEfeito),
  escolhas: v.array(vEscolha),
};

export const camposDoAntecedente = {
  ouro: v.optional(v.number()),
  efeitos: v.array(vEfeito),
  escolhas: v.array(vEscolha),
  itens: v.array(v.object({ item: v.string(), quantidade: v.number() })),
  // O que o jogador escolhe, como "um instrumento musical".
  equipamento: v.optional(v.array(vGrupoDeEquipamento)),
};

export const camposComuns = {
  chave: v.string(),
  nome: v.string(),
  resumo: v.string(),
  fonte: v.string(),
  arquivado: v.boolean(),
  editado: v.optional(v.boolean()),
  campanhaId: v.optional(v.id("campanhas")),
  // Os jogadores não veem nas listas, até o mestre entregar ou mostrar.
  soDoMestre: v.optional(v.boolean()),
};

export type Efeito = Infer<typeof vEfeito>;
export type Escolha = Infer<typeof vEscolha>;
export type Nivel = Infer<typeof vNivel>;

const vAtributosDaCriatura = v.object({
  forca: v.number(),
  destreza: v.number(),
  constituicao: v.number(),
  inteligencia: v.number(),
  sabedoria: v.number(),
  carisma: v.number(),
});

/** Um animal ou um monstro. */
export const camposDaCriatura = {
  tipo: v.string(), // "animal", "morto-vivo"...
  enxame: v.optional(v.boolean()),
  tamanho: v.string(),
  nd: v.number(), // 0.25 é o desafio 1/4
  ca: v.number(),
  pv: v.number(),
  dadosDeVida: v.optional(v.string()),
  percepcaoPassiva: v.number(),
  // Em metros.
  deslocamento: v.object({
    andar: v.number(),
    escalar: v.optional(v.number()),
    nadar: v.optional(v.number()),
    voar: v.optional(v.number()),
    cavar: v.optional(v.number()),
  }),
  atributos: vAtributosDaCriatura,
  // O bônus inteiro, já com a proficiência.
  pericias: v.optional(v.record(v.string(), v.number())),
  resistencias: v.optional(v.record(v.string(), v.number())),
  sentidos: v.optional(v.string()),
  defesas: v.optional(v.string()),
  tracos: v.optional(v.array(v.object({ nome: v.string(), texto: v.string() }))),
  acoes: v.array(
    v.object({
      nome: v.string(),
      acerto: v.optional(v.number()),
      alcance: v.optional(v.string()),
      dano: v.optional(v.string()),
      tipoDeDano: v.optional(v.string()),
      texto: v.optional(v.string()),
      reacao: v.optional(v.boolean()),
    }),
  ),
};

export const vCriatura = v.object(camposDaCriatura);
export type DadosDaCriatura = Infer<typeof vCriatura>;
export type Criatura = DadosDaCriatura & { chave: string; nome: string; resumo: string };
