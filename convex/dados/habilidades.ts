import type { ObjectType } from "convex/values";
import type { camposDaHabilidade } from "./tipos";

type Habilidade = { chave: string; nome: string; resumo: string } & ObjectType<
  typeof camposDaHabilidade
>;

export const habilidades: Habilidade[] = [
  // Ladino
  {
    chave: "ataque-furtivo",
    nome: "Ataque furtivo",
    resumo:
      "Uma vez por turno, causa 1d6 de dano extra (2d6 no nível 3) ao acertar com vantagem ou com um aliado a até 1,5 m do alvo. A arma precisa ter acuidade ou ser à distância.",
    acao: "especial",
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
      "Vira um animal que já viu, com nível de desafio até 1/4 e sem deslocamento de voo ou natação, por até metade do seu nível em horas.",
    acao: "acao",
    usos: [{ nivel: 2, quantos: 2 }],
    voltaNo: "curto",
  },
  {
    chave: "recuperacao-natural",
    nome: "Recuperação natural",
    resumo:
      "Em um descanso curto, recupera espaços de magia cuja soma dos círculos seja até metade do seu nível, arredondada para cima.",
    acao: "especial",
    usos: [{ nivel: 2, quantos: 1 }],
    voltaNo: "longo",
  },

  // Bárbaro
  {
    chave: "furia",
    nome: "Fúria",
    resumo:
      "Por 1 minuto: vantagem em testes e resistências de Força, +2 no dano corpo a corpo com Força e metade do dano de concussão, corte e perfuração. Não funciona com armadura pesada, e não dá para conjurar.",
    acao: "bonus",
    usos: [
      { nivel: 1, quantos: 2 },
      { nivel: 3, quantos: 3 },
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
];
