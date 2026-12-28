import type { Habilidade } from "./habilidades";

/** Bardo, bruxo, clérigo, feiticeiro e mago. */
export const habilidadesMagicas: Habilidade[] = [
  // Bardo
  {
    chave: "inspiracao-de-bardo",
    nome: "Inspiração de bardo",
    resumo:
      "Dá um dado a alguém a até 18 m que ouça você. Nos próximos 10 minutos, a pessoa soma o dado em um ataque, teste de atributo ou resistência, depois de ver o d20. Só um dado por pessoa.",
    acao: "bonus",
    usos: [{ nivel: 1, quantos: 0 }],
    usosSomam: "carisma",
    porNivel: [
      { nivel: 1, valor: "1d6" },
      { nivel: 5, valor: "1d8" },
      { nivel: 10, valor: "1d10" },
      { nivel: 15, valor: "1d12" },
    ],
    voltaNo: "longo",
    voltaNoCurtoDesde: 5,
  },
  {
    chave: "pau-para-toda-obra",
    nome: "Pau para toda obra",
    resumo:
      "Soma metade da proficiência nos testes de atributo que ainda não a usam. Já está nas perícias e na iniciativa.",
    acao: "passiva",
  },
  {
    chave: "cancao-do-descanso",
    nome: "Canção do descanso",
    resumo:
      "Em um descanso curto com a sua música, quem gastar dados de vida recupera um pouco mais.",
    acao: "especial",
    porNivel: [
      { nivel: 2, valor: "mais 1d6" },
      { nivel: 9, valor: "mais 1d8" },
      { nivel: 13, valor: "mais 1d10" },
      { nivel: 17, valor: "mais 1d12" },
    ],
  },
  {
    chave: "fonte-de-inspiracao",
    nome: "Fonte de inspiração",
    resumo:
      "A Inspiração de bardo também volta no descanso curto. Já vale na ficha.",
    acao: "passiva",
  },
  {
    chave: "cancao-de-protecao",
    nome: "Canção de proteção",
    resumo:
      "Até o fim do seu próximo turno, você e os aliados a até 9 m que ouçam você têm vantagem para resistir a medo e encantamento.",
    acao: "acao",
  },
  {
    chave: "inspiracao-superior",
    nome: "Inspiração superior",
    resumo:
      "Ao rolar iniciativa sem nenhum uso de Inspiração de bardo, recupera 1.",
    acao: "passiva",
  },
  {
    chave: "palavras-cortantes",
    nome: "Palavras cortantes",
    resumo:
      "Quando alguém a até 18 m rola ataque, teste de atributo ou dano, gaste uma Inspiração de bardo e subtraia o dado. Precisa ser antes de saber o resultado. Não afeta quem não ouve você ou não pode ser enfeitiçado.",
    acao: "reacao",
  },
  {
    chave: "pericia-inigualavel",
    nome: "Perícia inigualável",
    resumo:
      "Em um teste de atributo, gaste uma Inspiração de bardo e some o dado, depois de rolar e antes de saber o resultado.",
    acao: "especial",
  },

  // Bruxo
  {
    chave: "bencao-do-obscuro",
    nome: "Bênção do obscuro",
    resumo:
      "Ao derrubar um inimigo a 0 PV, ganha PV temporários iguais ao seu Carisma mais o seu nível, pelo menos 1.",
    acao: "passiva",
  },
  {
    chave: "sorte-do-obscuro",
    nome: "Sorte do próprio obscuro",
    resumo:
      "Some 1d10 em um teste de atributo ou resistência, depois de rolar e antes do efeito.",
    acao: "especial",
    usos: [{ nivel: 6, quantos: 1 }],
    voltaNo: "curto",
  },
  {
    chave: "resistencia-abissal",
    nome: "Resistência abissal",
    resumo:
      "Ao fim de cada descanso, escolha um tipo de dano e sofra só metade dele. Armas mágicas ou de prata ignoram isso.",
    acao: "passiva",
  },
  {
    chave: "lancar-no-inferno",
    nome: "Lançar no inferno",
    resumo:
      "Ao acertar um ataque, manda o alvo para um pesadelo nos planos inferiores até o fim do seu próximo turno. Na volta, se não for corruptor, ele sofre 10d10 de dano psíquico.",
    acao: "especial",
    usos: [{ nivel: 14, quantos: 1 }],
    voltaNo: "longo",
  },
  {
    chave: "pacto-da-corrente",
    nome: "Pacto da Corrente",
    resumo:
      "Você conhece Convocar familiar e pode conjurá-la como ritual. O familiar pode ser diabrete, pseudodragão, quasit ou sprite. Abrindo mão de um ataque, você faz o familiar atacar com a reação dele.",
    acao: "passiva",
  },
  {
    chave: "pacto-da-lamina",
    nome: "Pacto da Lâmina",
    resumo:
      "Cria na mão uma arma corpo a corpo à sua escolha, com a qual tem proficiência e que conta como mágica. Também pode ligar uma arma mágica a você com um ritual de 1 hora.",
    acao: "acao",
  },
  {
    chave: "pacto-do-tomo",
    nome: "Pacto do Tomo",
    resumo:
      "Seu patrono lhe dá o Livro das Sombras, com três truques de qualquer classe. Com ele em mãos, você os usa à vontade.",
    acao: "passiva",
  },
  {
    chave: "armadura-de-sombras",
    nome: "Armadura de sombras",
    resumo:
      "Conjura Armadura arcana em você, à vontade, sem espaço nem materiais.",
    acao: "acao",
  },
  {
    chave: "correntes-de-carceri",
    nome: "Correntes de Cárceri",
    resumo:
      "Conjura Imobilizar monstro em celestiais, corruptores ou elementais, à vontade. A mesma criatura, só de novo depois de um descanso longo.",
    acao: "acao",
  },
  {
    chave: "encharcar-a-mente",
    nome: "Encharcar a mente",
    resumo:
      "Conjura Lentidão uma vez, gastando um espaço de bruxo.",
    acao: "acao",
    usos: [{ nivel: 1, quantos: 1 }],
    voltaNo: "longo",
  },
  {
    chave: "escultor-de-carne",
    nome: "Escultor de carne",
    resumo:
      "Conjura Metamorfose uma vez, gastando um espaço de bruxo.",
    acao: "acao",
    usos: [{ nivel: 1, quantos: 1 }],
    voltaNo: "longo",
  },
  {
    chave: "idioma-bestial",
    nome: "Idioma bestial",
    resumo:
      "Conjura Falar com animais à vontade, sem gastar espaço.",
    acao: "acao",
  },
  {
    chave: "influencia-enganadora",
    nome: "Influência enganadora",
    resumo:
      "Tem proficiência em Enganação e Persuasão. Já está na ficha.",
    acao: "passiva",
  },
  {
    chave: "lacaios-do-caos",
    nome: "Lacaios do caos",
    resumo:
      "Conjura Conjurar elemental uma vez, gastando um espaço de bruxo.",
    acao: "acao",
    usos: [{ nivel: 1, quantos: 1 }],
    voltaNo: "longo",
  },
  {
    chave: "ladrao-dos-cinco-destinos",
    nome: "Ladrão dos cinco destinos",
    resumo:
      "Conjura Perdição uma vez, gastando um espaço de bruxo.",
    acao: "acao",
    usos: [{ nivel: 1, quantos: 1 }],
    voltaNo: "longo",
  },
  {
    chave: "lamina-sedenta",
    nome: "Lâmina sedenta",
    resumo:
      "Com a arma do pacto, ataca duas vezes ao usar a ação Atacar.",
    acao: "passiva",
  },
  {
    chave: "lanca-mistica",
    nome: "Lança mística",
    resumo:
      "A Rajada mística alcança 90 m. Só vale para quem conhece esse truque.",
    acao: "passiva",
  },
  {
    chave: "livro-de-segredos-antigos",
    nome: "Livro de segredos antigos",
    resumo:
      "Seu Livro das Sombras guarda dois rituais do 1º círculo, de qualquer classe, e outros que você encontrar. Você também conjura como ritual as magias de bruxo que tenham essa opção.",
    acao: "passiva",
  },
  {
    chave: "mascara-das-muitas-faces",
    nome: "Máscara das muitas faces",
    resumo:
      "Conjura Disfarçar-se à vontade, sem gastar espaço.",
    acao: "acao",
  },
  {
    chave: "mestre-das-infindaveis-formas",
    nome: "Mestre das infindáveis formas",
    resumo:
      "Conjura Alterar-se à vontade, sem gastar espaço.",
    acao: "acao",
  },
  {
    chave: "olhar-de-duas-mentes",
    nome: "Olhar de duas mentes",
    resumo:
      "Toca um humanoide voluntário e percebe o mundo pelos sentidos dele até o fim do seu próximo turno. Pode prolongar com a ação. Enquanto isso, fica cego e surdo ao que está à sua volta.",
    acao: "acao",
  },
  {
    chave: "olhos-do-guardiao-das-runas",
    nome: "Olhos do guardião das runas",
    resumo:
      "Lê qualquer escrita.",
    acao: "passiva",
  },
  {
    chave: "palavra-terrivel",
    nome: "Palavra terrível",
    resumo:
      "Conjura Confusão uma vez, gastando um espaço de bruxo.",
    acao: "acao",
    usos: [{ nivel: 1, quantos: 1 }],
    voltaNo: "longo",
  },
  {
    chave: "passo-ascendente",
    nome: "Passo ascendente",
    resumo:
      "Conjura Levitação em você, à vontade, sem espaço nem materiais.",
    acao: "acao",
  },
  {
    chave: "rajada-agonizante",
    nome: "Rajada agonizante",
    resumo:
      "Soma o Carisma no dano de cada raio da Rajada mística. Já está nos ataques da ficha. Só vale para quem conhece esse truque.",
    acao: "passiva",
  },
  {
    chave: "rajada-repulsiva",
    nome: "Rajada repulsiva",
    resumo:
      "Cada raio da Rajada mística que acertar pode empurrar o alvo até 3 m. Só vale para quem conhece esse truque.",
    acao: "especial",
  },
  {
    chave: "salto-transcendental",
    nome: "Salto transcendental",
    resumo:
      "Conjura Salto em você, à vontade, sem espaço nem materiais.",
    acao: "acao",
  },
  {
    chave: "sinal-de-mau-agouro",
    nome: "Sinal de mau agouro",
    resumo:
      "Conjura Rogar maldição uma vez, gastando um espaço de bruxo.",
    acao: "acao",
    usos: [{ nivel: 1, quantos: 1 }],
    voltaNo: "longo",
  },
  {
    chave: "sorvedor-de-vida",
    nome: "Sorvedor de vida",
    resumo:
      "A arma do pacto causa dano necrótico a mais, igual ao seu Carisma, pelo menos 1.",
    acao: "passiva",
  },
  {
    chave: "sussurros-da-sepultura",
    nome: "Sussurros da sepultura",
    resumo:
      "Conjura Falar com os mortos à vontade, sem gastar espaço.",
    acao: "acao",
  },
  {
    chave: "sussurros-sedutores",
    nome: "Sussurros sedutores",
    resumo:
      "Conjura Compulsão uma vez, gastando um espaço de bruxo.",
    acao: "acao",
    usos: [{ nivel: 1, quantos: 1 }],
    voltaNo: "longo",
  },
  {
    chave: "uno-com-as-sombras",
    nome: "Uno com as sombras",
    resumo:
      "Na penumbra ou no escuro, fica invisível até se mover, agir ou reagir.",
    acao: "acao",
  },
  {
    chave: "vigor-abissal",
    nome: "Vigor abissal",
    resumo:
      "Conjura Vida falsa em você, à vontade, como do 1º círculo, sem espaço nem materiais.",
    acao: "acao",
  },
  {
    chave: "visao-da-bruxa",
    nome: "Visão da bruxa",
    resumo:
      "Vê a forma verdadeira de metamorfos e de quem se esconde com ilusão ou transmutação, a até 9 m.",
    acao: "passiva",
  },
  {
    chave: "visao-diabolica",
    nome: "Visão diabólica",
    resumo:
      "Enxerga no escuro, mesmo mágico, até 36 m.",
    acao: "passiva",
  },
  {
    chave: "visao-mistica",
    nome: "Visão mística",
    resumo:
      "Conjura Detectar magia à vontade, sem gastar espaço.",
    acao: "acao",
  },
  {
    chave: "visoes-de-reinos-distantes",
    nome: "Visões de reinos distantes",
    resumo:
      "Conjura Olho arcano à vontade, sem gastar espaço.",
    acao: "acao",
  },
  {
    chave: "visoes-nas-brumas",
    nome: "Visões nas brumas",
    resumo:
      "Conjura Imagem silenciosa à vontade, sem espaço nem materiais.",
    acao: "acao",
  },
  {
    chave: "voz-do-mestre-das-correntes",
    nome: "Voz do mestre das correntes",
    resumo:
      "Fala com o familiar pela mente, percebe pelos sentidos dele e fala pela boca dele, no mesmo plano.",
    acao: "passiva",
  },
  {
    chave: "arcana-mistica-6",
    nome: "Arcana mística do 6º círculo",
    resumo:
      "Conjura a magia escolhida sem gastar espaço.",
    acao: "especial",
    usos: [{ nivel: 11, quantos: 1 }],
    voltaNo: "longo",
  },
  {
    chave: "arcana-mistica-7",
    nome: "Arcana mística do 7º círculo",
    resumo:
      "Conjura a magia escolhida sem gastar espaço.",
    acao: "especial",
    usos: [{ nivel: 13, quantos: 1 }],
    voltaNo: "longo",
  },
  {
    chave: "arcana-mistica-8",
    nome: "Arcana mística do 8º círculo",
    resumo:
      "Conjura a magia escolhida sem gastar espaço.",
    acao: "especial",
    usos: [{ nivel: 15, quantos: 1 }],
    voltaNo: "longo",
  },
  {
    chave: "arcana-mistica-9",
    nome: "Arcana mística do 9º círculo",
    resumo:
      "Conjura a magia escolhida sem gastar espaço.",
    acao: "especial",
    usos: [{ nivel: 17, quantos: 1 }],
    voltaNo: "longo",
  },
  {
    chave: "mestre-mistico",
    nome: "Mestre místico",
    resumo:
      "Em 1 minuto, pede ajuda ao patrono e recupera todos os espaços de magia.",
    acao: "especial",
    usos: [{ nivel: 20, quantos: 1 }],
    voltaNo: "longo",
  },

  // Clérigo
  {
    chave: "canalizar-divindade",
    nome: "Canalizar divindade",
    resumo:
      "Usado em Expulsar mortos-vivos ou no efeito do seu domínio.",
    acao: "especial",
    usos: [{ nivel: 2, quantos: 1 }, { nivel: 6, quantos: 2 }, { nivel: 18, quantos: 3 }],
    voltaNo: "curto",
  },
  {
    chave: "expulsar-mortos-vivos",
    nome: "Canalizar: expulsar mortos-vivos",
    resumo:
      "Mortos-vivos a até 9 m que vejam ou ouçam você resistem com Sabedoria ou fogem por 1 minuto, ou até sofrer dano.",
    acao: "acao",
  },
  {
    chave: "destruir-mortos-vivos",
    nome: "Destruir mortos-vivos",
    resumo:
      "Ao falhar contra Expulsar mortos-vivos, os mais fracos são destruídos na hora.",
    acao: "passiva",
    porNivel: [
      { nivel: 5, valor: "desafio até 1/2" },
      { nivel: 8, valor: "desafio até 1" },
      { nivel: 11, valor: "desafio até 2" },
      { nivel: 14, valor: "desafio até 3" },
      { nivel: 17, valor: "desafio até 4" },
    ],
  },
  {
    chave: "intervencao-divina",
    nome: "Intervenção divina",
    resumo:
      "Peça ajuda ao seu deus e role um d100. Se sair até o seu nível, ele atende, e o mestre decide como. Se der certo, só de novo depois de 7 dias. Se não, depois de um descanso longo.",
    acao: "acao",
    porNivel: [
      { nivel: 10, valor: "role um d100" },
      { nivel: 20, valor: "funciona sempre, sem rolar" },
    ],
  },
  {
    chave: "discipulo-da-vida",
    nome: "Discípulo da vida",
    resumo:
      "Suas magias de cura do 1º círculo em diante recuperam mais 2 PV, somados ao círculo do espaço.",
    acao: "passiva",
  },
  {
    chave: "preservar-a-vida",
    nome: "Canalizar: preservar a vida",
    resumo:
      "Divide cinco vezes o seu nível em PV entre criaturas a até 9 m. Ninguém passa da metade do próprio máximo. Não afeta mortos-vivos nem constructos.",
    acao: "acao",
  },
  {
    chave: "curandeiro-abencoado",
    nome: "Curandeiro abençoado",
    resumo:
      "Quando a sua magia de cura do 1º círculo em diante cura outra pessoa, você também recupera 2 PV mais o círculo do espaço.",
    acao: "passiva",
  },
  {
    chave: "golpe-divino",
    nome: "Golpe divino",
    resumo:
      "Uma vez por turno, ao acertar com uma arma, causa dano radiante a mais.",
    acao: "especial",
    porNivel: [
      { nivel: 8, valor: "1d8 a mais" },
      { nivel: 14, valor: "2d8 a mais" },
    ],
  },
  {
    chave: "cura-suprema",
    nome: "Cura suprema",
    resumo:
      "Nas suas magias de cura, não role os dados: use o maior resultado possível.",
    acao: "passiva",
  },

  // Feiticeiro
  {
    chave: "pontos-de-feiticaria",
    nome: "Pontos de feitiçaria",
    resumo:
      "Pontos que você gasta na metamagia e para criar espaços de magia.",
    acao: "especial",
    usos: Array.from({ length: 19 }, (_, i) => ({ nivel: i + 2, quantos: i + 2 })),
    voltaNo: "longo",
  },
  {
    chave: "conjuracao-flexivel",
    nome: "Conjuração flexível",
    resumo:
      "Troca pontos de feitiçaria por um espaço: 2 pontos para o 1º círculo, 3 para o 2º, 5 para o 3º, 6 para o 4º e 7 para o 5º. Ou gasta um espaço e ganha pontos iguais ao círculo. Os espaços criados somem no descanso longo.",
    acao: "bonus",
  },
  {
    chave: "magia-acelerada",
    nome: "Magia acelerada",
    resumo:
      "2 pontos: uma magia de 1 ação passa a ser de ação bônus.",
    acao: "especial",
  },
  {
    chave: "magia-aumentada",
    nome: "Magia aumentada",
    resumo:
      "3 pontos: um alvo tem desvantagem na primeira resistência contra a magia.",
    acao: "especial",
  },
  {
    chave: "magia-cuidadosa",
    nome: "Magia cuidadosa",
    resumo:
      "1 ponto: até o seu modificador de Carisma em criaturas, pelo menos uma, passa sozinha na resistência contra a magia.",
    acao: "especial",
  },
  {
    chave: "magia-distante",
    nome: "Magia distante",
    resumo:
      "1 ponto: dobra o alcance da magia. Se for de toque, alcança 9 m.",
    acao: "especial",
  },
  {
    chave: "magia-duplicada",
    nome: "Magia duplicada",
    resumo:
      "Pontos iguais ao círculo, ou 1 se for truque: uma magia de um só alvo atinge também um segundo.",
    acao: "especial",
  },
  {
    chave: "magia-estendida",
    nome: "Magia estendida",
    resumo:
      "1 ponto: dobra a duração de uma magia de 1 minuto ou mais, até 24 horas.",
    acao: "especial",
  },
  {
    chave: "magia-potencializada",
    nome: "Magia potencializada",
    resumo:
      "1 ponto: role de novo até o seu modificador de Carisma em dados de dano, pelo menos um. Pode ser usada junto com outra metamagia.",
    acao: "especial",
  },
  {
    chave: "magia-sutil",
    nome: "Magia sutil",
    resumo:
      "1 ponto: conjura sem palavras nem gestos.",
    acao: "especial",
  },
  {
    chave: "restauracao-mistica",
    nome: "Restauração mística",
    resumo:
      "Recupera 4 pontos de feitiçaria em cada descanso curto. O app já faz isso no descanso.",
    acao: "passiva",
  },
  {
    chave: "resiliencia-draconica",
    nome: "Resiliência dracônica",
    resumo:
      "Ganha 1 PV a mais por nível e, sem armadura, a CA é 13 mais Destreza. Já está nos números da ficha.",
    acao: "passiva",
  },
  {
    chave: "afinidade-elemental",
    nome: "Afinidade elemental",
    resumo:
      "Nas magias com o tipo de dano do seu ancestral, soma o Carisma em uma rolagem de dano. Com 1 ponto de feitiçaria, sofre metade desse tipo de dano por 1 hora.",
    acao: "especial",
  },
  {
    chave: "asas-de-dragao",
    nome: "Asas de dragão",
    resumo:
      "Cria asas e voa com o seu deslocamento, até guardá-las com outra ação bônus. Não funciona com armadura que não seja feita para elas.",
    acao: "bonus",
  },
  {
    chave: "presenca-draconica",
    nome: "Presença dracônica",
    resumo:
      "Gaste 5 pontos de feitiçaria: por 1 minuto, com concentração, inimigos que comecem o turno a até 18 m resistem com Sabedoria ou ficam enfeitiçados ou amedrontados, à sua escolha. Quem resiste fica imune por 24 horas.",
    acao: "acao",
  },

  // Mago
  {
    chave: "recuperacao-arcana",
    nome: "Recuperação arcana",
    resumo:
      "Uma vez por dia, em um descanso curto, recupera espaços de magia. Gaste o uso aqui e devolva os espaços na aba Magias, com o +: a soma dos círculos vai até metade do seu nível, arredondada para cima. Não vale para espaços do 6º círculo em diante.",
    acao: "especial",
    usos: [{ nivel: 1, quantos: 1 }],
    voltaNo: "longo",
  },
  {
    chave: "grimorio",
    nome: "Grimório",
    resumo:
      "Suas magias ficam no grimório, e você prepara algumas por dia. Ao achar uma magia de mago de um círculo que já conjura, pode copiá-la: 2 horas e 50 PO por círculo. Para isso, use Adicionar magia e desconte o ouro na Mochila.",
    acao: "passiva",
  },
  {
    chave: "evocador-instruido",
    nome: "Evocador instruído",
    resumo:
      "Copiar magias de evocação para o grimório custa metade do ouro e do tempo.",
    acao: "passiva",
  },
  {
    chave: "esculpir-magias",
    nome: "Esculpir magias",
    resumo:
      "Nas suas magias de evocação, escolha criaturas em número de 1 mais o círculo: elas passam na resistência e não sofrem dano.",
    acao: "especial",
  },
  {
    chave: "truque-potente",
    nome: "Truque potente",
    resumo:
      "Quem passa na resistência contra um truque seu de dano ainda sofre metade.",
    acao: "passiva",
  },
  {
    chave: "evocacao-potencializada",
    nome: "Evocação potencializada",
    resumo:
      "Soma a Inteligência em uma rolagem de dano das suas magias de evocação.",
    acao: "passiva",
  },
  {
    chave: "sobrecarga",
    nome: "Sobrecarga",
    resumo:
      "Uma magia sua, do 1º ao 5º círculo, causa o dano máximo. A primeira vez é de graça. De novo antes de um descanso longo, você sofre 2d12 necrótico por círculo, e mais 1d12 por círculo a cada nova vez.",
    acao: "especial",
  },
  {
    chave: "dominar-magia",
    nome: "Dominar magia",
    resumo:
      "Uma magia do 1º e uma do 2º círculo do seu grimório saem à vontade, no menor círculo, quando estão preparadas. Na aba Magias, elas mostram isso. Dá para trocá-las com 8 horas de estudo.",
    acao: "passiva",
  },
  {
    chave: "assinatura-magica",
    nome: "Assinatura mágica",
    resumo:
      "Duas magias do 3º círculo do grimório ficam sempre preparadas, fora do limite, e cada uma sai uma vez sem gastar espaço. Este contador é o da primeira.",
    acao: "especial",
    usos: [{ nivel: 20, quantos: 1 }],
    voltaNo: "curto",
  },
  {
    chave: "segunda-assinatura-magica",
    nome: "Segunda assinatura mágica",
    resumo: "O uso sem gastar espaço da outra magia que você escolheu.",
    acao: "especial",
    usos: [{ nivel: 20, quantos: 1 }],
    voltaNo: "curto",
  },
];
