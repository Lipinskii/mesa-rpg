/** As habilidades das subclasses e dos talentos do Livro do Jogador, em palavras próprias. */
import type { ObjectType } from "convex/values";
import type { camposDaHabilidade } from "../tipos";

type Campos = ObjectType<typeof camposDaHabilidade>;
type Habilidade = { chave: string; nome: string; resumo: string } & Campos;

const h = (
  chave: string, nome: string, acao: Campos["acao"], resumo: string, resto: Partial<Campos> = {},
): Habilidade => ({ chave, nome, resumo, acao, ...resto });

const umaVez = (nivel: number, voltaNo: "curto" | "longo"): Partial<Campos> => ({
  usos: [{ nivel, quantos: 1 }], voltaNo,
});
/** Tantas vezes quanto a Sabedoria, pelo menos uma. */
const pelaSabedoria: Partial<Campos> = {
  usos: [{ nivel: 1, quantos: 0 }], usosSomam: "sabedoria", voltaNo: "longo",
};
const golpeDivino = (chave: string, dano: string) =>
  h(`golpe-divino-${chave}`, "Golpe divino", "especial", `Uma vez por turno, ao acertar com uma arma, causa mais dano ${dano}.`, {
    porNivel: [{ nivel: 8, valor: "1d8 a mais" }, { nivel: 14, valor: "2d8 a mais" }],
  });
const instruido = (escola: string, nome: string) =>
  h(`${escola}-instruida`, `${nome} com facilidade`, "passiva", `Copiar magias de ${nome.toLowerCase()} para o grimório custa metade do ouro e do tempo.`);
const manobra = (chave: string, nome: string, acao: Campos["acao"], resumo: string) =>
  h(`manobra-${chave}`, nome, acao, `${resumo} Gasta um dado de superioridade.`);

export const habilidadesDoLivro: Habilidade[] = [
  // Bárbaro: Guerreiro Totêmico
  h("conselheiro-espiritual", "Conselheiro espiritual", "passiva", "Você conjura Sentido bestial e Falar com animais, só como rituais."),
  h("totem-aguia", "Totem espiritual: águia", "passiva", "Em fúria e sem armadura pesada, os ataques de oportunidade contra você têm desvantagem, e você pode usar Disparada com a ação bônus."),
  h("totem-lobo", "Totem espiritual: lobo", "passiva", "Em fúria, seus aliados têm vantagem nos ataques corpo a corpo contra inimigos a até 1,5 m de você."),
  h("totem-urso", "Totem espiritual: urso", "passiva", "Em fúria, você sofre metade de todo tipo de dano, menos o psíquico."),
  h("aspecto-aguia", "Aspecto da besta: águia", "passiva", "Você enxerga detalhes a até 1,6 km como se estivesse a 30 m, e a penumbra não atrapalha a sua Percepção."),
  h("aspecto-lobo", "Aspecto da besta: lobo", "passiva", "Você rastreia mesmo viajando em passo rápido e anda furtivo em passo normal."),
  h("aspecto-urso", "Aspecto da besta: urso", "passiva", "Sua capacidade de carga dobra, e você tem vantagem nos testes de Força para empurrar, puxar, erguer ou quebrar."),
  h("andarilho-espiritual", "Andarilho espiritual", "passiva", "Você conjura Comunhão com a natureza, só como ritual. O seu animal aparece como espírito para dar as respostas."),
  h("sintonia-aguia", "Sintonia totêmica: águia", "passiva", "Em fúria, você voa com o mesmo deslocamento que tem no chão, mas cai se terminar o turno no ar."),
  h("sintonia-lobo", "Sintonia totêmica: lobo", "bonus", "Em fúria, ao acertar corpo a corpo uma criatura Grande ou menor, você pode derrubá-la com a ação bônus."),
  h("sintonia-urso", "Sintonia totêmica: urso", "passiva", "Em fúria, inimigos a até 1,5 m têm desvantagem para atacar outros que não sejam você ou alguém com esta mesma habilidade. Não vale para quem não vê ou não ouve você, nem para quem não pode ser amedrontado."),

  // Bardo: Bravura
  h("inspiracao-em-combate", "Inspiração em combate", "especial", "Quem tem o seu dado de inspiração pode somá-lo ao dano de um ataque que acabou de acertar ou, com a reação, à própria CA contra um ataque."),
  h("magia-de-batalha", "Magia de batalha", "bonus", "Depois de conjurar uma magia de bardo com a ação, ataque uma vez com arma usando a ação bônus."),

  // Bruxo: Arquifada
  h("presenca-feerica", "Presença feérica", "acao", "Quem estiver em um cubo de 3 m em volta de você resiste com Sabedoria ou fica enfeitiçado ou amedrontado, à sua escolha, até o fim do seu próximo turno.", { ...umaVez(1, "curto"), cd: "carisma" }),
  h("nevoa-de-fuga", "Névoa de fuga", "reacao", "Ao sofrer dano, fique invisível e apareça em um lugar que você veja a até 18 m. A invisibilidade dura até o começo do seu próximo turno, ou até você atacar ou conjurar.", umaVez(6, "curto")),
  h("defesa-sedutora", "Defesa sedutora", "reacao", "Você não pode ser enfeitiçado. Se alguém tentar, use a reação para devolver: a criatura resiste com Sabedoria ou fica enfeitiçada por você por 1 minuto, ou até sofrer dano.", { cd: "carisma" }),
  h("delirio-sombrio", "Delírio sombrio", "acao", "Uma criatura a até 18 m resiste com Sabedoria ou fica enfeitiçada ou amedrontada por 1 minuto, perdida em um reino de névoa onde só percebe você e a ilusão. Pede concentração e acaba se ela sofrer dano.", { ...umaVez(14, "curto"), cd: "carisma" }),
  // Bruxo: Grande Antigo
  h("despertar-a-mente", "Despertar a mente", "passiva", "Você fala pela mente com qualquer criatura que veja a até 18 m, sem precisar da mesma língua. Ela só precisa entender algum idioma."),
  h("protecao-entropica", "Proteção entrópica", "reacao", "Dê desvantagem a um ataque contra você. Se ele errar, seu próximo ataque contra a criatura tem vantagem, até o fim do seu próximo turno.", umaVez(6, "curto")),
  h("escudo-de-pensamentos", "Escudo de pensamentos", "passiva", "Ninguém lê a sua mente sem permissão. Você sofre metade do dano psíquico, e quem o causa sofre o mesmo tanto."),
  h("criar-lacaio", "Criar lacaio", "acao", "Toque um humanoide incapacitado: ele fica enfeitiçado até que alguém remova a maldição ou a condição, ou até você usar de novo. Vocês se falam pela mente no mesmo plano."),

  // Clérigo: Conhecimento
  h("conhecimento-das-eras", "Canalizar: conhecimento das eras", "acao", "Por 10 minutos, você tem proficiência em uma perícia ou ferramenta à sua escolha."),
  h("ler-pensamentos", "Canalizar: ler pensamentos", "acao", "Uma criatura a até 18 m resiste com Sabedoria ou você lê os pensamentos dela por 1 minuto. Com outra ação, encerre para conjurar Sugestão nela sem gastar espaço, e ela falha sozinha. Se ela resistir, só depois de um descanso longo.", { cd: "sabedoria" }),
  h("conjuracao-poderosa", "Conjuração poderosa", "passiva", "Seus truques de clérigo somam a Sabedoria no dano. Já está nos números da ficha."),
  h("visoes-do-passado", "Visões do passado", "especial", "Medite ao menos 1 minuto, até tantos minutos quanto a sua Sabedoria, para ver a história de um objeto que segura ou do lugar onde está. Pede concentração.", umaVez(17, "curto")),
  // Clérigo: Enganação
  h("bencao-do-trapaceiro", "Bênção do trapaceiro", "acao", "Toque outra criatura voluntária: por 1 hora, ela tem vantagem em Furtividade. Usar de novo encerra a anterior."),
  h("invocar-duplicidade", "Canalizar: invocar duplicidade", "acao", "Por 1 minuto, com concentração, uma cópia ilusória sua aparece a até 9 m. Você a move 9 m com a ação bônus, até 36 m de você, e conjura como se estivesse no lugar dela. Se os dois estiverem a até 1,5 m do alvo, você ataca com vantagem."),
  h("manto-de-sombras-divino", "Canalizar: manto de sombras", "acao", "Fique invisível até o fim do seu próximo turno, ou até atacar ou conjurar."),
  golpeDivino("veneno", "de veneno"),
  h("duplicidade-aprimorada", "Duplicidade aprimorada", "passiva", "Invocar duplicidade cria até quatro cópias. Com a ação bônus, você move quantas quiser."),
  // Clérigo: Guerra
  h("sacerdote-da-guerra", "Sacerdote da guerra", "bonus", "Ao usar a ação Atacar, dê mais um ataque com arma usando a ação bônus.", pelaSabedoria),
  h("ataque-dirigido", "Canalizar: ataque dirigido", "especial", "Some 10 a um ataque seu, depois de ver o dado e antes de saber se acertou."),
  h("bencao-do-deus-da-guerra", "Canalizar: bênção do deus da guerra", "reacao", "Some 10 ao ataque de uma criatura a até 9 m, depois de ver o dado e antes de saber se acertou."),
  golpeDivino("arma", "do mesmo tipo da arma"),
  h("avatar-da-batalha", "Avatar da batalha", "passiva", "Você sofre metade do dano de concussão, corte e perfuração de armas que não sejam mágicas."),
  // Clérigo: Luz
  h("labareda-protetora", "Labareda protetora", "reacao", "Dê desvantagem ao ataque de uma criatura que você veja a até 9 m, antes de saber se acertou. Não afeta quem não pode ficar cego.", pelaSabedoria),
  h("radiancia-do-amanhecer", "Canalizar: radiância do amanhecer", "acao", "Desfaz a escuridão mágica a até 9 m. Cada inimigo nessa área resiste com Constituição: 2d10 mais o seu nível de dano radiante, ou metade.", { cd: "sabedoria" }),
  h("labareda-aprimorada", "Labareda aprimorada", "passiva", "A Labareda protetora também defende os outros, quando você vê o atacante a até 9 m."),
  h("coroa-de-luz", "Coroa de luz", "acao", "Por 1 minuto, você emite luz plena a 18 m e penumbra por mais 9 m. Inimigos na luz plena têm desvantagem para resistir às suas magias de fogo ou de dano radiante."),
  // Clérigo: Natureza
  h("enfeiticar-animais-e-plantas", "Canalizar: enfeitiçar animais e plantas", "acao", "Animais e plantas a até 9 m que vejam você resistem com Sabedoria ou ficam enfeitiçados e amistosos por 1 minuto, ou até sofrer dano.", { cd: "sabedoria" }),
  h("amortecer-elementos", "Amortecer elementos", "reacao", "Quando você ou alguém a até 9 m sofrer dano ácido, de frio, de fogo, elétrico ou de trovão, reduza esse dano à metade."),
  golpeDivino("elemental", "de frio, de fogo ou elétrico, à sua escolha"),
  h("senhor-da-natureza", "Senhor da natureza", "bonus", "Diga aos animais e plantas que enfeitiçou o que cada um fará no próximo turno."),
  // Clérigo: Tempestade
  h("ira-da-tormenta", "Ira da tormenta", "reacao", "Quando alguém a até 1,5 m acertar você, ele resiste com Destreza: 2d8 de dano elétrico ou de trovão, ou metade.", { ...pelaSabedoria, cd: "sabedoria" }),
  h("ira-destruidora", "Canalizar: ira destruidora", "especial", "Ao rolar dano elétrico ou de trovão, use o máximo dos dados."),
  h("golpe-de-relampago", "Golpe de relâmpago", "passiva", "Ao causar dano elétrico a uma criatura Grande ou menor, você pode empurrá-la até 3 m."),
  golpeDivino("trovao", "de trovão"),
  h("filho-da-tormenta", "Filho da tormenta", "passiva", "Ao ar livre, você voa com o mesmo deslocamento que tem no chão."),

  // Druida: Lua
  h("forma-selvagem-de-combate", "Forma selvagem de combate", "bonus", "Vire um animal que já viu com a ação bônus, por até metade do seu nível em horas. Transformado, gaste um espaço de magia com a ação bônus para recuperar 1d8 PV por círculo. O desafio permitido é maior que o dos outros druidas.", {
    substitui: "forma-selvagem", usos: [{ nivel: 2, quantos: 2 }, { nivel: 20, quantos: -1 }], voltaNo: "curto",
    porNivel: [
      { nivel: 2, valor: "desafio até 1, sem voo nem natação" }, { nivel: 4, valor: "desafio até 1, sem voo" },
      { nivel: 6, valor: "desafio até 2, sem voo" }, { nivel: 8, valor: "desafio até 2" }, { nivel: 9, valor: "desafio até 3" },
      { nivel: 12, valor: "desafio até 4" }, { nivel: 15, valor: "desafio até 5" }, { nivel: 18, valor: "desafio até 6" },
    ],
  }),
  h("ataque-primitivo", "Ataque primitivo", "passiva", "Na forma de animal, seus ataques contam como mágicos."),
  h("forma-selvagem-elemental", "Forma selvagem elemental", "bonus", "Gaste dois usos da forma selvagem para virar um elemental do ar, da água, do fogo ou da terra."),
  h("mil-formas", "Mil formas", "passiva", "Você conjura Alterar-se à vontade, sem gastar espaço."),

  // Feiticeiro: Magia Selvagem
  h("surto-de-magia-selvagem", "Surto de magia selvagem", "especial", "Depois de uma magia sua do 1º círculo em diante, o mestre pode pedir um d20. Com 1, role na tabela de surtos do livro. No máximo um por turno."),
  h("mares-do-caos", "Marés do caos", "especial", "Dê vantagem a um ataque, teste ou resistência seu. Antes de o uso voltar, o mestre pode pedir um surto depois de uma magia sua, e aí o uso volta na hora.", umaVez(1, "longo")),
  h("dobrar-a-sorte", "Dobrar a sorte", "reacao", "Gaste 2 pontos de feitiçaria para somar ou tirar 1d4 do ataque, teste ou resistência de outra criatura que você veja, depois do dado e antes do efeito."),
  h("caos-controlado", "Caos controlado", "passiva", "Na tabela de surtos, role duas vezes e escolha o resultado."),
  h("bombardeio-de-magia", "Bombardeio de magia", "passiva", "Uma vez por turno, se um dado de dano da sua magia sair no máximo, role-o de novo e some."),

  // Guerreiro: Cavaleiro Arcano
  h("vinculo-com-arma", "Vínculo com arma", "bonus", "Com um ritual de 1 hora, ligue-se a até duas armas. Ninguém desarma você delas e, com a ação bônus, uma volta para a sua mão se estiver no mesmo plano."),
  h("magia-de-guerra", "Magia de guerra", "bonus", "Depois de usar um truque com a ação, ataque uma vez com arma usando a ação bônus."),
  h("golpe-mistico", "Golpe místico", "passiva", "Quem você acerta com arma tem desvantagem para resistir à sua próxima magia, até o fim do seu próximo turno."),
  h("investida-arcana", "Investida arcana", "especial", "Ao usar Surto de ação, apareça em um lugar que você veja a até 9 m, antes ou depois da ação extra."),
  h("magia-de-guerra-aprimorada", "Magia de guerra aprimorada", "bonus", "O ataque com a ação bônus também vale depois de conjurar uma magia com a ação."),
  // Guerreiro: Mestre de Batalha
  h("dados-de-superioridade", "Dados de superioridade", "especial", "Cada manobra gasta um destes dados, e só dá para usar uma manobra por ataque. A CD é a das manobras que pedem resistência.", {
    usos: [{ nivel: 3, quantos: 4 }, { nivel: 7, quantos: 5 }, { nivel: 15, quantos: 6 }], voltaNo: "curto", cd: ["forca", "destreza"],
    porNivel: [{ nivel: 3, valor: "d8" }, { nivel: 10, valor: "d10" }, { nivel: 18, valor: "d12" }],
  }),
  h("conheca-seu-inimigo", "Conheça seu inimigo", "especial", "Observe alguém por 1 minuto fora de combate para saber se ele é melhor, igual ou pior que você em duas destas: Força, Destreza, Constituição, CA, PV atuais, nível total ou níveis de guerreiro."),
  h("implacavel", "Implacável", "passiva", "Se rolar iniciativa sem nenhum dado de superioridade, recupere um."),
  manobra("aparar", "Aparar", "reacao", "Ao sofrer dano corpo a corpo, reduza-o pelo dado mais a sua Destreza."),
  manobra("ataque-ameacador", "Ataque ameaçador", "especial", "Ao acertar com arma, some o dado no dano. O alvo resiste com Sabedoria ou fica com medo de você até o fim do seu próximo turno."),
  manobra("ataque-de-encontrao", "Ataque de encontrão", "especial", "Ao acertar com arma, some o dado no dano. Se for Grande ou menor, o alvo resiste com Força ou é empurrado até 4,5 m."),
  manobra("ataque-de-finta", "Ataque de finta", "bonus", "Com a ação bônus, finja contra alguém a até 1,5 m: seu próximo ataque nele neste turno tem vantagem e, se acertar, soma o dado no dano."),
  manobra("ataque-de-manobra", "Ataque de manobra", "especial", "Ao acertar com arma, some o dado no dano. Um aliado que veja ou ouça você usa a reação para andar metade do deslocamento, sem ataque de oportunidade desse alvo."),
  manobra("ataque-de-precisao", "Ataque de precisão", "especial", "Some o dado ao acerto de um ataque com arma, antes ou depois de rolar, mas antes do efeito."),
  manobra("ataque-desarmante", "Ataque desarmante", "especial", "Ao acertar com arma, some o dado no dano. O alvo resiste com Força ou larga um objeto que você escolher."),
  manobra("ataque-estendido", "Ataque estendido", "especial", "Seu ataque corpo a corpo alcança mais 1,5 m e, se acertar, soma o dado no dano."),
  manobra("ataque-provocante", "Ataque provocante", "especial", "Ao acertar com arma, some o dado no dano. O alvo resiste com Sabedoria ou tem desvantagem para atacar outros até o fim do seu próximo turno."),
  manobra("ataque-trespassante", "Ataque trespassante", "especial", "Ao acertar corpo a corpo, outra criatura a até 1,5 m do alvo e no seu alcance sofre o valor do dado, se o mesmo ataque também a acertaria."),
  manobra("contra-atacar", "Contra-atacar", "reacao", "Quando alguém errar você corpo a corpo, ataque-o com uma arma corpo a corpo e some o dado no dano."),
  manobra("derrubar", "Derrubar", "especial", "Ao acertar com arma, some o dado no dano. Se for Grande ou menor, o alvo resiste com Força ou cai."),
  manobra("golpe-distrativo", "Golpe distrativo", "especial", "Ao acertar com arma, some o dado no dano. O próximo ataque de outra pessoa contra o alvo tem vantagem, até o começo do seu próximo turno."),
  manobra("golpe-do-comandante", "Golpe do comandante", "bonus", "Troque um dos seus ataques e a ação bônus pelo ataque de um aliado que veja ou ouça você: ele usa a reação e soma o dado no dano."),
  manobra("inspirar", "Inspirar", "bonus", "Um aliado que veja ou ouça você ganha PV temporários iguais ao dado mais o seu Carisma."),
  manobra("passo-evasivo", "Passo evasivo", "especial", "Ao se mover, some o dado à sua CA até parar."),

  // Ladino: Assassino
  h("assassinar", "Assassinar", "passiva", "Você tem vantagem contra quem ainda não agiu no combate, e todo acerto em quem está surpreso é crítico."),
  h("especializacao-em-infiltracao", "Especialização em infiltração", "especial", "Com 7 dias e 25 PO, crie uma identidade falsa, com história e documentos. As pessoas acreditam nela até terem um bom motivo para duvidar."),
  h("impostor", "Impostor", "especial", "Depois de 3 horas estudando alguém, imite a fala, a escrita e o jeito dele. Se desconfiarem, você tem vantagem em Enganação."),
  h("golpe-letal", "Golpe letal", "passiva", "Quem você acerta estando surpreso resiste com Constituição ou sofre o dobro do dano do ataque.", { cd: "destreza" }),
  // Ladino: Trapaceiro Arcano
  h("maos-magicas-malabaristas", "Mãos mágicas malabaristas", "bonus", "Sua Mão mágica pode ser invisível, pôr ou tirar objetos de quem os carrega e usar ferramentas de ladrão à distância. Para ninguém notar, teste Prestidigitação contra a Percepção. Você a controla com a ação bônus da Ação ardilosa."),
  h("emboscada-magica", "Emboscada mágica", "passiva", "Quem não vê você, porque está escondido, tem desvantagem para resistir à sua magia naquele turno."),
  h("trapaceiro-versatil", "Trapaceiro versátil", "bonus", "Use a Mão mágica para distrair alguém a até 1,5 m dela: você ataca essa criatura com vantagem até o fim do turno."),
  h("ladrao-de-magia", "Ladrão de magia", "reacao", "Quando uma magia afetar você, o conjurador resiste com o atributo de conjuração dele. Falhando, ela não afeta você, e você a aprende por 8 horas, se for de um círculo que conjura. Ele fica sem ela nesse tempo.", { ...umaVez(17, "longo"), cd: "inteligencia" }),

  // Mago
  instruido("abjuracao", "Abjuração"),
  h("protecao-arcana", "Proteção arcana", "especial", "Ao conjurar abjuração do 1º círculo em diante, crie uma barreira que sofre o dano no seu lugar. O contador são os PV dela. Cada nova abjuração devolve o dobro do círculo em PV. Só dá para criá-la uma vez por descanso longo.", {
    usos: Array.from({ length: 19 }, (_, i) => ({ nivel: i + 2, quantos: 2 * (i + 2) })), usosSomam: "inteligencia", voltaNo: "longo",
  }),
  h("protecao-projetada", "Proteção projetada", "reacao", "Sua Proteção arcana absorve o dano de alguém que você veja a até 9 m."),
  h("abjuracao-aprimorada", "Abjuração aprimorada", "passiva", "Nos testes que fazem parte de uma abjuração, como Contramágica e Dissipar magia, some a proficiência."),
  h("resistencia-a-magia", "Resistência à magia", "passiva", "Você tem vantagem para resistir a magias e sofre metade do dano delas."),
  instruido("adivinhacao", "Adivinhação"),
  h("prodigio", "Prodígio", "especial", "Depois de um descanso longo, role os d20 e anote. Troque o dado de um ataque, teste ou resistência, seu ou de quem você vê, por um deles, antes da rolagem. Um por turno, e cada um só uma vez.", {
    usos: [{ nivel: 2, quantos: 2 }, { nivel: 14, quantos: 3 }], voltaNo: "longo",
  }),
  h("especialista-em-adivinhacao", "Especialista em adivinhação", "passiva", "Ao gastar um espaço do 2º círculo em diante com adivinhação, recupere um espaço gasto de círculo menor que o dela, até o 5º."),
  h("o-terceiro-olho", "O terceiro olho", "acao", "Até o próximo descanso, escolha um: visão no escuro de 18 m, ver o Plano Etéreo a 18 m, ler qualquer idioma ou ver o invisível a 3 m.", umaVez(10, "curto")),
  h("prodigio-maior", "Prodígio maior", "passiva", "Prodígio passa a ter três dados."),
  instruido("conjuracao", "Conjuração"),
  h("conjuracao-menor", "Conjuração menor", "acao", "Crie um objeto comum que já viu, a até 3 m, com até 90 cm e 5 kg. Ele brilha de leve e some em 1 hora, ao sofrer dano ou se você usar de novo."),
  h("transposicao-benigna", "Transposição benigna", "acao", "Vá para um lugar que você veja a até 9 m, ou troque de lugar com uma criatura Pequena ou Média que aceite. O uso também volta ao conjurar uma conjuração do 1º círculo em diante.", umaVez(6, "longo")),
  h("conjuracao-focada", "Conjuração focada", "passiva", "Sofrer dano não quebra a sua concentração em magias de conjuração."),
  h("invocacoes-resistentes", "Invocações resistentes", "passiva", "Toda criatura que você invoca ou cria com conjuração começa com 30 PV temporários."),
  instruido("encantamento", "Encantamento"),
  h("olhar-hipnotizante", "Olhar hipnotizante", "acao", "Uma criatura a até 1,5 m resiste com Sabedoria ou fica enfeitiçada, incapacitada e sem deslocamento até o fim do seu próximo turno. Gaste a ação para manter. Acaba se ela sofrer dano ou se vocês se afastarem. Na mesma criatura, só depois de um descanso longo.", { cd: "inteligencia" }),
  h("encanto-instintivo", "Encanto instintivo", "reacao", "Quem ataca você a até 9 m resiste com Sabedoria ou ataca a criatura mais próxima dele. Decida antes de saber se acertou. Se ele resistir, só depois de um descanso longo.", { cd: "inteligencia" }),
  h("dividir-encantamento", "Dividir encantamento", "passiva", "Um encantamento do 1º círculo em diante com um alvo só pode afetar mais um."),
  h("alterar-memorias", "Alterar memórias", "especial", "Uma das criaturas que você enfeitiça com magia não percebe. Antes de acabar, gaste a ação: ela resiste com Inteligência ou esquece até 1 hora mais o seu Carisma do tempo enfeitiçada.", { cd: "inteligencia" }),
  instruido("ilusao", "Ilusão"),
  h("ilusao-menor-aprimorada", "Ilusão menor aprimorada", "passiva", "Você ganha o truque Ilusão menor, fora da conta, e ele cria som e imagem ao mesmo tempo."),
  h("ilusoes-moldaveis", "Ilusões moldáveis", "acao", "Mude uma ilusão sua que dure 1 minuto ou mais, dentro do que a magia permite, enquanto puder vê-la."),
  h("eu-ilusorio", "Eu ilusório", "reacao", "Quando atacarem você, uma cópia sua entra na frente, e o ataque erra.", umaVez(10, "curto")),
  h("realidade-ilusoria", "Realidade ilusória", "bonus", "Torne real por 1 minuto um objeto comum de uma ilusão sua do 1º círculo em diante. Ele não pode causar dano."),
  instruido("necromancia", "Necromancia"),
  h("colheita-sinistra", "Colheita sinistra", "passiva", "Uma vez por turno, ao matar com uma magia do 1º círculo em diante, recupere o dobro do círculo em PV, ou o triplo se for necromancia. Mortos-vivos e constructos não contam."),
  h("escravos-mortos-vivos", "Escravos mortos-vivos", "passiva", "Animar mortos entra no seu grimório e afeta mais um corpo. Os mortos-vivos que você cria têm mais PV, iguais ao seu nível, e somam a sua proficiência no dano."),
  h("acostumado-a-morte", "Acostumado à morte", "passiva", "Você sofre metade do dano necrótico, e nada reduz o seu máximo de PV."),
  h("comandar-mortos-vivos", "Comandar mortos-vivos", "acao", "Um morto-vivo a até 18 m resiste com Carisma ou obedece a você até usar de novo. Com Inteligência 8 ou mais, ele tem vantagem; com 12 ou mais, tenta de novo a cada hora. Se resistir, nunca mais funciona nele.", { cd: "inteligencia" }),
  instruido("transmutacao", "Transmutação"),
  h("alquimia-menor", "Alquimia menor", "especial", "Transforme um objeto todo de madeira, pedra, ferro, cobre ou prata em outro desses materiais: um cubo de 30 cm a cada 10 minutos. Dura 1 hora, com concentração."),
  h("pedra-do-transmutador", "Pedra do transmutador", "especial", "Em 8 horas, crie uma pedra que dá a quem a carrega um destes: visão no escuro de 18 m, mais 3 m de deslocamento, proficiência em resistências de Constituição, ou metade do dano ácido, de frio, de fogo, elétrico ou de trovão. Troque o efeito ao conjurar uma transmutação."),
  h("metamorfo", "Metamorfo", "acao", "Metamorfose entra no seu grimório. Uma vez por descanso, conjure-a sem gastar espaço, só em você, para virar um animal de desafio até 1.", umaVez(10, "curto")),
  h("mestre-transmutador", "Mestre transmutador", "acao", "Destrua a sua pedra para um destes: transformar um objeto de até 1,5 m; curar todos os PV, maldições, doenças e venenos de alguém; conjurar Reviver os mortos sem espaço nem material; ou rejuvenescer alguém em 3d10 anos. A nova pedra, só depois de um descanso longo."),

  // Monge: Sombra
  h("artes-sombrias", "Artes sombrias", "acao", "Gaste 2 de chi para conjurar Escuridão, Visão no escuro, Passos sem pegadas ou Silêncio, sem materiais. Você também ganha o truque Ilusão menor."),
  h("passo-das-sombras", "Passo das sombras", "bonus", "Na penumbra ou no escuro, apareça em outro ponto assim a até 18 m. Seu primeiro ataque corpo a corpo no turno tem vantagem."),
  h("manto-de-sombras", "Manto de sombras", "acao", "Na penumbra ou no escuro, fique invisível até atacar, conjurar ou ir para a luz plena."),
  h("oportunista", "Oportunista", "reacao", "Quando outra pessoa acertar alguém a até 1,5 m de você, ataque-o corpo a corpo."),
  // Monge: Quatro Elementos
  h("sintonia-elemental", "Sintonia elemental", "acao", "Um efeito pequeno a até 9 m: faíscas, vento ou névoa; acender ou apagar uma vela ou fogueira; esfriar ou aquecer até 0,5 kg por 1 hora; ou moldar um punhado de terra, fogo, água ou névoa por 1 minuto."),
  h("disciplina-cavalgar-o-vento", "Cavalgar o vento", "acao", "Gaste 4 de chi para conjurar Voo em você."),
  h("disciplina-chamas-da-fenix", "Chamas da fênix", "acao", "Gaste 4 de chi para conjurar Bola de fogo."),
  h("disciplina-chicote-de-agua", "Chicote de água", "acao", "Gaste 2 de chi: uma criatura a até 9 m resiste com Destreza ou sofre 3d10 de concussão e você a derruba ou a puxa até 7,5 m. Passando, só metade do dano. Cada chi a mais soma 1d10.", { cd: "sabedoria" }),
  h("disciplina-defesa-da-montanha", "Defesa eterna da montanha", "acao", "Gaste 5 de chi para conjurar Pele de pedra em você."),
  h("disciplina-varredura-cauterizante", "Golpe de varredura cauterizante", "acao", "Gaste 2 de chi para conjurar Mãos flamejantes."),
  h("disciplina-gongo-do-pico", "Gongo do pico", "acao", "Gaste 3 de chi para conjurar Despedaçar."),
  h("disciplina-investida-da-ventania", "Investida dos espíritos da ventania", "acao", "Gaste 2 de chi para conjurar Lufada de vento."),
  h("disciplina-moldar-o-rio", "Moldar o rio corrente", "acao", "Gaste 1 de chi para mudar uma área de até 9 m de gelo ou água, a até 36 m: congele, derreta e dê forma ao gelo, até metade do tamanho da área. Não dá para prender nem ferir ninguém."),
  h("disciplina-pedras-rolantes", "Onda de pedras rolantes", "acao", "Gaste 6 de chi para conjurar Muralha de pedra."),
  h("disciplina-postura-da-neblina", "Postura da neblina", "acao", "Gaste 4 de chi para conjurar Forma gasosa em você."),
  h("disciplina-presas-de-fogo", "Presas da serpente de fogo", "especial", "Ao atacar, gaste 1 de chi: seus golpes desarmados alcançam mais 3 m neste turno e causam dano de fogo. Em cada acerto, mais 1 de chi soma 1d10 de fogo."),
  h("disciplina-punho-do-ar", "Punho do ar contínuo", "acao", "Gaste 2 de chi: uma criatura a até 9 m resiste com Força ou sofre 3d10 de concussão, é empurrada até 6 m e cai. Passando, só metade do dano. Cada chi a mais soma 1d10.", { cd: "sabedoria" }),
  h("disciplina-quatro-trovoes", "Punho dos quatro trovões", "acao", "Gaste 2 de chi para conjurar Onda trovejante."),
  h("disciplina-chamas-famintas", "Rio de chamas famintas", "acao", "Gaste 5 de chi para conjurar Muralha de fogo."),
  h("disciplina-vento-do-norte", "Aperto do vento do norte", "acao", "Gaste 3 de chi para conjurar Imobilizar pessoa."),
  h("disciplina-sopro-do-inverno", "Sopro do inverno", "acao", "Gaste 6 de chi para conjurar Cone de frio."),

  // Paladino: Anciões
  h("furia-da-natureza", "Canalizar: fúria da natureza", "acao", "Vinhas prendem uma criatura a até 3 m: ela resiste com Força ou Destreza ou fica impedida, tentando de novo no fim de cada turno dela.", { cd: "carisma" }),
  h("expulsar-os-infieis", "Canalizar: expulsar os infiéis", "acao", "Fadas e corruptores a até 9 m que ouçam você resistem com Sabedoria ou fogem por 1 minuto, ou até sofrer dano. Quem foge mostra a forma verdadeira.", { cd: "carisma" }),
  h("aura-de-vigilancia", "Aura de vigilância", "passiva", "Você e os aliados por perto sofrem metade do dano de magias.", { porNivel: [{ nivel: 7, valor: "a até 3 m" }, { nivel: 18, valor: "a até 9 m" }] }),
  h("sentinela-imortal", "Sentinela imortal", "especial", "Ao cair a 0 PV sem morrer na hora, fique com 1. Você também não sofre com a velhice nem envelhece por magia.", umaVez(15, "longo")),
  h("campeao-dos-ancioes", "Campeão dos anciões", "acao", "Por 1 minuto, recupere 10 PV no começo de cada turno, conjure com a ação bônus as magias de paladino de 1 ação, e inimigos a até 3 m têm desvantagem contra suas magias e Canalizar divindade.", umaVez(20, "longo")),
  // Paladino: Vingança
  h("abjurar-inimigo", "Canalizar: abjurar inimigo", "acao", "Uma criatura a até 18 m resiste com Sabedoria ou fica amedrontada e sem deslocamento por 1 minuto, ou até sofrer dano. Passando, o deslocamento cai à metade. Corruptores e mortos-vivos têm desvantagem.", { cd: "carisma" }),
  h("voto-de-inimizade", "Canalizar: voto de inimizade", "bonus", "Por 1 minuto, você tem vantagem para atacar uma criatura a até 3 m."),
  h("vingador-implacavel", "Vingador implacável", "passiva", "Ao acertar um ataque de oportunidade, ande até metade do deslocamento na mesma reação, sem provocar outros."),
  h("alma-de-vinganca", "Alma de vingança", "reacao", "Quando o alvo do seu Voto de inimizade atacar, ataque-o corpo a corpo se estiver ao alcance."),
  h("anjo-vingador", "Anjo vingador", "acao", "Por 1 hora, você tem asas com voo de 18 m e uma aura de 9 m: na primeira vez que um inimigo entra ou começa o turno nela, resiste com Sabedoria ou fica amedrontado por 1 minuto, ou até sofrer dano. Ataques contra ele têm vantagem.", { ...umaVez(20, "longo"), cd: "carisma" }),

  // Patrulheiro: Mestre das Bestas
  h("companheiro-de-patrulha", "Companheiro de patrulha", "especial", "Um animal até Médio, de desafio até 1/4, luta com você. Some a sua proficiência na CA, no acerto, no dano e nos testes em que ele é treinado. O máximo de PV é o normal dele ou quatro vezes o seu nível, o que for maior. Ele age na sua iniciativa: mover é livre, e as ações gastam a sua. Se morrer, 8 horas unem você a outro."),
  h("treinamento-excepcional", "Treinamento excepcional", "bonus", "Se o companheiro não atacar no turno, mande-o usar Disparada, Desengajar, Esquivar ou Ajudar com a ação bônus."),
  h("furia-bestial", "Fúria bestial", "passiva", "Quando você manda o companheiro atacar, ele ataca duas vezes, ou usa o ataque múltiplo se tiver."),
  h("compartilhar-magias", "Compartilhar magias", "passiva", "Uma magia que você conjura em si também afeta o companheiro, se ele estiver a até 9 m."),

  // Elfo negro
  h("magia-drow-fogo-das-fadas", "Magia drow: Fogo das fadas", "acao", "Conjura Fogo das fadas sem gastar espaço, com Carisma.", umaVez(3, "longo")),
  h("magia-drow-escuridao", "Magia drow: Escuridão", "acao", "Conjura Escuridão sem gastar espaço, com Carisma.", umaVez(5, "longo")),

  // Talentos
  h("talento-adepto-elemental", "Adepto elemental", "passiva", "Suas magias ignoram a resistência ao tipo de dano escolhido, e todo 1 nos dados desse dano conta como 2."),
  h("talento-adepto-marcial", "Adepto marcial", "passiva", "Você conhece duas manobras e tem um dado de superioridade para elas. Se não for Mestre de Batalha, o dado é um d6."),
  h("talento-alerta", "Alerta", "passiva", "Mais 5 na iniciativa, já somados. Você não é surpreendido enquanto estiver consciente, e quem está escondido não tem vantagem contra você."),
  h("talento-ambidestro", "Ambidestro", "passiva", "Mais 1 na CA com uma arma corpo a corpo em cada mão, e elas não precisam ser leves para o ataque extra. Você saca ou guarda duas de uma vez."),
  h("talento-atacante-bestial", "Atacante bestial", "especial", "Uma vez por turno, role de novo o dano de uma arma corpo a corpo e fique com o resultado que quiser."),
  h("talento-atirador-agucado", "Atirador aguçado", "especial", "Atirar de longe não dá desvantagem, e você ignora meia cobertura e três quartos. Antes de atacar à distância com arma que saiba usar, troque 5 no acerto por mais 10 no dano."),
  h("talento-atirador-de-magia", "Atirador de magia", "passiva", "As magias com jogada de ataque têm o dobro do alcance e ignoram meia cobertura e três quartos."),
  h("talento-atleta", "Atleta", "passiva", "Levantar-se custa só 1,5 m, escalar não custa a mais, e saltos com corrida pedem só 1,5 m de corrida."),
  h("talento-ator", "Ator", "passiva", "Vantagem em Atuação e Enganação para se passar por outra pessoa. Depois de ouvir por 1 minuto, imite uma voz ou som: só a Intuição contra a sua Enganação descobre."),
  h("talento-combatente-montado", "Combatente montado", "passiva", "Montado, você tem vantagem corpo a corpo contra quem está a pé e é menor que a montaria, pode atrair para si os ataques contra ela, e ela não sofre dano quando passa em Destreza por metade, só metade quando falha."),
  h("talento-conjurador-de-guerra", "Conjurador de guerra", "passiva", "Vantagem para manter a concentração ao sofrer dano, gestos mesmo com as mãos ocupadas por arma ou escudo, e uma magia de 1 ação e um só alvo no lugar do ataque de oportunidade."),
  h("talento-conjurador-de-ritual", "Conjurador de ritual", "passiva", "Você tem um livro de rituais. Pode copiar outros da mesma lista, de círculo até metade do seu nível, com 2 horas e 50 PO por círculo: use Adicionar magia."),
  h("talento-curandeiro", "Curandeiro", "acao", "Com um kit de primeiros socorros, estabilizar também cura 1 PV. Com a ação, gaste um uso do kit para curar 1d6 + 4, mais o número de dados de vida da criatura, uma vez por descanso de cada uma."),
  h("talento-duelista-defensivo", "Duelista defensivo", "reacao", "Com uma arma de acuidade que saiba usar, some a proficiência à CA contra um ataque corpo a corpo que acertaria."),
  h("talento-especialista-em-besta", "Especialista em besta", "bonus", "Você ignora a recarga das bestas que sabe usar, atira sem desvantagem com inimigos colados e, depois de atacar com uma arma de uma mão, dispara a besta de mão com a ação bônus."),
  h("talento-especialista-em-briga", "Especialista em briga", "bonus", "Você sabe usar armas improvisadas, seu soco causa 1d4 e, ao acertar com um deles, tente agarrar o alvo com a ação bônus."),
  h("talento-explorador-de-cavernas", "Explorador de cavernas", "passiva", "Vantagem para achar portas secretas e resistir a armadilhas, metade do dano delas, e procura por elas em passo normal."),
  h("talento-iniciado-em-magia", "Iniciado em magia", "especial", "O uso é da magia do 1º círculo que você escolheu, conjurada no menor círculo.", umaVez(1, "longo")),
  h("talento-investida-poderosa", "Investida poderosa", "bonus", "Depois de usar Disparada, ataque corpo a corpo ou empurre com a ação bônus. Se andou 3 m em linha reta, some 5 ao dano ou empurre até 3 m."),
  h("talento-lider-inspirador", "Líder inspirador", "especial", "Com 10 minutos de discurso, até seis aliados a até 9 m ganham PV temporários iguais ao seu nível mais o Carisma. Cada um só de novo depois de um descanso."),
  h("talento-maestria-em-arma-de-haste", "Maestria em arma de haste", "bonus", "Ao atacar com glaive, alabarda ou bordão, bata com a outra ponta usando a ação bônus: 1d4 de concussão, com o mesmo atributo. Com elas ou com um pique, quem entra no seu alcance provoca ataque de oportunidade."),
  h("talento-maestria-em-armadura-media", "Maestria em armadura média", "passiva", "Armaduras médias não atrapalham a sua furtividade e somam até 3 de Destreza. Já está na CA."),
  h("talento-maestria-em-armadura-pesada", "Maestria em armadura pesada", "passiva", "De armadura pesada, você sofre 3 a menos de cada dano de concussão, corte e perfuração de armas que não sejam mágicas."),
  h("talento-matador-de-conjuradores", "Matador de conjuradores", "reacao", "Ataque corpo a corpo quem conjurar a até 1,5 m. Quem você fere tem desvantagem para manter a concentração, e você tem vantagem contra magias de quem está a até 1,5 m."),
  h("talento-mente-afiada", "Mente afiada", "passiva", "Você sempre sabe onde fica o norte e quantas horas faltam para o sol nascer ou se pôr, e lembra tudo o que viu ou ouviu no último mês."),
  h("talento-mestre-de-armas", "Mestre de armas", "passiva", "Você sabe usar as quatro armas escolhidas."),
  h("talento-mestre-de-armas-grandes", "Mestre de armas grandes", "especial", "Ao fazer um crítico ou derrubar alguém a 0 PV corpo a corpo, ataque de novo com a ação bônus. Antes de atacar com arma pesada que saiba usar, troque 5 no acerto por mais 10 no dano."),
  h("talento-mestre-de-escudo", "Mestre de escudo", "bonus", "Com escudo: depois de atacar, empurre alguém a até 1,5 m com a ação bônus; some a CA do escudo em resistências de Destreza contra o que mira só em você; e, passando em uma por metade do dano, use a reação para não sofrer nada."),
  h("talento-mobilidade", "Mobilidade", "passiva", "Mais 3 m de deslocamento, já somados. Em Disparada, terreno difícil não atrapalha. Quem você ataca corpo a corpo não faz ataque de oportunidade em você naquele turno."),
  h("talento-observador", "Observador", "passiva", "Mais 5 na Percepção e na Investigação passivas. A Percepção já está somada. Você lê lábios de quem fala um idioma que conhece."),
  h("talento-perito", "Perito", "passiva", "Você tem proficiência nas três perícias ou ferramentas escolhidas."),
  h("talento-poliglota", "Poliglota", "passiva", "Você sabe três idiomas a mais e escreve em código. Só decifra quem você ensinar, quem usar magia ou quem passar em Inteligência contra o seu valor de Inteligência mais a proficiência."),
  h("talento-protecao-leve", "Proteção leve", "passiva", "Você sabe usar armaduras leves."),
  h("talento-protecao-moderada", "Proteção moderada", "passiva", "Você sabe usar armaduras médias e escudos."),
  h("talento-protecao-pesada", "Proteção pesada", "passiva", "Você sabe usar armaduras pesadas."),
  h("talento-resiliente", "Resiliente", "passiva", "Você tem proficiência nas resistências do atributo escolhido."),
  h("talento-resistente", "Resistente", "passiva", "Cada dado de vida que você gasta recupera pelo menos o dobro da sua Constituição, no mínimo 2. Ajuste na soma, se sair menos."),
  h("talento-robusto", "Robusto", "passiva", "Mais 2 PV no máximo por nível, já somados."),
  h("talento-sentinela", "Sentinela", "reacao", "Quem você acerta com ataque de oportunidade para de se mover, e Desengajar não evita o seu. Se alguém a até 1,5 m atacar outra pessoa, ataque-o com a reação."),
  h("talento-sorrateiro", "Sorrateiro", "passiva", "Você pode se esconder na penumbra, errar à distância não revela onde está, e a penumbra não atrapalha a sua Percepção."),
  h("talento-sortudo", "Sortudo", "especial", "Gaste um ponto para rolar mais um d20 em um ataque, teste ou resistência seu e escolher qual vale, antes do resultado. Também dá para fazer isso contra um ataque em você.", { usos: [{ nivel: 1, quantos: 3 }], voltaNo: "longo" }),
];
