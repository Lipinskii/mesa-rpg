/** As sub-raças e os antecedentes do Livro do Jogador que não estão nas regras gratuitas. */
import type { antecedentes } from "../antecedentes";
import { daHabilidade, itens, proficiencias } from "../moldes";
import { pericias } from "../pericias";
import type { racas } from "../racas";
import type { Efeito, Escolha } from "../tipos";

type Raca = (typeof racas)[number];
type Antecedente = (typeof antecedentes)[number];
type Atributo = Extract<Efeito, { tipo: "atributo" }>["atributo"];

const texto = (nome: string, descricao: string): Efeito => ({ tipo: "texto", nome, texto: descricao });
const bonus = (atributo: Atributo, quanto: number): Efeito => ({ tipo: "atributo", atributo, bonus: quanto });
const ATRIBUTOS: Atributo[] = ["forca", "destreza", "constituicao", "inteligencia", "sabedoria", "carisma"];

export const racasDoLivro: Raca[] = [
  {
    chave: "humano-variante", nome: "Humano variante", resumo: "Troca o +1 em tudo por uma perícia e um talento. Combine com o mestre.",
    efeitos: [{ tipo: "deslocamento", metros: 9 }, { tipo: "idioma", idioma: "Comum" }],
    escolhas: [
      { chave: "variante-atributos", titulo: "+1 em dois atributos", tipo: "opcao", quantas: 2, opcoes: ATRIBUTOS, efeitosPorOpcao: Object.fromEntries(ATRIBUTOS.map((a) => [a, [bonus(a, 1)]])) },
      { chave: "raca-idioma", titulo: "Idioma extra", tipo: "idioma", quantas: 1 },
      { chave: "variante-pericia", titulo: "Uma perícia da raça", tipo: "pericia", quantas: 1, opcoes: Object.keys(pericias) },
      { chave: "variante-talento", titulo: "Talento da raça", tipo: "melhoria", quantas: 1, soTalento: true },
    ],
  },
  {
    chave: "anao-da-montanha", nome: "Anão da montanha", resumo: "Forte e acostumado a lutar de armadura.", racaMae: "anao", escolhas: [],
    efeitos: [bonus("forca", 2), ...proficiencias("armaduras-leves armaduras-medias")],
  },
  {
    chave: "elfo-da-floresta", nome: "Elfo da floresta", resumo: "Rápido, atento e difícil de ver na mata.", racaMae: "elfo", escolhas: [],
    efeitos: [
      bonus("sabedoria", 1), ...proficiencias("espada-longa espada-curta arco-curto arco-longo"), { tipo: "deslocamento", metros: 10.5 },
      texto("Máscara da natureza", "Pode tentar se esconder só com folhagem, chuva forte, neve, névoa ou outro fenômeno natural."),
    ],
  },
  {
    chave: "elfo-negro", nome: "Elfo negro (drow)", resumo: "Vem do mundo subterrâneo, com magia própria.", racaMae: "elfo", escolhas: [],
    efeitos: [
      bonus("carisma", 1), ...proficiencias("rapieira espada-curta besta-de-mao"),
      texto("Visão no escuro superior", "Sua visão no escuro alcança 36 m."),
      texto("Sensibilidade à luz solar", "Desvantagem em ataques e em Percepção visual quando você, o alvo ou o que tenta ver está sob luz direta do sol."),
      ...daHabilidade("magia-drow-fogo-das-fadas", "magia-drow-escuridao"),
      { tipo: "magia", magia: "luzes-dancantes", atributo: "carisma" },
      { tipo: "magia", magia: "fogo-das-fadas", nivel: 3, recurso: "magia-drow-fogo-das-fadas", atributo: "carisma" },
      { tipo: "magia", magia: "escuridao", nivel: 5, recurso: "magia-drow-escuridao", atributo: "carisma" },
    ],
  },
  {
    chave: "halfling-robusto", nome: "Halfling robusto", resumo: "Resistente, com um toque de sangue anão.", racaMae: "halfling", escolhas: [],
    efeitos: [bonus("constituicao", 1), texto("Resistência a veneno", "Vantagem para resistir a venenos, e sofre metade do dano de veneno.")],
  },
  {
    chave: "gnomo-da-floresta", nome: "Gnomo da floresta", resumo: "Ilusionista nato e amigo dos bichos pequenos.", racaMae: "gnomo", escolhas: [],
    efeitos: [
      bonus("destreza", 1), { tipo: "magia", magia: "ilusao-menor", atributo: "inteligencia" },
      texto("Falar com animais pequenos", "Com sons e gestos, comunica ideias simples a animais Pequenos ou menores."),
    ],
  },
];

const idiomas = (quantas: number): Escolha => ({ chave: "antecedente-idiomas", titulo: quantas > 1 ? "Idiomas" : "Idioma", tipo: "idioma", quantas });
const ferramenta = (titulo: string, categoria: string): Escolha => ({ chave: "antecedente-ferramenta", titulo, tipo: "ferramenta", quantas: 1, categorias: [categoria] });
const ARTESAO = ferramenta("Proficiência em uma ferramenta de artesão", "ferramentas-de-artesao");
const JOGO = ferramenta("Proficiência em um jogo", "jogos");
const INSTRUMENTO = ferramenta("Proficiência em um instrumento", "instrumentos");
/** Um item que o jogador escolhe na etapa de equipamento. */
const umItem = (nome: string, categoria: string): Antecedente["equipamento"] => [
  { chave: "a-escolher", nome, opcoes: [{ itens: [], escolher: { categoria, quantidade: 1 } }] },
];

const antecedente = (
  chave: string, nome: string, resumo: string, ouro: number, sabe: string, [caracteristica, descricao]: [string, string],
  escolhas: Escolha[], comeca: string, equipamento?: Antecedente["equipamento"],
): Antecedente => ({
  chave, nome, resumo, ouro, escolhas, itens: itens(comeca), equipamento,
  efeitos: [...proficiencias(sabe), texto(caracteristica, descricao)],
});

export const antecedentesDoLivro: Antecedente[] = [
  antecedente("artesao-de-guilda", "Artesão de guilda", "Você tem um ofício e uma guilda por trás.", 15, "intuicao persuasao",
    ["Associados da guilda", "A guilda dá cama e comida, defende você na justiça se houver motivo e abre portas com gente poderosa. Custa 5 PO por mês."],
    [idiomas(1), ARTESAO], "carta-de-apresentacao roupas-de-viajante bolsa", umItem("Suas ferramentas de artesão", "ferramentas-de-artesao")),
  antecedente("artista", "Artista", "Você vive do palco e do público.", 15, "acrobacia atuacao kit-de-disfarce",
    ["Pela demanda popular", "Sempre acha onde se apresentar, em troca de cama e comida. Quem já viu você costuma tratá-lo bem."],
    [INSTRUMENTO], "presente-de-um-admirador fantasia bolsa", umItem("Seu instrumento", "instrumentos")),
  antecedente("charlatao", "Charlatão", "Você vive de enganar os outros.", 15, "enganacao prestidigitacao kit-de-disfarce kit-de-falsificacao",
    ["Identidade falsa", "Você tem uma segunda identidade, com documentos e conhecidos, e falsifica papéis e letras de que já viu um exemplo."],
    [], "roupas-finas kit-de-disfarce ferramentas-de-trapaca bolsa"),
  antecedente("criminoso", "Criminoso", "Você já viveu fora da lei.", 15, "enganacao furtividade ferramentas-de-ladrao",
    ["Contato criminal", "Você tem um contato de confiança no submundo e sabe mandar e receber recados dele, mesmo de longe."],
    [JOGO], "pe-de-cabra roupas-comuns bolsa"),
  antecedente("eremita", "Eremita", "Você passou anos longe de todos.", 5, "medicina religiao kit-de-herbalismo",
    ["Descoberta", "No isolamento, você descobriu algo único e poderoso. Combine com o mestre o que é."],
    [idiomas(1)], "porta-mapas cobertor roupas-comuns kit-de-herbalismo"),
  antecedente("forasteiro", "Forasteiro", "Você cresceu longe da civilização.", 10, "atletismo sobrevivencia",
    ["Andarilho", "Você lembra bem de mapas e terrenos e, onde a terra permite, acha comida e água por dia para si e mais cinco pessoas."],
    [idiomas(1), INSTRUMENTO], "bordao armadilha-de-caca trofeu-de-um-animal roupas-de-viajante bolsa"),
  antecedente("heroi-do-povo", "Herói do povo", "Gente simples que um dia fez algo grande.", 10, "lidar-com-animais sobrevivencia veiculos-terrestres",
    ["Hospitalidade rústica", "O povo simples esconde, abriga e protege você, desde que isso não ponha a vida deles em risco."],
    [ARTESAO], "pa panela-de-ferro roupas-comuns bolsa", umItem("Suas ferramentas de artesão", "ferramentas-de-artesao")),
  antecedente("marinheiro", "Marinheiro", "Você passou anos no mar.", 10, "atletismo percepcao ferramentas-de-navegacao veiculos-aquaticos",
    ["Passagem de navio", "Você consegue viagem de graça para si e o grupo em um navio conhecido, ajudando no trabalho. A rota e o prazo são do capitão."],
    [], "clava corda-de-seda amuleto-da-sorte roupas-comuns bolsa"),
  antecedente("nobre", "Nobre", "Você nasceu com título e privilégios.", 25, "historia persuasao",
    ["Posição privilegiada", "A alta sociedade recebe você, o povo faz de tudo para agradar, e um nobre da região aceita uma audiência."],
    [idiomas(1), JOGO], "roupas-finas anel-de-sinete pergaminho-de-linhagem bolsa"),
  antecedente("orfao", "Órfão", "Você cresceu sozinho nas ruas.", 10, "furtividade prestidigitacao kit-de-disfarce ferramentas-de-ladrao",
    ["Segredos da cidade", "Fora de combate, você e quem você guia cruzam a cidade no dobro da velocidade, por passagens que ninguém nota."],
    [], "faca-pequena mapa-da-cidade-natal rato-de-estimacao lembranca-dos-pais roupas-comuns bolsa"),
  antecedente("sabio", "Sábio", "Você dedicou a vida aos livros.", 10, "arcanismo historia",
    ["Pesquisador", "Quando não sabe algo, você costuma saber onde ou com quem descobrir. Certos segredos podem ser difíceis ou impossíveis de alcançar."],
    [idiomas(2)], "tinta pena-de-escrever faca-pequena carta-de-um-colega roupas-comuns bolsa"),
  antecedente("soldado", "Soldado", "Você serviu em um exército.", 10, "atletismo intimidacao veiculos-terrestres",
    ["Patente militar", "Soldados do seu antigo exército respeitam a sua patente. Você pode pedir equipamento simples ou cavalos por um tempo e entrar em acampamentos amigos."],
    [JOGO], "insignia-de-patente trofeu-de-guerra roupas-comuns bolsa", umItem("Seu jogo", "jogos")),
];

/** O que os antecedentes dão e ainda não estava na lista de itens. Preço em cobres. */
const coisa = (chave: string, nome: string, resumo: string, preco = 0, peso = 0) => ({ chave, nome, resumo, categoria: "geral", preco, peso });
export const itensDoLivro = [
  coisa("roupas-de-viajante", "Roupas de viajante", "Botas, calça ou saia, camisa e capa resistentes.", 200, 2),
  coisa("corda-de-seda", "Corda de seda (15 m)", "Tem 2 PV e arrebenta com um teste de Força CD 17.", 1000, 2.5),
  coisa("pa", "Pá", "Para cavar.", 200, 2.5),
  coisa("panela-de-ferro", "Panela de ferro", "Para cozinhar, com até 4 litros.", 200, 5),
  coisa("armadilha-de-caca", "Armadilha de caça", "Quem pisa resiste com Destreza CD 13 ou sofre 1d4 de dano perfurante e fica preso. Soltar pede Força CD 13.", 500, 12.5),
  coisa("anel-de-sinete", "Anel de sinete", "Marca a cera com o seu símbolo.", 500),
  coisa("pena-de-escrever", "Pena de escrever", "Usa-se com tinta.", 2),
  coisa("carta-de-apresentacao", "Carta de apresentação", "Da sua guilda."),
  coisa("presente-de-um-admirador", "Presente de um admirador", "Uma carta, uma mecha de cabelo ou uma bijuteria."),
  coisa("ferramentas-de-trapaca", "Ferramentas de trapaça", "Dados viciados, cartas marcadas, garrafas com líquido colorido ou o anel de um duque que não existe."),
  coisa("trofeu-de-um-animal", "Troféu de um animal", "De um animal que você matou."),
  coisa("amuleto-da-sorte", "Amuleto da sorte", "Um pé de coelho, uma pedrinha furada ou outra bugiganga."),
  coisa("pergaminho-de-linhagem", "Pergaminho de linhagem", "A prova da sua família."),
  coisa("mapa-da-cidade-natal", "Mapa da cidade natal", "Da cidade onde você cresceu."),
  coisa("rato-de-estimacao", "Rato de estimação", "Seu companheiro das ruas."),
  coisa("lembranca-dos-pais", "Lembrança dos pais", "Um objeto pequeno."),
  coisa("carta-de-um-colega", "Carta de um colega falecido", "Traz uma pergunta que você ainda não soube responder."),
  coisa("insignia-de-patente", "Insígnia de patente", "Mostra o seu posto no exército."),
  coisa("trofeu-de-guerra", "Troféu de guerra", "Uma adaga, uma lâmina quebrada ou um pedaço de estandarte de um inimigo."),
];
