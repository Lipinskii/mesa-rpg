import { vArea } from "./dados/desenho";
import { vGrade } from "./dados/mapa";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { camposDoCombatente } from "./dados/combate";
import { camposDoCompanheiro } from "./dados/companheiros";
import { camposDaCriacao, vAjuste, vConcentracao, vEstadoDoDescanso, vForma, vMorte } from "./dados/personagem";
import {
  camposComuns,
  camposDaClasse,
  camposDaCriatura,
  camposDaHabilidade,
  camposDaMagia,
  camposDaSubclasse,
  camposDoAntecedente,
  camposDoItem,
  camposDoTalento,
  vEfeito,
  vEscolha,
  vItemProprio,
  vPoderProprio,
} from "./dados/tipos";

export default defineSchema({
  users: defineTable({
    nome: v.string(),
    email: v.optional(v.string()),
    entraComSenha: v.optional(v.boolean()),
    senhaProvisoria: v.optional(v.boolean()),
    // Cadastra o conteúdo dos livros, que vale para todas as campanhas.
    cuidaDoCatalogo: v.optional(v.boolean()),
  }),

  campanhas: defineTable({
    nome: v.string(),
    mestreId: v.id("users"),
    codigo: v.string(),
    mapaNaMesa: v.optional(v.id("mapas")), // o que aparece na TV e nos celulares
    miniaturasNaTv: v.optional(v.boolean()), // sem valor, ligadas
    imagemNaTv: v.optional(v.id("anexos")), // no lugar do mapa
    encerrada: v.optional(v.boolean()), // só para consulta, até o mestre reabrir
  }).index("por_codigo", ["codigo"]),

  participacoes: defineTable({
    campanhaId: v.id("campanhas"),
    usuarioId: v.id("users"),
    papel: v.union(v.literal("mestre"), v.literal("jogador")),
  })
    .index("por_usuario", ["usuarioId"])
    .index("por_campanha_e_usuario", ["campanhaId", "usuarioId"]),

  racas: defineTable({
    ...camposComuns,
    racaMae: v.optional(v.string()),
    efeitos: v.array(vEfeito),
    escolhas: v.array(vEscolha),
  }).index("por_chave", ["campanhaId", "chave"]),

  classes: defineTable({
    ...camposComuns,
    ...camposDaClasse,
  }).index("por_chave", ["campanhaId", "chave"]),

  subclasses: defineTable({
    ...camposComuns,
    ...camposDaSubclasse,
  }).index("por_chave", ["campanhaId", "chave"]),

  habilidades: defineTable({
    ...camposComuns,
    ...camposDaHabilidade,
    // O que foi cadastrado junto com ela, como a raça que a dá.
    dona: v.optional(v.string()),
  }).index("por_chave", ["campanhaId", "chave"]),

  categorias: defineTable({
    ...camposComuns,
    mae: v.optional(v.string()),
  }).index("por_chave", ["campanhaId", "chave"]),

  itens: defineTable({
    ...camposComuns,
    ...camposDoItem,
  })
    .index("por_chave", ["campanhaId", "chave"])
    .index("por_categoria", ["campanhaId", "categoria"]),

  magias: defineTable({
    ...camposComuns,
    ...camposDaMagia,
  })
    .index("por_chave", ["campanhaId", "chave"])
    .index("por_circulo", ["campanhaId", "circulo"]),

  antecedentes: defineTable({
    ...camposComuns,
    ...camposDoAntecedente,
  }).index("por_chave", ["campanhaId", "chave"]),

  talentos: defineTable({
    ...camposComuns,
    ...camposDoTalento,
  }).index("por_chave", ["campanhaId", "chave"]),

  criaturas: defineTable({
    ...camposComuns,
    ...camposDaCriatura,
  }).index("por_chave", ["campanhaId", "chave"]),

  personagens: defineTable({
    ...camposDaCriacao,
    donoId: v.id("users"),
    campanhaId: v.optional(v.id("campanhas")),
    estado: v.union(v.literal("rascunho"), v.literal("pronto")),
    // Preenchidos quando a ficha é concluída.
    pvAtual: v.optional(v.number()),
    pvTemporario: v.optional(v.number()),
    // Quanto já foi gasto de cada recurso, como "espaco:1", "habilidade:furia" e "dados-de-vida".
    gastos: v.optional(v.record(v.string(), v.number())),
    // O que um item em uso fixa, como a Força de um cinto de gigante. Muda junto com a mochila.
    atributosDeItens: v.optional(v.record(v.string(), v.number())),
    exaustao: v.optional(v.number()), // de 0 a 6
    condicoes: v.optional(v.array(v.string())),
    concentracao: v.optional(vConcentracao),
    forma: v.optional(vForma),
    formas: v.optional(v.array(v.string())), // os animais que o druida escolheu usar
    morte: v.optional(vMorte), // só conta enquanto o PV é 0
    // Até este nível, vale o que está em pvPorNivel, mesmo se o mestre trocou o método.
    pvFixosAte: v.optional(v.number()),
    ajustes: v.optional(v.array(vAjuste)),
    // Depois de um descanso longo, até o jogador concluir a preparação.
    trocaLiberada: v.optional(v.boolean()),
    // O último descanso, para dar para desfazer.
    descanso: v.optional(
      v.object({
        tipo: v.union(v.literal("curto"), v.literal("longo")),
        quando: v.number(),
        antes: vEstadoDoDescanso,
        depois: vEstadoDoDescanso,
      }),
    ),
    // Habilidades da raça, da classe ou do antecedente que o jogador tirou da ficha.
    habilidadesRemovidas: v.optional(v.array(v.string())),
    dinheiro: v.optional(
      v.object({
        platina: v.number(),
        ouro: v.number(),
        electro: v.number(),
        prata: v.number(),
        cobre: v.number(),
      }),
    ),
  })
    .index("por_dono", ["donoId"])
    .index("por_campanha", ["campanhaId"]),

  itensDoPersonagem: defineTable({
    personagemId: v.id("personagens"),
    item: v.string(),
    quantidade: v.number(),
    emUso: v.boolean(),
    // Quantas unidades estão nas mãos. Sem valor, uma.
    naMao: v.optional(v.number()),
    bonus: v.optional(v.number()), // +1, +2 ou +3
    sintonizado: v.optional(v.boolean()),
    // Preenchido quando o item não é do catálogo; aí "item" fica vazio.
    proprio: v.optional(vItemProprio),
    cargasGastas: v.optional(v.number()),
    // Saiu da ficha, mas ainda dá para devolver.
    removidoEm: v.optional(v.number()),
  }).index("por_personagem", ["personagemId"]),

  // As que não vêm da raça, da classe nem do antecedente.
  habilidadesDoPersonagem: defineTable({
    personagemId: v.id("personagens"),
    habilidade: v.string(),
    fonte: v.string(),
    foraDasRegras: v.optional(v.string()),
    propria: v.optional(vPoderProprio),
    removidoEm: v.optional(v.number()),
  }).index("por_personagem", ["personagemId"]),

  // Só o dono lê e escreve aqui. Nunca vai junto com a ficha.
  anotacoes: defineTable({
    personagemId: v.id("personagens"),
    titulo: v.string(),
    texto: v.string(),
    removidaEm: v.optional(v.number()),
  }).index("por_personagem", ["personagemId"]),

  mudancasDoMestre: defineTable({
    personagemId: v.id("personagens"),
    campo: v.string(),
    de: v.string(),
    para: v.string(),
    quando: v.number(),
  }).index("por_personagem", ["personagemId"]),

  magiasDoPersonagem: defineTable({
    personagemId: v.id("personagens"),
    magia: v.string(),
    fonte: v.string(),
    preparada: v.union(v.literal("sempre"), v.literal("sim"), v.literal("nao")),
    // Só nas que entraram depois da criação.
    foraDasRegras: v.optional(v.string()), // o motivo, quando foi adicionada mesmo assim
    propria: v.optional(vPoderProprio), // aí "magia" fica vazio
    removidoEm: v.optional(v.number()),
  }).index("por_personagem", ["personagemId"]),

  companheiros: defineTable(camposDoCompanheiro).index("por_personagem", ["personagemId"]),

  // Um por campanha. Encerrar apaga.
  combates: defineTable({
    campanhaId: v.id("campanhas"),
    estado: v.union(v.literal("preparando"), v.literal("rodando")),
    rodada: v.number(),
    vez: v.optional(v.number()), // o grupo de quem está agindo
    proximoGrupo: v.number(),
    // As últimas vezes, para dar para voltar.
    anteriores: v.optional(v.array(v.object({ vez: v.number(), rodada: v.number() }))),
  }).index("por_campanha", ["campanhaId"]),

  combatentes: defineTable(camposDoCombatente)
    .index("por_combate", ["combateId"])
    .index("por_companheiro", ["companheiroId"])
    .index("por_personagem", ["personagemId"]),

  mapas: defineTable({
    campanhaId: v.id("campanhas"),
    nome: v.string(),
    arquivoId: v.id("_storage"),
    miniatura: v.string(), // uma imagem bem pequena, para a lista não baixar os mapas
    largura: v.number(), // em pontos da imagem, como a altura e o grid
    altura: v.number(),
    grade: v.optional(vGrade),
  })
    .index("por_campanha", ["campanhaId"])
    .index("por_arquivo", ["arquivoId"]),

  desenhos: defineTable({
    mapaId: v.id("mapas"),
    autorId: v.id("users"),
    cor: v.string(),
    traco: v.optional(v.string()), // os pontos do risco, como "10 20 30 40"
    area: v.optional(vArea), // no lugar do risco
  })
    .index("por_mapa", ["mapaId"])
    .index("por_mapa_e_autor", ["mapaId", "autorId"]),

  documentos: defineTable({
    campanhaId: v.id("campanhas"),
    titulo: v.string(),
    texto: v.string(),
  }).index("por_campanha", ["campanhaId"]),

  anexos: defineTable({
    documentoId: v.id("documentos"),
    arquivoId: v.id("_storage"),
    largura: v.number(), // no PDF, as da primeira página
    altura: v.number(),
    paginas: v.optional(v.number()), // só nos PDFs
    nome: v.optional(v.string()),
  })
    .index("por_documento", ["documentoId"])
    .index("por_arquivo", ["arquivoId"]),

  entregas: defineTable({
    documentoId: v.id("documentos"),
    campanhaId: v.id("campanhas"),
    usuarioId: v.id("users"),
    visto: v.boolean(),
    por: v.optional(v.id("users")), // o jogador que mostrou; sem valor, foi o mestre
  })
    .index("por_documento", ["documentoId", "usuarioId"])
    .index("por_campanha_e_usuario", ["campanhaId", "usuarioId", "visto"]),
});
