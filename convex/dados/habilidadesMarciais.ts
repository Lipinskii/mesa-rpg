import type { Habilidade } from "./habilidades";

/** Guerreiro, monge, paladino e patrulheiro. E o que várias classes têm em comum. */
export const habilidadesMarciais: Habilidade[] = [
  // Estilos de luta
  {
    chave: "estilo-arquearia",
    nome: "Arquearia",
    resumo:
      "Soma 2 nos ataques com armas à distância. Já está nos números da ficha.",
    acao: "passiva",
  },
  {
    chave: "estilo-armas-grandes",
    nome: "Armas grandes",
    resumo:
      "Se sair 1 ou 2 em um dado de dano de uma arma corpo a corpo segurada com as duas mãos, role o dado de novo e fique com o novo resultado.",
    acao: "passiva",
  },
  {
    chave: "estilo-defesa",
    nome: "Defesa",
    resumo:
      "Soma 1 na CA enquanto você usa armadura. Já está nos números da ficha.",
    acao: "passiva",
  },
  {
    chave: "estilo-duas-armas",
    nome: "Duas armas",
    resumo:
      "No ataque com a segunda arma, o atributo também soma no dano. Já está nos números da ficha.",
    acao: "passiva",
  },
  {
    chave: "estilo-duelismo",
    nome: "Duelismo",
    resumo:
      "Soma 2 no dano com uma arma corpo a corpo em uma mão, sem outra arma na outra. Escudo pode. Já está nos números da ficha.",
    acao: "passiva",
  },
  {
    chave: "estilo-protecao",
    nome: "Proteção",
    resumo:
      "Com um escudo, use a reação para dar desvantagem a um ataque contra alguém a até 1,5 m de você.",
    acao: "reacao",
  },

  // Guerreiro
  {
    chave: "retomar-o-folego",
    nome: "Retomar o fôlego",
    resumo:
      "Recupera 1d10 mais o seu nível de guerreiro em PV.",
    acao: "bonus",
    usos: [{ nivel: 1, quantos: 1 }],
    voltaNo: "curto",
  },
  {
    chave: "surto-de-acao",
    nome: "Surto de ação",
    resumo:
      "No seu turno, faz uma ação a mais, além da normal e da ação bônus.",
    acao: "especial",
    usos: [{ nivel: 2, quantos: 1 }, { nivel: 17, quantos: 2 }],
    voltaNo: "curto",
  },
  {
    chave: "ataque-extra-do-guerreiro",
    nome: "Ataque extra",
    resumo:
      "Ao usar a ação Atacar, você faz mais de um ataque.",
    acao: "passiva",
    porNivel: [
      { nivel: 5, valor: "2 ataques" },
      { nivel: 11, valor: "3 ataques" },
      { nivel: 20, valor: "4 ataques" },
    ],
  },
  {
    chave: "indomavel",
    nome: "Indomável",
    resumo:
      "Role de novo uma resistência em que falhou e fique com o novo resultado.",
    acao: "especial",
    usos: [{ nivel: 9, quantos: 1 }, { nivel: 13, quantos: 2 }, { nivel: 17, quantos: 3 }],
    voltaNo: "longo",
  },
  {
    chave: "critico-aprimorado",
    nome: "Crítico aprimorado",
    resumo:
      "Seus ataques com armas são críticos com mais números no d20.",
    acao: "passiva",
    porNivel: [
      { nivel: 3, valor: "crítico com 19 ou 20" },
      { nivel: 15, valor: "crítico com 18, 19 ou 20" },
    ],
  },
  {
    chave: "atleta-extraordinario",
    nome: "Atleta extraordinário",
    resumo:
      "Soma metade da proficiência, arredondada para cima, em testes de Força, Destreza e Constituição que ainda não a usam. Já está nas perícias e na iniciativa. O salto com corrida aumenta 30 cm por ponto do modificador de Força.",
    acao: "passiva",
  },
  {
    chave: "sobrevivente",
    nome: "Sobrevivente",
    resumo:
      "No começo de cada turno, se tiver até metade dos PV e mais de 0, recupera 5 mais o modificador de Constituição.",
    acao: "passiva",
  },

  // Monge
  {
    chave: "defesa-sem-armadura-do-monge",
    nome: "Defesa sem armadura",
    resumo:
      "Sem armadura e sem escudo, a CA é 10 mais os modificadores de Destreza e de Sabedoria.",
    acao: "passiva",
  },
  {
    chave: "artes-marciais",
    nome: "Artes marciais",
    resumo:
      "Sem armadura e sem escudo, usa Destreza e um dado próprio nos golpes desarmados e nas armas de monge: espada curta e armas simples corpo a corpo que não sejam pesadas nem de duas mãos. Depois de atacar com a ação, pode dar um golpe desarmado com a ação bônus.",
    acao: "bonus",
    porNivel: [
      { nivel: 1, valor: "1d4" },
      { nivel: 5, valor: "1d6" },
      { nivel: 11, valor: "1d8" },
      { nivel: 17, valor: "1d10" },
    ],
  },
  {
    chave: "chi",
    nome: "Chi",
    resumo:
      "Pontos que você gasta nas técnicas do monge.",
    acao: "especial",
    usos: Array.from({ length: 19 }, (_, i) => ({ nivel: i + 2, quantos: i + 2 })),
    voltaNo: "curto",
    cd: "sabedoria",
  },
  {
    chave: "rajada-de-golpes",
    nome: "Rajada de golpes",
    resumo:
      "Logo depois de usar a ação Atacar, gaste 1 ponto de chi para dar dois golpes desarmados.",
    acao: "bonus",
  },
  {
    chave: "defesa-paciente",
    nome: "Defesa paciente",
    resumo:
      "Gaste 1 ponto de chi para usar a ação Esquivar.",
    acao: "bonus",
  },
  {
    chave: "passo-do-vento",
    nome: "Passo do vento",
    resumo:
      "Gaste 1 ponto de chi para desengajar ou correr. Seu salto dobra neste turno.",
    acao: "bonus",
  },
  {
    chave: "movimento-sem-armadura",
    nome: "Movimento sem armadura",
    resumo:
      "Você anda mais enquanto não usa armadura nem escudo. Já está no deslocamento.",
    acao: "passiva",
    porNivel: [
      { nivel: 2, valor: "mais 3 m" },
      { nivel: 6, valor: "mais 4,5 m" },
      { nivel: 9, valor: "mais 4,5 m, e anda por paredes e sobre líquidos no seu turno" },
      { nivel: 10, valor: "mais 6 m, e anda por paredes e sobre líquidos no seu turno" },
      { nivel: 14, valor: "mais 7,5 m, e anda por paredes e sobre líquidos no seu turno" },
      { nivel: 18, valor: "mais 9 m, e anda por paredes e sobre líquidos no seu turno" },
    ],
  },
  {
    chave: "defletir-projeteis",
    nome: "Defletir projéteis",
    resumo:
      "Ao ser atingido por uma arma à distância, reduz o dano em 1d10 mais Destreza e o seu nível. Se chegar a 0, você pega o projétil e pode gastar 1 ponto de chi para atirá-lo de volta (alcance 6/18 m).",
    acao: "reacao",
  },
  {
    chave: "queda-lenta",
    nome: "Queda lenta",
    resumo:
      "Ao cair, reduz o dano da queda em cinco vezes o seu nível.",
    acao: "reacao",
  },
  {
    chave: "ataque-atordoante",
    nome: "Ataque atordoante",
    resumo:
      "Ao acertar um ataque corpo a corpo com arma ou golpe desarmado, gaste 1 ponto de chi: o alvo resiste com Constituição ou fica atordoado até o fim do seu próximo turno.",
    acao: "especial",
  },
  {
    chave: "golpes-de-chi",
    nome: "Golpes de chi",
    resumo:
      "Seus golpes desarmados contam como mágicos contra resistências e imunidades.",
    acao: "passiva",
  },
  {
    chave: "mente-tranquila",
    nome: "Mente tranquila",
    resumo:
      "Encerra um efeito que esteja enfeitiçando ou amedrontando você.",
    acao: "acao",
  },
  {
    chave: "pureza-corporal",
    nome: "Pureza corporal",
    resumo:
      "É imune a doenças e venenos.",
    acao: "passiva",
  },
  {
    chave: "idiomas-do-sol-e-da-lua",
    nome: "Idiomas do sol e da lua",
    resumo:
      "Entende todas as línguas faladas, e quem conhece alguma língua entende você.",
    acao: "passiva",
  },
  {
    chave: "alma-de-diamante",
    nome: "Alma de diamante",
    resumo:
      "Tem proficiência em todas as resistências, já somada na ficha. Quando falhar em uma, pode gastar 1 ponto de chi para rolar de novo e ficar com o segundo resultado.",
    acao: "passiva",
  },
  {
    chave: "corpo-atemporal-do-monge",
    nome: "Corpo atemporal",
    resumo:
      "Não sofre os efeitos da velhice, não envelhece por magia e não precisa de comida nem de água.",
    acao: "passiva",
  },
  {
    chave: "corpo-vazio",
    nome: "Corpo vazio",
    resumo:
      "Gaste 4 pontos de chi para ficar invisível por 1 minuto, com metade de todo dano, menos o de energia. Ou gaste 8 para conjurar Projeção astral só em você, sem materiais.",
    acao: "acao",
  },
  {
    chave: "auto-aperfeicoamento",
    nome: "Autoaperfeiçoamento",
    resumo:
      "Ao rolar iniciativa sem nenhum ponto de chi, recupera 4.",
    acao: "passiva",
  },
  {
    chave: "tecnica-da-mao-aberta",
    nome: "Técnica da mão aberta",
    resumo:
      "Cada golpe da Rajada de golpes que acertar faz uma destas coisas: derruba (Destreza resiste), empurra 4,5 m (Força resiste) ou tira as reações do alvo até o fim do seu próximo turno.",
    acao: "especial",
  },
  {
    chave: "integridade-corporal",
    nome: "Integridade corporal",
    resumo:
      "Recupera PV iguais a três vezes o seu nível de monge.",
    acao: "acao",
    usos: [{ nivel: 6, quantos: 1 }],
    voltaNo: "longo",
  },
  {
    chave: "tranquilidade",
    nome: "Tranquilidade",
    resumo:
      "Ao fim de um descanso longo, ganha o efeito da magia Santuário até o começo do próximo. A CD é a do chi.",
    acao: "passiva",
  },
  {
    chave: "palma-vibrante",
    nome: "Palma vibrante",
    resumo:
      "Ao acertar um golpe desarmado, gaste 3 pontos de chi para deixar vibrações no alvo por até um dia por nível. Depois, com a ação, elas explodem: ele resiste com Constituição ou cai a 0 PV; se passar, sofre 10d10 de dano necrótico. Um alvo por vez.",
    acao: "especial",
  },

  // Paladino
  {
    chave: "sentido-divino",
    nome: "Sentido divino",
    resumo:
      "Até o fim do seu próximo turno, sabe onde há celestiais, corruptores e mortos-vivos a até 18 m, e nota lugares e objetos sagrados ou profanados.",
    acao: "acao",
    usos: [{ nivel: 1, quantos: 1 }],
    usosSomam: "carisma",
    voltaNo: "longo",
  },
  {
    chave: "cura-pelas-maos",
    nome: "Cura pelas mãos",
    resumo:
      "Uma reserva de cura, de cinco vezes o seu nível. Toque alguém e gaste quantos pontos quiser: cada um cura 1 PV. Com 5 pontos, cura uma doença ou um veneno. Não afeta mortos-vivos nem constructos.",
    acao: "acao",
    usos: Array.from({ length: 20 }, (_, i) => ({ nivel: i + 1, quantos: (i + 1) * 5 })),
    voltaNo: "longo",
  },
  {
    chave: "destruicao-divina",
    nome: "Destruição divina",
    resumo:
      "Ao acertar um ataque corpo a corpo com arma, gaste um espaço de magia para causar 2d8 de dano radiante a mais, com mais 1d8 por círculo acima do 1º, até 5d8. Contra corruptores e mortos-vivos, some 1d8.",
    acao: "especial",
  },
  {
    chave: "saude-divina",
    nome: "Saúde divina",
    resumo:
      "É imune a doenças.",
    acao: "passiva",
  },
  {
    chave: "aura-de-protecao",
    nome: "Aura de proteção",
    resumo:
      "Você e os aliados por perto somam o seu Carisma nas resistências, pelo menos 1, enquanto você estiver consciente. Na sua ficha, já está somado.",
    acao: "passiva",
    porNivel: [
      { nivel: 6, valor: "a até 3 m" },
      { nivel: 18, valor: "a até 9 m" },
    ],
  },
  {
    chave: "aura-de-coragem",
    nome: "Aura de coragem",
    resumo:
      "Você e os aliados por perto não podem ser amedrontados enquanto você estiver consciente.",
    acao: "passiva",
    porNivel: [
      { nivel: 10, valor: "a até 3 m" },
      { nivel: 18, valor: "a até 9 m" },
    ],
  },
  {
    chave: "destruicao-divina-aprimorada",
    nome: "Destruição divina aprimorada",
    resumo:
      "Todo ataque corpo a corpo com arma que acertar causa 1d8 de dano radiante a mais.",
    acao: "passiva",
  },
  {
    chave: "toque-purificador",
    nome: "Toque purificador",
    resumo:
      "Encerra uma magia em você ou em uma criatura voluntária que tocar.",
    acao: "acao",
    usos: [{ nivel: 14, quantos: 0 }],
    usosSomam: "carisma",
    voltaNo: "longo",
  },
  {
    chave: "canalizar-divindade-do-paladino",
    nome: "Canalizar divindade",
    resumo:
      "Usado em Arma sagrada ou em Expulsar o profano.",
    acao: "especial",
    usos: [{ nivel: 3, quantos: 1 }],
    voltaNo: "curto",
  },
  {
    chave: "arma-sagrada",
    nome: "Canalizar: arma sagrada",
    resumo:
      "Por 1 minuto, some o seu Carisma, pelo menos 1, no acerto de uma arma. Ela brilha e conta como mágica.",
    acao: "acao",
  },
  {
    chave: "expulsar-o-profano",
    nome: "Canalizar: expulsar o profano",
    resumo:
      "Corruptores e mortos-vivos a até 9 m que vejam ou ouçam você resistem com Sabedoria ou fogem por 1 minuto, ou até sofrer dano.",
    acao: "acao",
  },
  {
    chave: "aura-de-devocao",
    nome: "Aura de devoção",
    resumo:
      "Você e os aliados por perto não podem ser enfeitiçados enquanto você estiver consciente.",
    acao: "passiva",
    porNivel: [
      { nivel: 7, valor: "a até 3 m" },
      { nivel: 18, valor: "a até 9 m" },
    ],
  },
  {
    chave: "pureza-de-espirito",
    nome: "Pureza de espírito",
    resumo:
      "Está sempre sob o efeito de Proteção contra o bem e mal.",
    acao: "passiva",
  },
  {
    chave: "halo-sagrado",
    nome: "Halo sagrado",
    resumo:
      "Por 1 minuto, você emite luz forte por 9 m. Inimigos que começam o turno nela sofrem 10 de dano radiante, e você tem vantagem para resistir a magias de corruptores e mortos-vivos.",
    acao: "acao",
    usos: [{ nivel: 20, quantos: 1 }],
    voltaNo: "longo",
  },

  // Patrulheiro
  {
    chave: "inimigo-favorito",
    nome: "Inimigo favorito",
    resumo:
      "Tem vantagem em Sobrevivência para rastrear seus inimigos favoritos e em testes de Inteligência para lembrar algo sobre eles.",
    acao: "passiva",
  },
  {
    chave: "explorador-natural",
    nome: "Explorador natural",
    resumo:
      "No seu terreno favorito, dobra a proficiência em testes de Inteligência e Sabedoria ligados a ele. Em viagem, o grupo não se atrasa nem se perde, você fica sempre alerta, acha o dobro de comida e descobre mais pelos rastros.",
    acao: "passiva",
  },
  {
    chave: "prontidao-primitiva",
    nome: "Prontidão primitiva",
    resumo:
      "Gaste um espaço de magia para sentir, por 1 minuto por círculo, se há aberrações, celestiais, corruptores, dragões, elementais, fadas ou mortos-vivos a até 1,5 km, ou 9 km no terreno favorito. Não diz onde nem quantos.",
    acao: "acao",
  },
  {
    chave: "camuflagem",
    nome: "Camuflagem",
    resumo:
      "Em 1 minuto, com lama e folhas, você se camufla. Encostado em algo do seu tamanho, soma 10 em Furtividade enquanto não se mexer nem agir.",
    acao: "especial",
  },
  {
    chave: "desaparecer",
    nome: "Desaparecer",
    resumo:
      "Pode se esconder com a ação bônus, e só é rastreado por magia, a não ser que queira deixar rastro.",
    acao: "bonus",
  },
  {
    chave: "sentidos-selvagens",
    nome: "Sentidos selvagens",
    resumo:
      "Não tem desvantagem para atacar quem não consegue ver, e sabe onde estão criaturas invisíveis a até 9 m que não estejam escondidas.",
    acao: "passiva",
  },
  {
    chave: "matador-de-inimigos",
    nome: "Matador de inimigos",
    resumo:
      "Uma vez por turno, soma a sua Sabedoria no acerto ou no dano de um ataque contra um inimigo favorito.",
    acao: "especial",
  },
  {
    chave: "assassino-de-colossos",
    nome: "Assassino de colossos",
    resumo:
      "Uma vez por turno, ao acertar com arma alguém que já perdeu PV, causa 1d8 a mais.",
    acao: "especial",
  },
  {
    chave: "destruidor-de-hordas",
    nome: "Destruidor de hordas",
    resumo:
      "Uma vez por turno, ao atacar com arma, faça outro ataque com ela contra outra criatura a até 1,5 m da primeira.",
    acao: "especial",
  },
  {
    chave: "matador-de-gigantes",
    nome: "Matador de gigantes",
    resumo:
      "Quando uma criatura Grande ou maior, a até 1,5 m, ataca você, use a reação para atacá-la logo depois.",
    acao: "reacao",
  },
  {
    chave: "defesa-contra-multiplos-ataques",
    nome: "Defesa contra múltiplos ataques",
    resumo:
      "Quando uma criatura acerta você, sua CA sobe 4 contra os outros ataques dela até o fim do turno.",
    acao: "passiva",
  },
  {
    chave: "escapar-da-horda",
    nome: "Escapar da horda",
    resumo:
      "Ataques de oportunidade contra você têm desvantagem.",
    acao: "passiva",
  },
  {
    chave: "vontade-de-aco",
    nome: "Vontade de aço",
    resumo:
      "Tem vantagem para resistir a ficar amedrontado.",
    acao: "passiva",
  },
  {
    chave: "ataque-giratorio",
    nome: "Ataque giratório",
    resumo:
      "Ataca corpo a corpo todas as criaturas à sua escolha a até 1,5 m, com um ataque para cada.",
    acao: "acao",
  },
  {
    chave: "saraivada",
    nome: "Saraivada",
    resumo:
      "Ataca à distância todas as criaturas à sua escolha em um raio de 3 m, dentro do alcance da arma, com um ataque e uma munição para cada.",
    acao: "acao",
  },
  {
    chave: "manter-se-contra-a-mare",
    nome: "Manter-se contra a maré",
    resumo:
      "Quando um inimigo erra um ataque corpo a corpo contra você, use a reação para fazê-lo repetir o ataque contra outra criatura à sua escolha.",
    acao: "reacao",
  },

  // Raças
  {
    chave: "sopro-de-dragao",
    nome: "Sopro de dragão",
    resumo:
      "Solta a energia do seu ancestral. Cada criatura na área resiste e sofre metade se passar.",
    acao: "acao",
    usos: [{ nivel: 1, quantos: 1 }],
    porNivel: [
      { nivel: 1, valor: "2d6 de dano" },
      { nivel: 6, valor: "3d6 de dano" },
      { nivel: 11, valor: "4d6 de dano" },
      { nivel: 16, valor: "5d6 de dano" },
    ],
    voltaNo: "curto",
    cd: "constituicao",
  },
  {
    chave: "resistencia-implacavel",
    nome: "Resistência implacável",
    resumo:
      "Ao cair a 0 PV sem morrer na hora, fica com 1 PV.",
    acao: "especial",
    usos: [{ nivel: 1, quantos: 1 }],
    voltaNo: "longo",
  },
  {
    chave: "legado-infernal",
    nome: "Legado infernal",
    resumo:
      "Você conhece Taumaturgia. No nível 3, ganha Repreensão infernal, e no 5, Escuridão. O atributo é Carisma.",
    acao: "passiva",
  },
  {
    chave: "legado-repreensao",
    nome: "Legado: Repreensão infernal",
    resumo:
      "A partir do nível 3, conjura Repreensão infernal como se fosse do 2º círculo (3d10), sem gastar espaço.",
    acao: "reacao",
    usos: [{ nivel: 3, quantos: 1 }],
    voltaNo: "longo",
  },
  {
    chave: "legado-escuridao",
    nome: "Legado: Escuridão",
    resumo:
      "A partir do nível 5, conjura Escuridão sem gastar espaço.",
    acao: "acao",
    usos: [{ nivel: 5, quantos: 1 }],
    voltaNo: "longo",
  },
];
