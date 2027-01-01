/** O que dá para fazer no combate agora, tirado da ficha. Só informa: quem joga é o jogador. */
import type { Doc, Id } from "../_generated/dataModel";
import type { DadosDaCriatura } from "../dados/tipos";
import type { Catalogo, FichaMontada } from "./ficha";
import { habilidadesNaMesa, usosNoNivel } from "./habilidades";
import {
  FONTE_DE_ITEM,
  ataquesDeMagia,
  comBordaoMistico,
  custoDaMagia,
  custosMaioresDa,
  ehFoco,
  pedePreparo,
  precisaDeFoco,
  recursoDaMagia,
  soComoRitual,
} from "./magias";
import type { numerosDaMesa } from "./mesa";
import { linhaDoAtaque, textoDoDeslocamento } from "./criaturas";
import { conjuraNaForma, criteriosDaForma, custoDaForma, motivoDaForma } from "./formas";
import { FURIA } from "./estados";
import { dadosDoItem } from "./mesa";
import { comSinal, somarNoDado } from "./textos";

export type Gasto = "acao" | "bonus" | "reacao" | "livre";

/** Um jeito de usar a opção, com o que ela gasta. */
export type Forma = {
  rotulo: string;
  magiaId?: Id<"magiasDoPersonagem">;
  circulo?: number;
  recurso?: string;
  quantos?: number;
  itemId?: Id<"itensDoPersonagem">;
  /** O animal para virar. */
  forma?: string;
  /** Volta à forma normal. */
  voltar?: boolean;
};

type Animal = DadosDaCriatura & { chave: string; nome: string };

export type Opcao = {
  chave: string;
  gasto: Gasto;
  tipo: "ataque" | "magia" | "habilidade" | "geral" | "forma";
  nome: string;
  detalhe: string;
  direita?: string;
  /** O círculo, quando é magia. Truque é zero. */
  circulo?: number;
  /** A magia, quando pede concentração. */
  concentra?: string;
  /** Começa a Fúria. */
  furia?: boolean;
  textos: string[];
  /** Vazio quando algo impede, e o texto diz o quê. */
  formas: Forma[];
};

/** Habilidades que gastam os pontos de outra: qual e quantos. */
export const CUSTOS: Record<string, [recurso: string, quantos: number]> = {
  "rajada-de-golpes": ["chi", 1],
  "defesa-paciente": ["chi", 1],
  "passo-do-vento": ["chi", 1],
  "ataque-atordoante": ["chi", 1],
  "palma-vibrante": ["chi", 3],
  "corpo-vazio": ["chi", 4],
  "artes-sombrias": ["chi", 2],
  "disciplina-presas-de-fogo": ["chi", 1],
  "disciplina-cavalgar-o-vento": ["chi", 4],
  "disciplina-chamas-da-fenix": ["chi", 4],
  "disciplina-chicote-de-agua": ["chi", 2],
  "disciplina-defesa-da-montanha": ["chi", 5],
  "disciplina-varredura-cauterizante": ["chi", 2],
  "disciplina-gongo-do-pico": ["chi", 3],
  "disciplina-investida-da-ventania": ["chi", 2],
  "disciplina-moldar-o-rio": ["chi", 1],
  "disciplina-pedras-rolantes": ["chi", 6],
  "disciplina-postura-da-neblina": ["chi", 4],
  "disciplina-punho-do-ar": ["chi", 2],
  "disciplina-quatro-trovoes": ["chi", 2],
  "disciplina-chamas-famintas": ["chi", 5],
  "disciplina-vento-do-norte": ["chi", 3],
  "disciplina-sopro-do-inverno": ["chi", 6],
  "presenca-draconica": ["pontos-de-feiticaria", 5],
  "dobrar-a-sorte": ["pontos-de-feiticaria", 2],
  "magia-acelerada": ["pontos-de-feiticaria", 2],
  "magia-aumentada": ["pontos-de-feiticaria", 3],
  "magia-cuidadosa": ["pontos-de-feiticaria", 1],
  "magia-distante": ["pontos-de-feiticaria", 1],
  "magia-estendida": ["pontos-de-feiticaria", 1],
  "magia-potencializada": ["pontos-de-feiticaria", 1],
  "magia-sutil": ["pontos-de-feiticaria", 1],
  "palavras-cortantes": ["inspiracao-de-bardo", 1],
  "pericia-inigualavel": ["inspiracao-de-bardo", 1],
  "forma-selvagem-elemental": ["forma-selvagem", 2],
  "expulsar-mortos-vivos": ["canalizar-divindade", 1],
  "preservar-a-vida": ["canalizar-divindade", 1],
  "radiancia-do-amanhecer": ["canalizar-divindade", 1],
  "invocar-duplicidade": ["canalizar-divindade", 1],
  "manto-de-sombras-divino": ["canalizar-divindade", 1],
  "enfeiticar-animais-e-plantas": ["canalizar-divindade", 1],
  "conhecimento-das-eras": ["canalizar-divindade", 1],
  "ler-pensamentos": ["canalizar-divindade", 1],
  "ataque-dirigido": ["canalizar-divindade", 1],
  "bencao-do-deus-da-guerra": ["canalizar-divindade", 1],
  "ira-destruidora": ["canalizar-divindade", 1],
  "arma-sagrada": ["canalizar-divindade-do-paladino", 1],
  "expulsar-o-profano": ["canalizar-divindade-do-paladino", 1],
  "voto-de-inimizade": ["canalizar-divindade-do-paladino", 1],
  "abjurar-inimigo": ["canalizar-divindade-do-paladino", 1],
  "furia-da-natureza": ["canalizar-divindade-do-paladino", 1],
  "expulsar-os-infieis": ["canalizar-divindade-do-paladino", 1],
};
const MANOBRA = /^manobra-/;
const custoDe = (chave: string) =>
  CUSTOS[chave] ?? (MANOBRA.test(chave) ? (["dados-de-superioridade", 1] as const) : undefined);

/** Só contam pontos, ou levam tempo demais para um combate. */
export const FORA_DO_COMBATE = new Set([
  "chi", "pontos-de-feiticaria", "dados-de-superioridade", "canalizar-divindade",
  "canalizar-divindade-do-paladino", "recuperacao-natural", "recuperacao-arcana", "camuflagem",
  "cancao-do-descanso", "mestre-mistico", "visoes-do-passado", "conheca-seu-inimigo",
  "especializacao-em-infiltracao", "impostor", "alterar-memorias", "alquimia-menor",
  "pedra-do-transmutador", "talento-lider-inspirador", "vinculo-com-arma",
  "companheiro-de-patrulha",
]);

/** O que vale sozinho, mas muda o turno se a pessoa lembrar. */
export const LEMBRETES = new Set([
  "ataque-extra", "ataque-extra-do-guerreiro", "lamina-sedenta", "critico-brutal",
  "critico-aprimorado", "destruicao-divina-aprimorada", "assassinar", "golpe-letal",
  "golpe-mistico", "totem-lobo", "totem-aguia", "elusivo", "escapar-da-horda",
  "vingador-implacavel", "furia-bestial", "talento-combatente-montado",
  "talento-conjurador-de-guerra", "talento-mobilidade", "defesa-contra-multiplos-ataques",
]);

/** Usar devolve a ação do turno. */
export const SURTO_DE_ACAO = "habilidade:surto-de-acao";

const GERAIS: Pick<Opcao, "chave" | "nome" | "detalhe" | "textos">[] = [
  {
    chave: "esquivar",
    nome: "Esquivar",
    detalhe: "Fica difícil de acertar",
    textos: ["Até o seu próximo turno, quem atacar você tem desvantagem, se você puder ver o atacante. Você também tem vantagem nas resistências de Destreza."],
  },
  {
    chave: "correr",
    nome: "Correr",
    detalhe: "Anda o dobro neste turno",
    textos: ["Você ganha neste turno mais um deslocamento inteiro para andar."],
  },
  {
    chave: "desengajar",
    nome: "Desengajar",
    detalhe: "Sai de perto sem levar ataque",
    textos: ["Pelo resto do turno, você se afasta dos inimigos sem sofrer ataques de oportunidade."],
  },
  {
    chave: "ajudar",
    nome: "Ajudar",
    detalhe: "Dá vantagem a um aliado",
    textos: ["Escolha um aliado: ele tem vantagem no próximo teste da tarefa, ou no próximo ataque contra um inimigo que esteja a até 1,5 m de você."],
  },
  {
    chave: "esconder",
    nome: "Esconder",
    detalhe: "Teste de Furtividade",
    textos: ["Role Furtividade. Você precisa de um lugar onde não seja visto. Escondido, o seu próximo ataque tem vantagem."],
  },
  {
    chave: "preparar",
    nome: "Preparar uma ação",
    detalhe: "Espera algo acontecer para agir",
    textos: ["Diga o que você espera e o que vai fazer. Quando acontecer, você age com a reação. Uma magia preparada assim gasta o espaço na hora e pede concentração."],
  },
  {
    chave: "agarrar",
    nome: "Agarrar ou empurrar",
    detalhe: "Teste de Atletismo",
    textos: ["Seu Atletismo contra o Atletismo ou a Acrobacia do alvo, que pode ser até um tamanho maior que você. Agarrado, ele não anda. Empurrado, ele cai ou recua 1,5 m. Se você ataca mais de uma vez por ação, isto troca só um dos ataques."],
  },
  {
    chave: "usar-objeto",
    nome: "Usar um item",
    detalhe: "Poção, tocha, alavanca",
    textos: ["Beber ou dar uma poção usa a ação. Uma coisa simples, como abrir uma porta ou sacar uma arma, é de graça uma vez por turno."],
  },
  {
    chave: "procurar",
    nome: "Procurar",
    detalhe: "Percepção ou Investigação",
    textos: ["Procure algo ou alguém escondido. O mestre diz qual teste rolar."],
  },
];

const gastoDoTempo = (tempo: string): Gasto | undefined =>
  /^1 ação bônus/.test(tempo) ? "bonus"
    : /^1 reação/.test(tempo) ? "reacao"
      : /^1 ação/.test(tempo) ? "acao"
        : undefined;

const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

export function opcoesDeCombate({
  personagem,
  ficha,
  numeros,
  itens,
  magias,
  habilidades,
  catalogo,
  emFuria = false,
  animais = [],
  noCorpoDe,
}: {
  personagem: Doc<"personagens">;
  ficha: FichaMontada;
  numeros: ReturnType<typeof numerosDaMesa>;
  itens: Doc<"itensDoPersonagem">[];
  magias: Doc<"magiasDoPersonagem">[];
  habilidades: Doc<"habilidadesDoPersonagem">[];
  catalogo: Catalogo;
  emFuria?: boolean;
  /** Os que o druida escolheu usar. */
  animais?: Animal[];
  /** O animal em que ele está agora. */
  noCorpoDe?: Animal;
}): { opcoes: Opcao[]; lembretes: { chave: string; nome: string; texto: string }[] } {
  const opcoes: Opcao[] = [];
  const gastos = personagem.gastos ?? {};
  /** Quanto resta de uma habilidade contada. Indefinido se a ficha não tem o contador. */
  const pontos = (chave: string) => {
    const dados = catalogo.habilidades.find((h) => h.chave === chave);
    const usos = usosNoNivel(dados, ficha);
    if (!usos) return undefined;
    const resta = Math.max(0, usos.total - (gastos[usos.recurso] ?? 0));
    return { ...usos, resta, nome: dados!.nome };
  };

  const naMesa = habilidadesNaMesa(ficha, catalogo, habilidades, personagem.habilidadesRemovidas);
  const furtivo = naMesa.find((h) => (chaveNoCatalogo(h, habilidades) ?? h.chave) === "ataque-furtivo");
  const serveParaFurtivo = (chaveDoAtaque: string) => {
    const arma = catalogo.itens.find((i) => i.chave === chaveDoAtaque.replace(/-\d+$/, ""));
    return !!arma?.propriedades?.includes("acuidade") || !!arma?.categoria.endsWith("-distancia");
  };

  // Ataques, com armas e com truques.
  const deMagia = ataquesDeMagia(magias, ficha, catalogo);
  const ataques = [...comBordaoMistico(numeros.ataques, magias, ficha, catalogo), ...deMagia];
  const criterios = criteriosDaForma(ficha);
  const conjuraAssim = (magia: Catalogo["magias"][number]) =>
    !noCorpoDe || conjuraNaForma(criterios, magia);

  if (noCorpoDe) {
    for (const [i, a] of noCorpoDe.acoes.entries()) {
      const linha = linhaDoAtaque({ ...a, acerto: undefined });
      opcoes.push({
        chave: `animal:${noCorpoDe.chave}:${i}`,
        gasto: a.reacao ? "reacao" : "acao",
        tipo: "ataque",
        nome: a.nome,
        detalhe: linha || (a.texto ?? ""),
        direita: a.acerto === undefined ? undefined : comSinal(a.acerto),
        textos: [linha && `${maiuscula(linha)}.`, a.texto].filter((t): t is string => !!t),
        formas: [{ rotulo: "" }],
      });
    }
    opcoes.push({
      chave: "forma:voltar",
      gasto: "bonus",
      tipo: "forma",
      nome: "Voltar à sua forma",
      detalhe: "Com o PV que você tinha antes",
      textos: ["Você deixa o corpo do animal e volta com os seus próprios pontos de vida."],
      formas: [{ rotulo: "", voltar: true }],
    });
    if (criterios?.chave === "forma-selvagem-de-combate") {
      const formas = (ficha.conjuracao?.espacos ?? []).flatMap((total, i) =>
        total - (gastos[`espaco:${i + 1}`] ?? 0) > 0
          ? [{ rotulo: `espaço do ${i + 1}º círculo, cura ${i + 1}d8`, recurso: `espaco:${i + 1}`, quantos: 1 }]
          : [],
      );
      if (formas.length > 0) {
        opcoes.push({
          chave: "forma:curar",
          gasto: "bonus",
          tipo: "forma",
          nome: "Recuperar PV do animal",
          detalhe: "1d8 por círculo do espaço gasto",
          textos: ["Gaste o espaço, role os dados e anote a soma como cura, na vida da sua ficha."],
          formas,
        });
      }
    }
  } else if (criterios) {
    const contador = pontos(criterios.chave);
    const resta = contador?.resta ?? Infinity;
    for (const animal of resta > 0 ? animais : []) {
      const motivo = motivoDaForma(animal, criterios);
      const custo = custoDaForma(animal);
      const falta = custo > resta ? "Falta um uso: elementais gastam 2." : "";
      opcoes.push({
        chave: `forma:${animal.chave}`,
        gasto: criterios.gasto,
        tipo: "forma",
        nome: `Virar ${animal.nome}`,
        detalhe: `${animal.pv} PV, CA ${animal.ca}, ${textoDoDeslocamento(animal.deslocamento)}`,
        textos: [
          ...animal.acoes.map((a) => `${a.nome}: ${[linhaDoAtaque(a), a.texto].filter(Boolean).join(". ")}`),
          ...(animal.tracos ?? []).map((t) => `${t.nome}: ${t.texto}`),
          motivo || falta,
        ].filter(Boolean),
        formas: motivo || falta ? [] : [{ rotulo: custo > 1 ? `${custo} usos` : "", forma: animal.chave }],
      });
    }
    if (resta > 0 && animais.length === 0) {
      opcoes.push({
        chave: "forma:nenhuma",
        gasto: criterios.gasto,
        tipo: "forma",
        nome: "Escolha os seus animais primeiro",
        detalhe: "Na ficha, aba Habilidades",
        textos: ["Na aba Habilidades da ficha, abra “Forma selvagem”, toque em “Escolher animais” e marque os que o seu personagem já viu."],
        formas: [],
      });
    }
  }

  const furia = naMesa.find((h) => `habilidade:${h.chave}` === FURIA);
  const danoDaFuria = emFuria ? Number(/\+(\d+)/.exec(furia?.agora ?? "")?.[1] ?? 0) : 0;
  const deForcaEDePerto = (a: (typeof ataques)[number]) => {
    const arma = catalogo.itens.find((i) => i.chave === a.chave.replace(/-\d+$/, ""));
    return !arma?.categoria.endsWith("-distancia") && /^Para acertar: \S+ de Força/.test(a.origem);
  };
  for (const a of noCorpoDe ? [] : ataques) {
    const daFuria = danoDaFuria && !deMagia.includes(a) && deForcaEDePerto(a) ? danoDaFuria : 0;
    // Em fúria não dá para conjurar.
    if (emFuria && deMagia.includes(a)) continue;
    const dano = (texto: string) => (daFuria ? somarNaConta(texto, daFuria) : texto);
    opcoes.push({
      chave: `ataque:${a.chave}`,
      gasto: a.acaoBonus ? "bonus" : "acao",
      tipo: "ataque",
      nome: `Atacar com ${a.nome}`,
      ...(deMagia.includes(a) && { circulo: 0 }),
      detalhe: [
        a.dano && `${dano(a.dano)} de ${a.tipoDeDano}`,
        a.duasMaos && `${dano(a.duasMaos.dano)} com duas mãos`,
        a.resiste && `o alvo resiste com ${a.resiste}`,
        furtivo && serveParaFurtivo(a.chave) &&
          `+${furtivo.agora?.split(" ")[0]} com vantagem ou um aliado junto do alvo`,
      ].filter(Boolean).join(", "),
      direita: a.acerto,
      textos: [
        ...(a.acaoBonus ? ["Só depois de usar a ação para atacar com a outra arma."] : []),
        a.uso,
        a.origem,
        daFuria ? `Já com +${daFuria} no dano, da Fúria.` : "",
      ].filter(Boolean),
      formas: [{ rotulo: "" }],
    });
  }

  // Magias que cabem em um turno. Os truques de ataque já estão acima.
  const temFoco = itens.some(
    (i) => i.quantidade > 0 && ehFoco(catalogo.itens.find((x) => x.chave === i.item), catalogo, ficha),
  );
  const espacos = ficha.conjuracao?.espacos ?? [];
  const restaDoCirculo = (c: number) => Math.max(0, espacos[c - 1] - (gastos[`espaco:${c}`] ?? 0));
  for (const guardada of emFuria ? [] : magias) {
    const magia = catalogo.magias.find((m) => m.chave === guardada.magia);
    if (!magia || (magia.ataque && !noCorpoDe) || !conjuraAssim(magia)) continue;
    const gasto = gastoDoTempo(magia.tempo);
    if (!gasto || soComoRitual(guardada, ficha)) continue;
    if (pedePreparo(guardada, magia, ficha) && guardada.preparada === "nao") continue;

    const formas: Forma[] = [];
    const recurso = recursoDaMagia(guardada, ficha);
    const deGraca =
      guardada.fonte === ficha.classe?.nome
        ? ficha.semGastar.find((s) => s.magia === guardada.magia)?.recurso
        : undefined;
    const comPontos = (chave: string, custo: number, onde = "") => {
      const contador = pontos(chave);
      if (!contador) formas.push({ rotulo: "sem gastar espaço" });
      else if (contador.resta >= custo) {
        formas.push({
          rotulo: custo > 1 ? `${custo} de ${contador.nome}${onde}` : `sem gastar espaço${onde}`,
          recurso: contador.recurso,
          quantos: custo,
        });
      }
    };
    if (magia.circulo === 0 || guardada.fonte === FONTE_DE_ITEM) formas.push({ rotulo: "" });
    else if (recurso) {
      comPontos(recurso, custoDaMagia(guardada, ficha));
      for (const m of custosMaioresDa(guardada, ficha)) comPontos(recurso, m.custo, `, ${m.circulo}º círculo`);
    } else {
      if (deGraca) comPontos(deGraca, 1);
      for (const [i] of espacos.entries()) {
        const circulo = i + 1;
        if (circulo >= magia.circulo && restaDoCirculo(circulo) > 0) {
          formas.push({ rotulo: `espaço do ${circulo}º círculo`, magiaId: guardada._id, circulo });
        }
      }
    }
    // O que acabou não aparece como opção.
    if (formas.length === 0) continue;
    const semFoco = precisaDeFoco(guardada, magia, ficha) && !temFoco;
    const quando = magia.tempo.replace(/^1 (ação bônus|reação|ação)(, )?/, "");
    opcoes.push({
      chave: `magia:${guardada._id}`,
      gasto,
      tipo: "magia",
      nome: magia.nome,
      circulo: magia.circulo,
      ...(magia.concentracao && { concentra: magia.chave }),
      detalhe: [
        magia.circulo === 0 ? "Truque" : `${magia.circulo}º círculo`,
        magia.alcance.charAt(0).toLowerCase() + magia.alcance.slice(1),
        magia.concentracao && "concentração",
      ].filter(Boolean).join(", "),
      textos: [
        ...(quando ? [`${maiuscula(quando)}.`] : []),
        magia.resumo,
        ...(magia.emNivelMaior && magia.circulo > 0 ? [`Em círculo maior: ${magia.emNivelMaior}`] : []),
        `Duração: ${magia.duracao.toLowerCase()}.`,
        ...(gasto === "bonus" ? ["Neste turno, com a ação, você só pode conjurar truques."] : []),
        ...(semFoco ? ["Falta um foco ou uma bolsa de componentes na mochila."] : []),
      ],
      formas: semFoco ? [] : formas,
    });
  }

  // Magias que saem de itens, como as varinhas.
  for (const item of emFuria || noCorpoDe ? [] : itens) {
    const dados = dadosDoItem(item, catalogo);
    if (!dados?.magias || item.quantidade < 1 || (dados.sintonia && !item.sintonizado)) continue;
    const { cargas, custos } = dados;
    // As de vestir, como as botas, só lançam quando estão em uso.
    if (!cargas && dados.vestivel && !item.emUso) continue;
    const resta = cargas ? cargas.total - (item.cargasGastas ?? 0) : 0;
    for (const chave of dados.magias ?? []) {
      const magia = catalogo.magias.find((m) => m.chave === chave);
      const gasto = magia && gastoDoTempo(magia.tempo);
      if (!magia || !gasto) continue;
      const { cargas: custo = 1, sobeAte = magia.circulo } = custos?.[chave] ?? {};
      if (cargas && resta < custo) continue;
      const formas: Forma[] = !cargas ? [{ rotulo: "" }] : Array.from(
        { length: Math.min(resta - custo, sobeAte - magia.circulo) + 1 },
        (_, i) => ({
          rotulo: `${custo + i} ${custo + i === 1 ? "carga" : "cargas"}${i > 0 ? `, ${magia.circulo + i}º círculo` : ""}`,
          itemId: item._id,
          quantos: custo + i,
        }),
      );
      opcoes.push({
        chave: `item:${item._id}:${chave}`,
        gasto,
        tipo: "magia",
        nome: magia.nome,
        circulo: magia.circulo,
        ...(magia.concentracao && { concentra: magia.chave }),
        detalhe: cargas ? `${dados.nome}, ${resta} ${resta === 1 ? "carga" : "cargas"}` : dados.nome,
        textos: [magia.resumo, dados.resumo],
        formas,
      });
    }
  }

  // Habilidades.
  const lembretes: { chave: string; nome: string; texto: string }[] = (noCorpoDe?.tracos ?? []).map(
    (t, i) => ({ chave: `animal:${i}`, nome: t.nome, texto: t.texto }),
  );
  const daMagia = new Set(ficha.magias.map((m) => m.recurso));
  for (const h of naMesa) {
    const doCatalogo = h.adicionada?.propria ? "" : (chaveNoCatalogo(h, habilidades) ?? h.chave);
    const texto = [h.texto, h.agora && `No seu nível: ${h.agora}.`].filter(Boolean).join(" ");
    if (LEMBRETES.has(doCatalogo)) lembretes.push({ chave: h.chave, nome: h.nome, texto });
    if (h.acao === "passiva" || FORA_DO_COMBATE.has(doCatalogo)) continue;
    // A Fúria sai da lista enquanto dura, e o Frenesi só existe dentro dela.
    if (emFuria ? doCatalogo === "furia" : doCatalogo === "frenesi") continue;
    // A forma selvagem aparece animal por animal.
    if (/^forma-selvagem/.test(doCatalogo)) continue;
    // As que só dão uma magia já aparecem como a própria magia.
    if (daMagia.has(doCatalogo) || /de chi para conjurar/.test(h.texto)) continue;

    const [qual, custo] = custoDe(doCatalogo) ?? [];
    const contador = qual && !h.usos ? pontos(qual) : undefined;
    const forma: Forma = { rotulo: "" };
    let direita: string | undefined;
    if (h.usos) {
      const resta = Math.max(0, h.usos.total - (gastos[h.usos.recurso] ?? 0));
      if (resta === 0) continue;
      direita = `${resta} de ${h.usos.total}`;
      Object.assign(forma, { recurso: h.usos.recurso, quantos: 1 });
    } else if (contador && custo) {
      if (contador.resta < custo) continue;
      direita = `${contador.resta} de ${contador.total}`;
      Object.assign(forma, {
        rotulo: `${custo} de ${contador.nome}`, recurso: contador.recurso, quantos: custo,
      });
    }
    opcoes.push({
      chave: `habilidade:${h.chave}`,
      gasto: h.acao === "especial" ? "livre" : h.acao,
      tipo: "habilidade",
      nome: h.nome,
      detalhe: maiuscula(h.escolhido ?? h.agora ?? primeiraFrase(h.texto)),
      direita,
      ...(doCatalogo === "furia" && { furia: true }),
      textos: [texto],
      // Reservas grandes, como a cura do paladino, a pessoa gasta aos poucos na ficha.
      ...(h.usos && h.usos.total >= 10 && {
        textos: [texto, "Depois, gaste na aba Habilidades da ficha a quantidade que usar."],
      }),
      formas: [h.usos && h.usos.total >= 10 ? { rotulo: "" } : forma],
    });
  }

  for (const geral of GERAIS) {
    opcoes.push({ ...geral, chave: `geral:${geral.chave}`, gasto: "acao", tipo: "geral", formas: [{ rotulo: "" }] });
  }
  opcoes.push({
    chave: "geral:oportunidade",
    gasto: "reacao",
    tipo: "geral",
    nome: "Ataque de oportunidade",
    detalhe: "Se um inimigo sair do seu alcance",
    textos: ["Quando um inimigo que você vê sai andando do seu alcance, faça um ataque corpo a corpo contra ele. Não vale se ele usou Desengajar."],
    formas: [{ rotulo: "" }],
  });
  return { opcoes, lembretes };
}

type Feitos = Partial<Record<Gasto, { magia?: number }>>;

/** Quem conjura com a ação bônus só pode usar truques com a ação, e o contrário também vale. */
export function magiaImpedida(opcao: Pick<Opcao, "gasto" | "circulo">, usou: Feitos): string {
  if (opcao.gasto === "acao" && opcao.circulo && usou.bonus?.magia !== undefined) {
    return "Você já conjurou com a ação bônus: neste turno, com a ação, só truques.";
  }
  if (opcao.gasto === "bonus" && opcao.circulo !== undefined && usou.acao?.magia) {
    return "Você já conjurou uma magia com a ação: neste turno, não dá para conjurar com a ação bônus.";
  }
  return "";
}

/** "1d12 + 3" com mais 2 vira "1d12 + 5". */
export function somarNaConta(texto: string, soma: number): string {
  const [, dados, sinal, valor] = /^(\S+)(?: ([+−]) (\d+))?$/.exec(texto) ?? [];
  if (!dados) return texto;
  return somarNoDado(dados, (sinal === "−" ? -1 : 1) * Number(valor ?? 0) + soma);
}

const primeiraFrase = (texto: string) => /^.*?[.](?=\s|$)/.exec(texto)?.[0].replace(/[.]$/, "") ?? texto;

/** As adicionadas depois têm outra chave na ficha: a da linha guardada. */
function chaveNoCatalogo(h: { chave: string }, guardadas: Doc<"habilidadesDoPersonagem">[]) {
  return guardadas.find((g) => g._id === h.chave)?.habilidade;
}
