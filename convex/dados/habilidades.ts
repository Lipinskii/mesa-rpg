import type { ObjectType } from "convex/values";
import { habilidadesMagicas } from "./habilidadesMagicas";
import { habilidadesMarciais } from "./habilidadesMarciais";
import type { camposDaHabilidade } from "./tipos";

export type Habilidade = { chave: string; nome: string; resumo: string } & ObjectType<
  typeof camposDaHabilidade
>;

export const habilidades: Habilidade[] = [
  // Ladino
  {
    chave: "ataque-furtivo",
    nome: "Ataque furtivo",
    resumo:
      "Uma vez por turno, causa dano extra ao acertar com vantagem ou com um aliado a até 1,5 m do alvo. A arma precisa ter acuidade ou ser à distância.",
    acao: "especial",
    porNivel: Array.from({ length: 10 }, (_, i) => ({ nivel: 1 + i * 2, valor: `${i + 1}d6 de dano extra` })),
  },
  {
    chave: "giria-de-ladrao",
    nome: "Gíria de ladrão",
    resumo: "Entende e usa os códigos e sinais secretos dos ladrões.",
    acao: "passiva",
  },
  {
    chave: "acao-ardilosa",
    nome: "Ação ardilosa",
    resumo: "Com a ação bônus, pode correr, desengajar ou se esconder.",
    acao: "bonus",
  },
  {
    chave: "maos-rapidas",
    nome: "Mãos rápidas",
    resumo:
      "A ação ardilosa também serve para um teste de Prestidigitação, usar ferramentas de ladrão ou usar um objeto.",
    acao: "bonus",
  },
  {
    chave: "andarilho-de-telhados",
    nome: "Andarilho de telhados",
    resumo:
      "Escalar não custa movimento extra, e o salto com corrida aumenta em 30 cm por ponto do modificador de Destreza.",
    acao: "passiva",
  },

  // Druida
  {
    chave: "druidico",
    nome: "Druídico",
    resumo: "Conhece a língua secreta dos druidas e pode deixar mensagens escondidas nela.",
    acao: "passiva",
  },
  {
    chave: "forma-selvagem",
    nome: "Forma selvagem",
    resumo:
      "Vira um animal que já viu, por até metade do seu nível em horas. O nível de desafio e o tipo de deslocamento permitidos crescem com você.",
    acao: "acao",
    usos: [
      { nivel: 2, quantos: 2 },
      { nivel: 20, quantos: -1 },
    ],
    porNivel: [
      { nivel: 2, valor: "desafio até 1/4, sem voo nem natação" },
      { nivel: 4, valor: "desafio até 1/2, sem voo" },
      { nivel: 8, valor: "desafio até 1" },
    ],
    voltaNo: "curto",
  },
  {
    chave: "recuperacao-natural",
    nome: "Recuperação natural",
    resumo:
      "Uma vez por dia, em um descanso curto, recupera espaços de magia. Gaste o uso aqui e devolva os espaços na aba Magias, com o +: a soma dos círculos vai até metade do seu nível, arredondada para cima. Não vale para espaços do 6º círculo em diante.",
    acao: "especial",
    usos: [{ nivel: 2, quantos: 1 }],
    voltaNo: "longo",
  },

  // Bárbaro
  {
    chave: "furia",
    nome: "Fúria",
    resumo:
      "Por 1 minuto: vantagem em testes e resistências de Força, dano a mais nos ataques corpo a corpo com Força e metade do dano de concussão, corte e perfuração. Acaba antes se você passar um turno sem atacar um inimigo nem sofrer dano. Não funciona com armadura pesada, e não dá para conjurar.",
    acao: "bonus",
    usos: [
      { nivel: 1, quantos: 2 },
      { nivel: 3, quantos: 3 },
      { nivel: 6, quantos: 4 },
      { nivel: 12, quantos: 5 },
      { nivel: 17, quantos: 6 },
      { nivel: 20, quantos: -1 },
    ],
    porNivel: [
      { nivel: 1, valor: "+2 no dano" },
      { nivel: 9, valor: "+3 no dano" },
      { nivel: 16, valor: "+4 no dano" },
    ],
    voltaNo: "longo",
  },
  {
    chave: "defesa-sem-armadura",
    nome: "Defesa sem armadura",
    resumo:
      "Sem armadura, a CA é 10 mais os modificadores de Destreza e de Constituição. Pode usar escudo.",
    acao: "passiva",
  },
  {
    chave: "ataque-descuidado",
    nome: "Ataque descuidado",
    resumo:
      "No primeiro ataque do turno, pode ter vantagem nos ataques corpo a corpo com Força. Até o seu próximo turno, quem atacar você também tem vantagem.",
    acao: "especial",
  },
  {
    chave: "sentido-de-perigo",
    nome: "Sentido de perigo",
    resumo:
      "Vantagem em resistências de Destreza contra perigos que consiga ver, como armadilhas e magias.",
    acao: "passiva",
  },
  {
    chave: "frenesi",
    nome: "Frenesi",
    resumo:
      "Ao entrar em fúria, pode fazer um ataque corpo a corpo com a ação bônus em cada turno seguinte. Quando a fúria acaba, sofre um nível de exaustão.",
    acao: "bonus",
  },

  // Ladino, do nível 5 em diante
  {
    chave: "esquiva-sobrenatural",
    nome: "Esquiva sobrenatural",
    resumo:
      "Quando um atacante que você vê acerta você, use a reação para sofrer só metade do dano.",
    acao: "reacao",
  },
  {
    chave: "evasao",
    nome: "Evasão",
    resumo:
      "Em efeitos que pedem Destreza para reduzir o dano à metade, você não sofre nada se passar, e só metade se falhar.",
    acao: "passiva",
  },
  {
    chave: "talento-confiavel",
    nome: "Talento confiável",
    resumo:
      "Nos testes de atributo em que você soma a proficiência, um d20 que caia em 9 ou menos vale 10.",
    acao: "passiva",
  },
  {
    chave: "sentido-cego",
    nome: "Sentido cego",
    resumo:
      "Se consegue ouvir, você sabe onde está qualquer criatura escondida ou invisível a até 3 m.",
    acao: "passiva",
  },
  {
    chave: "mente-escorregadia",
    nome: "Mente escorregadia",
    resumo:
      "Você tem proficiência em testes de resistência de Sabedoria. Já está somada na ficha.",
    acao: "passiva",
  },
  {
    chave: "elusivo",
    nome: "Elusivo",
    resumo:
      "Nenhum ataque tem vantagem contra você, a não ser que você esteja incapacitado.",
    acao: "passiva",
  },
  {
    chave: "golpe-de-sorte",
    nome: "Golpe de sorte",
    resumo:
      "Transforma um ataque que errou em acerto, ou trata como 20 o d20 de um teste de atributo em que você falhou.",
    acao: "especial",
    usos: [{ nivel: 1, quantos: 1 }],
    voltaNo: "curto",
  },
  {
    chave: "furtividade-suprema",
    nome: "Furtividade suprema",
    resumo:
      "Tem vantagem em Furtividade se andar, no turno, no máximo metade do deslocamento.",
    acao: "passiva",
  },
  {
    chave: "usar-objeto-magico",
    nome: "Usar objeto mágico",
    resumo:
      "Ignora as exigências de classe, raça e nível para usar itens mágicos.",
    acao: "passiva",
  },
  {
    chave: "reflexos-de-ladrao",
    nome: "Reflexos de ladrão",
    resumo:
      "Na primeira rodada de um combate, você tem dois turnos: o seu, e outro com a iniciativa menos 10. Não funciona se você foi surpreendido.",
    acao: "especial",
  },

  // Druida, do nível 6 em diante
  {
    chave: "corpo-atemporal",
    nome: "Corpo atemporal",
    resumo:
      "Você envelhece só 1 ano a cada 10 que passam.",
    acao: "passiva",
  },
  {
    chave: "magias-na-forma-selvagem",
    nome: "Magias na forma selvagem",
    resumo:
      "Pode conjurar na forma selvagem, com gestos e palavras. Só não usa componentes materiais.",
    acao: "passiva",
  },
  {
    chave: "arquidruida",
    nome: "Arquidruida",
    resumo:
      "A forma selvagem não tem mais limite de usos. Você ignora componentes verbais e somáticos, e os materiais sem preço que a magia não consuma, em qualquer forma.",
    acao: "passiva",
  },
  {
    chave: "passo-da-terra",
    nome: "Passo da terra",
    resumo:
      "Terreno difícil comum não custa movimento extra, e plantas comuns não atrasam nem ferem você. Tem vantagem em resistências contra plantas mágicas que atrapalhem o movimento.",
    acao: "passiva",
  },
  {
    chave: "protecao-da-natureza",
    nome: "Proteção da natureza",
    resumo:
      "Elementais e fadas não conseguem enfeitiçar nem amedrontar você. É imune a venenos e doenças.",
    acao: "passiva",
  },
  {
    chave: "santuario-da-natureza",
    nome: "Santuário da natureza",
    resumo:
      "Um animal ou uma planta que vá atacar você resiste antes com Sabedoria. Se falhar, escolhe outro alvo ou erra. Se passar, fica imune por 24 horas.",
    acao: "passiva",
  },

  // Bárbaro, do nível 5 em diante
  {
    chave: "ataque-extra",
    nome: "Ataque extra",
    resumo:
      "Ao usar a ação Atacar, você ataca duas vezes em vez de uma.",
    acao: "passiva",
  },
  {
    chave: "movimento-rapido",
    nome: "Movimento rápido",
    resumo:
      "Mais 3 m de deslocamento sem armadura pesada. Já está somado na ficha.",
    acao: "passiva",
  },
  {
    chave: "instinto-selvagem",
    nome: "Instinto selvagem",
    resumo:
      "Tem vantagem na iniciativa. Se for surpreendido, pode agir normalmente no primeiro turno, desde que entre em fúria antes de tudo.",
    acao: "passiva",
  },
  {
    chave: "critico-brutal",
    nome: "Crítico brutal",
    resumo:
      "Em um acerto crítico corpo a corpo, rola mais dados de dano da arma.",
    acao: "passiva",
    porNivel: [
      { nivel: 9, valor: "1 dado a mais" },
      { nivel: 13, valor: "2 dados a mais" },
      { nivel: 17, valor: "3 dados a mais" },
    ],
  },
  {
    chave: "furia-implacavel",
    nome: "Fúria implacável",
    resumo:
      "Em fúria, se cair a 0 PV sem morrer na hora, faça uma resistência de Constituição com CD 10. Se passar, fica com 1 PV. A CD sobe 5 a cada uso e volta a 10 depois de um descanso.",
    acao: "especial",
  },
  {
    chave: "furia-persistente",
    nome: "Fúria persistente",
    resumo:
      "A fúria só acaba antes da hora se você ficar inconsciente ou decidir encerrá-la.",
    acao: "passiva",
  },
  {
    chave: "forca-indomavel",
    nome: "Força indomável",
    resumo:
      "Se o total de um teste de Força for menor que o seu valor de Força, use o valor.",
    acao: "passiva",
  },
  {
    chave: "campeao-primitivo",
    nome: "Campeão primitivo",
    resumo:
      "Força e Constituição aumentam 4, e o limite delas passa a ser 24. Já está somado na ficha.",
    acao: "passiva",
  },
  {
    chave: "furia-irracional",
    nome: "Fúria irracional",
    resumo:
      "Em fúria, não pode ser enfeitiçado nem amedrontado. Se já estava, o efeito fica suspenso.",
    acao: "passiva",
  },
  {
    chave: "presenca-intimidante",
    nome: "Presença intimidante",
    resumo:
      "Com a ação, assusta uma criatura a até 9 m que veja ou ouça você. Ela resiste com Sabedoria ou fica amedrontada até o fim do seu próximo turno. Repetir a ação prolonga o efeito. Quem resiste fica imune por 24 horas.",
    cd: "carisma",
    acao: "acao",
  },
  {
    chave: "retaliacao",
    nome: "Retaliação",
    resumo:
      "Ao sofrer dano de uma criatura a até 1,5 m, use a reação para fazer um ataque corpo a corpo contra ela.",
    acao: "reacao",
  },

  ...habilidadesMarciais,
  ...habilidadesMagicas,

  // Talentos
  {
    chave: "agarrador",
    nome: "Agarrador",
    resumo:
      "Tem vantagem para atacar quem você está agarrando. Com a ação, pode tentar imobilizar a criatura: se conseguir, vocês dois ficam contidos.",
    acao: "especial",
  },
];
