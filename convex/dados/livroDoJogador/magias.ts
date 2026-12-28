/** As magias do Livro do Jogador que não estão nas regras gratuitas. */
import type { magias } from "../magias";

type Magia = (typeof magias)[number];

const V = { verbal: true };
const VS = { verbal: true, somatico: true };
const com = (material: string, resto = {}) => ({ ...VS, material, ...resto });
const MINUTO = "Até 1 minuto";
/** As destruições do paladino: uma ação bônus agora, e o efeito no próximo acerto. */
const DESTRUICAO = { tempo: "1 ação bônus", alcance: "Você", duracao: MINUTO, concentracao: true, componentes: V, classes: ["paladino"] };

export const magiasDoLivro: Magia[] = [
  // Truques
  { chave: "amigos", nome: "Amizade", circulo: 0, escola: "encantamento", tempo: "1 ação", alcance: "Você", duracao: MINUTO, concentracao: true, componentes: { somatico: true, material: "um pouco de maquiagem" }, classes: ["bardo", "bruxo", "feiticeiro", "mago"],
    resumo: "Dá vantagem nos testes de Carisma com uma criatura que não seja hostil. Quando acaba, ela percebe a magia e fica hostil a você." },
  { chave: "chicote-de-espinhos", nome: "Chicote de espinhos", circulo: 0, escola: "transmutacao", tempo: "1 ação", alcance: "9 m", duracao: "Instantânea", componentes: com("uma muda de planta espinhosa"), classes: ["druida"],
    ataque: { corpo: true, dano: [{ nivel: 1, dados: "1d6" }, { nivel: 5, dados: "2d6" }, { nivel: 11, dados: "3d6" }, { nivel: 17, dados: "4d6" }], tipo: "perfuracao" },
    resumo: "Ataque corpo a corpo com magia: 1d6 de dano perfurante. Se o alvo for Grande ou menor, você o puxa até 3 m.",
    emNivelMaior: "O dano vai a 2d6 no nível 5, 3d6 no 11 e 4d6 no 17." },
  { chave: "protecao-contra-laminas", nome: "Proteção contra lâminas", circulo: 0, escola: "abjuracao", tempo: "1 ação", alcance: "Você", duracao: "1 rodada", componentes: VS, classes: ["bardo", "bruxo", "feiticeiro", "mago"],
    resumo: "Até o fim do seu próximo turno, você sofre metade do dano de concussão, corte e perfuração dos ataques com armas." },

  // 1º círculo
  { chave: "armadura-de-agathys", nome: "Armadura de Agathys", circulo: 1, escola: "abjuracao", tempo: "1 ação", alcance: "Você", duracao: "1 hora", componentes: com("um copo de água"), classes: ["bruxo"],
    resumo: "Você ganha 5 PV temporários. Enquanto eles durarem, quem acertar você corpo a corpo sofre 5 de dano de frio.",
    emNivelMaior: "Mais 5 PV temporários e mais 5 de dano por círculo acima do 1º." },
  { chave: "bracos-de-hadar", nome: "Braços de Hadar", circulo: 1, escola: "conjuracao", tempo: "1 ação", alcance: "Você (raio de 3 m)", duracao: "Instantânea", componentes: VS, classes: ["bruxo"],
    resumo: "Tentáculos atingem todos a até 3 m. Cada um resiste com Força: falhando, sofre 2d6 de dano necrótico e não usa reações até o próximo turno dele; passando, só metade do dano.",
    emNivelMaior: "Mais 1d6 por círculo acima do 1º." },
  { chave: "bruxaria", nome: "Bruxaria", circulo: 1, escola: "encantamento", tempo: "1 ação bônus", alcance: "18 m", duracao: "Até 1 hora", concentracao: true, componentes: com("o olho petrificado de um tritão"), classes: ["bruxo"],
    resumo: "Amaldiçoa uma criatura: cada ataque seu que a acertar causa mais 1d6 de dano necrótico, e ela tem desvantagem nos testes de um atributo que você escolher. Se ela cair a 0 PV, use uma ação bônus em outro turno para passar a maldição a outra.",
    emNivelMaior: "No 3º ou 4º círculo, dura até 8 horas. Do 5º em diante, até 24 horas." },
  { chave: "destruicao-colerica", nome: "Destruição colérica", circulo: 1, escola: "evocacao", ...DESTRUICAO,
    resumo: "O próximo acerto corpo a corpo com arma causa mais 1d6 de dano psíquico. O alvo resiste com Sabedoria ou fica amedrontado até a magia acabar. Ele pode gastar a ação para tentar de novo." },
  { chave: "destruicao-lancinante", nome: "Destruição lancinante", circulo: 1, escola: "evocacao", ...DESTRUICAO,
    resumo: "O próximo acerto corpo a corpo com arma causa mais 1d6 de dano de fogo e põe o alvo em chamas. No começo de cada turno, ele resiste com Constituição: falhando, sofre 1d6 de fogo; passando, a magia acaba. Apagar as chamas gasta uma ação.",
    emNivelMaior: "O dano do acerto aumenta 1d6 por círculo acima do 1º." },
  { chave: "destruicao-trovejante", nome: "Destruição trovejante", circulo: 1, escola: "evocacao", ...DESTRUICAO,
    resumo: "O próximo acerto corpo a corpo com arma causa mais 2d6 de dano de trovão, ouvido a 90 m. O alvo resiste com Força ou é empurrado 3 m e cai." },
  { chave: "duelo-compelido", nome: "Duelo compelido", circulo: 1, escola: "encantamento", tempo: "1 ação bônus", alcance: "9 m", duracao: MINUTO, concentracao: true, componentes: V, classes: ["paladino"],
    resumo: "O alvo resiste com Sabedoria ou é atraído para o duelo: tem desvantagem ao atacar outros e precisa resistir de novo para se afastar mais de 9 m. Acaba se você atacar outro, se um aliado seu ferir o alvo ou se você terminar o turno a mais de 9 m." },
  { chave: "golpe-constritor", nome: "Golpe constritor", circulo: 1, escola: "conjuracao", tempo: "1 ação bônus", alcance: "Você", duracao: MINUTO, concentracao: true, componentes: V, classes: ["patrulheiro"],
    resumo: "No próximo acerto com arma, vinhas com espinhos prendem o alvo, que resiste com Força. Grandes ou maiores têm vantagem. Preso, ele fica impedido e sofre 1d6 de dano perfurante no começo de cada turno. Alguém pode gastar a ação em um teste de Força para soltá-lo.",
    emNivelMaior: "Mais 1d6 por círculo acima do 1º." },
  { chave: "orbe-cromatica", nome: "Orbe cromática", circulo: 1, escola: "evocacao", tempo: "1 ação", alcance: "27 m", duracao: "Instantânea", componentes: com("um diamante", { precoDoMaterial: 5000 }), classes: ["feiticeiro", "mago"],
    resumo: "Ataque à distância com magia: 3d8 de dano. Você escolhe entre ácido, frio, fogo, elétrico, veneno e trovão.",
    emNivelMaior: "Mais 1d8 por círculo acima do 1º." },
  { chave: "raio-adoecente", nome: "Raio adoecente", circulo: 1, escola: "necromancia", tempo: "1 ação", alcance: "18 m", duracao: "Instantânea", componentes: VS, classes: ["feiticeiro", "mago"],
    resumo: "Ataque à distância com magia: 2d8 de dano de veneno. O alvo ainda resiste com Constituição ou fica envenenado até o fim do seu próximo turno.",
    emNivelMaior: "Mais 1d8 por círculo acima do 1º." },
  { chave: "raio-de-bruxa", nome: "Raio de bruxa", circulo: 1, escola: "evocacao", tempo: "1 ação", alcance: "9 m", duracao: MINUTO, concentracao: true, componentes: com("um galho de árvore atingida por um raio"), classes: ["bruxo", "feiticeiro", "mago"],
    resumo: "Ataque à distância com magia: 1d12 de dano elétrico. Nos turnos seguintes, gaste a ação para causar 1d12 sem rolar o ataque. Acaba se você usar a ação para outra coisa, ou se o alvo sair do alcance ou ficar com cobertura total.",
    emNivelMaior: "O dano do primeiro acerto aumenta 1d12 por círculo acima do 1º." },
  { chave: "saraivada-de-espinhos", nome: "Saraivada de espinhos", circulo: 1, escola: "conjuracao", tempo: "1 ação bônus", alcance: "Você", duracao: MINUTO, concentracao: true, componentes: V, classes: ["patrulheiro"],
    resumo: "No próximo acerto com arma à distância, espinhos se espalham: o alvo e quem estiver a até 1,5 m dele resistem com Destreza, sofrendo 1d10 de dano perfurante ou metade.",
    emNivelMaior: "Mais 1d10 por círculo acima do 1º, até 6d10." },
  { chave: "sussurros-dissonantes", nome: "Sussurros dissonantes", circulo: 1, escola: "encantamento", tempo: "1 ação", alcance: "18 m", duracao: "Instantânea", componentes: V, classes: ["bardo"],
    resumo: "O alvo resiste com Sabedoria. Falhando, sofre 3d6 de dano psíquico e usa a reação para fugir de você o mais longe que puder; passando, só metade do dano. Não funciona em quem é surdo.",
    emNivelMaior: "Mais 1d6 por círculo acima do 1º." },

  // 2º círculo
  { chave: "cordao-de-flechas", nome: "Cordão de flechas", circulo: 2, escola: "transmutacao", tempo: "1 ação", alcance: "1,5 m", duracao: "8 horas", componentes: com("quatro ou mais flechas ou virotes"), classes: ["patrulheiro"],
    resumo: "Quatro munições fincadas no chão vigiam 9 m em volta. Cada uma voa em quem se aproximar ou terminar o turno ali: 1d6 de dano perfurante, ou nada se resistir com Destreza. Você escolhe quem ela ignora.",
    emNivelMaior: "Mais duas munições por círculo acima do 2º." },
  { chave: "coroa-da-loucura", nome: "Coroa da loucura", circulo: 2, escola: "encantamento", tempo: "1 ação", alcance: "36 m", duracao: MINUTO, concentracao: true, componentes: VS, classes: ["bardo", "bruxo", "feiticeiro", "mago"],
    resumo: "Um humanoide resiste com Sabedoria ou fica enfeitiçado. Antes de se mover, ele ataca corpo a corpo quem você escolher. Você gasta a ação a cada turno para manter, e ele tenta de novo no fim de cada turno dele." },
  { chave: "forca-fantasmagorica", nome: "Força fantasmagórica", circulo: 2, escola: "ilusao", tempo: "1 ação", alcance: "18 m", duracao: MINUTO, concentracao: true, componentes: com("um pouco de lã"), classes: ["bardo", "feiticeiro", "mago"],
    resumo: "O alvo resiste com Inteligência ou vê, só ele, uma ilusão de até 3 m que trata como real. Se ela for perigosa, causa 1d6 de dano psíquico por turno. Com a ação, ele pode examinar e descobrir. Não afeta mortos-vivos nem constructos." },
  { chave: "nuvem-de-adagas", nome: "Nuvem de adagas", circulo: 2, escola: "conjuracao", tempo: "1 ação", alcance: "18 m", duracao: MINUTO, concentracao: true, componentes: com("uma lasca de vidro"), classes: ["bardo", "bruxo", "feiticeiro", "mago"],
    resumo: "Adagas giram em um cubo de 1,5 m. Quem entra ali pela primeira vez no turno, ou começa o turno nele, sofre 4d4 de dano de corte.",
    emNivelMaior: "Mais 2d4 por círculo acima do 2º." },
  { chave: "sentido-bestial", nome: "Sentido bestial", circulo: 2, escola: "adivinhacao", tempo: "1 ação", alcance: "Toque", duracao: "Até 1 hora", concentracao: true, ritual: true, componentes: { somatico: true }, classes: ["druida", "patrulheiro"],
    resumo: "Toque um animal voluntário para ver e ouvir pelos sentidos dele, gastando a ação para entrar e para sair. Enquanto isso, você fica cego e surdo no próprio corpo." },

  // 3º círculo
  { chave: "arma-elemental", nome: "Arma elemental", circulo: 3, escola: "transmutacao", tempo: "1 ação", alcance: "Toque", duracao: "Até 1 hora", concentracao: true, componentes: VS, classes: ["paladino"],
    resumo: "Uma arma comum vira mágica, com +1 no acerto e mais 1d4 de dano ácido, de frio, de fogo, elétrico ou de trovão, à sua escolha.",
    emNivelMaior: "No 5º ou 6º círculo, +2 e 2d4. Do 7º em diante, +3 e 3d4." },
  { chave: "aura-de-vitalidade", nome: "Aura de vitalidade", circulo: 3, escola: "evocacao", tempo: "1 ação", alcance: "Você (raio de 9 m)", duracao: MINUTO, concentracao: true, componentes: V, classes: ["paladino"],
    resumo: "Com a ação bônus, cure 2d6 PV de uma criatura a até 9 m, você inclusive." },
  { chave: "conjurar-rajada", nome: "Conjurar rajada", circulo: 3, escola: "conjuracao", tempo: "1 ação", alcance: "Você (cone de 18 m)", duracao: "Instantânea", componentes: com("uma munição ou arma de arremesso"), classes: ["patrulheiro"],
    resumo: "Uma munição ou arma de arremesso se multiplica em um cone de 18 m. Cada criatura resiste com Destreza: 3d8 do tipo de dano da arma, ou metade." },
  { chave: "destruicao-cegante", nome: "Destruição cegante", circulo: 3, escola: "evocacao", ...DESTRUICAO,
    resumo: "O próximo acerto com arma causa mais 3d8 de dano radiante. O alvo resiste com Constituição ou fica cego, tentando de novo no fim de cada turno dele." },
  { chave: "flecha-relampejante", nome: "Flecha relampejante", circulo: 3, escola: "transmutacao", tempo: "1 ação bônus", alcance: "Você", duracao: MINUTO, concentracao: true, componentes: VS, classes: ["patrulheiro"],
    resumo: "O próximo ataque à distância com arma vira um relâmpago: 4d8 de dano elétrico no lugar do normal, ou metade se errar. Acertando ou não, quem está a até 3 m do alvo resiste com Destreza: 2d8, ou metade.",
    emNivelMaior: "Os dois danos aumentam 1d8 por círculo acima do 3º." },
  { chave: "fome-de-hadar", nome: "Fome de Hadar", circulo: 3, escola: "conjuracao", tempo: "1 ação", alcance: "45 m", duracao: MINUTO, concentracao: true, componentes: com("um tentáculo de polvo em conserva"), classes: ["bruxo"],
    resumo: "Uma esfera escura de 6 m de raio, sem luz possível, cega quem está dentro e é terreno difícil. Quem começa o turno ali sofre 2d6 de frio; quem termina resiste com Destreza ou sofre 2d6 de ácido." },
  { chave: "forjar-morte", nome: "Forjar morte", circulo: 3, escola: "necromancia", tempo: "1 ação", alcance: "Toque", duracao: "1 hora", ritual: true, componentes: com("um pouco de terra de cemitério"), classes: ["bardo", "clerigo", "druida", "mago"],
    resumo: "Uma criatura voluntária parece morta para qualquer exame. Fica cega, incapacitada e sem deslocamento, sofre metade de todo dano que não seja psíquico, e doenças e venenos param de agir. Você pode encerrar quando quiser." },
  { chave: "manto-do-cruzado", nome: "Manto do cruzado", circulo: 3, escola: "evocacao", tempo: "1 ação", alcance: "Você", duracao: MINUTO, concentracao: true, componentes: V, classes: ["paladino"],
    resumo: "Você e os aliados a até 9 m causam mais 1d4 de dano radiante em cada acerto com arma." },

  // 4º círculo
  { chave: "aura-de-pureza", nome: "Aura de pureza", circulo: 4, escola: "abjuracao", tempo: "1 ação", alcance: "Você (raio de 9 m)", duracao: "Até 10 minutos", concentracao: true, componentes: V, classes: ["paladino"],
    resumo: "Você e quem não for hostil a até 9 m não adoecem, sofrem metade do dano de veneno e têm vantagem para resistir a ficar amedrontados, atordoados, cegos, enfeitiçados, envenenados, paralisados ou surdos." },
  { chave: "aura-de-vida", nome: "Aura de vida", circulo: 4, escola: "abjuracao", tempo: "1 ação", alcance: "Você (raio de 9 m)", duracao: "Até 10 minutos", concentracao: true, componentes: V, classes: ["paladino"],
    resumo: "Você e quem não for hostil a até 9 m sofrem metade do dano necrótico e não têm o máximo de PV reduzido. Quem começar o turno ali com 0 PV recupera 1." },
  { chave: "destruicao-estonteante", nome: "Destruição estonteante", circulo: 4, escola: "evocacao", ...DESTRUICAO,
    resumo: "O próximo acerto corpo a corpo com arma causa mais 4d6 de dano psíquico. O alvo resiste com Sabedoria ou tem desvantagem em ataques e testes e fica sem reações até o fim do próximo turno dele." },
  { chave: "vinha-esmagadora", nome: "Vinha esmagadora", circulo: 4, escola: "conjuracao", tempo: "1 ação bônus", alcance: "9 m", duracao: MINUTO, concentracao: true, componentes: VS, classes: ["druida", "patrulheiro"],
    resumo: "Uma vinha brota do chão e agarra alguém a até 9 m dela, que resiste com Destreza ou é puxado 6 m. Repita com a ação bônus nos turnos seguintes." },

  // 5º círculo
  { chave: "aljava-veloz", nome: "Aljava veloz", circulo: 5, escola: "transmutacao", tempo: "1 ação bônus", alcance: "Toque", duracao: MINUTO, concentracao: true, componentes: com("uma aljava com ao menos uma munição"), classes: ["patrulheiro"],
    resumo: "A aljava não se esgota e, a cada turno, a ação bônus dá dois ataques com uma arma que use a munição dela." },
  { chave: "circulo-de-poder", nome: "Círculo de poder", circulo: 5, escola: "abjuracao", tempo: "1 ação", alcance: "Você (raio de 9 m)", duracao: "Até 10 minutos", concentracao: true, componentes: V, classes: ["paladino"],
    resumo: "Você e os aliados a até 9 m têm vantagem para resistir a magias. Quando passar reduziria o dano à metade, não sofrem dano nenhum." },
  { chave: "conjurar-saraivada", nome: "Conjurar saraivada", circulo: 5, escola: "conjuracao", tempo: "1 ação", alcance: "45 m", duracao: "Instantânea", componentes: com("uma munição ou arma de arremesso"), classes: ["patrulheiro"],
    resumo: "Centenas de cópias da munição caem em um cilindro de 12 m de raio e 6 m de altura. Cada criatura resiste com Destreza: 8d8 do tipo de dano da arma, ou metade." },
  { chave: "destruicao-banidora", nome: "Destruição banidora", circulo: 5, escola: "abjuracao", ...DESTRUICAO,
    resumo: "O próximo acerto com arma causa mais 5d6 de dano de energia. Se o alvo ficar com 50 PV ou menos, é banido: volta ao plano dele ou, se for deste, fica incapacitado em outro lugar até a magia acabar." },
  { chave: "onda-destrutiva", nome: "Onda destrutiva", circulo: 5, escola: "evocacao", tempo: "1 ação", alcance: "Você (raio de 9 m)", duracao: "Instantânea", componentes: V, classes: ["paladino"],
    resumo: "Quem você escolher a até 9 m resiste com Constituição: 5d6 de dano de trovão, mais 5d6 radiante ou necrótico, e cai. Passando, só metade do dano." },

  // 6º ao 9º círculo
  { chave: "portal-arcano", nome: "Portal arcano", circulo: 6, escola: "conjuracao", tempo: "1 ação", alcance: "150 m", duracao: "Até 10 minutos", concentracao: true, componentes: VS, classes: ["bruxo", "feiticeiro", "mago"],
    resumo: "Dois portais ligados se abrem: um a até 3 m de você e outro a até 150 m. Quem entra pela frente de um sai pelo outro. Com a ação bônus, você gira os portais." },
  { chave: "telepatia", nome: "Telepatia", circulo: 8, escola: "adivinhacao", tempo: "1 ação", alcance: "Ilimitado", duracao: "24 horas", componentes: com("um par de anéis de prata ligados"), classes: ["mago"],
    resumo: "Você e uma criatura voluntária que conhece trocam palavras, imagens e sons pela mente, em qualquer lugar do mesmo plano." },
  { chave: "tsunami", nome: "Tsunami", circulo: 8, escola: "conjuracao", tempo: "1 minuto", alcance: "Visão", duracao: "Até 6 rodadas", concentracao: true, componentes: VS, classes: ["druida"],
    resumo: "Uma muralha de água de até 90 m por 90 m, com 15 m de espessura. Quem está nela resiste com Força: 6d10 de concussão, ou metade. Ela avança 15 m por turno, com 5d10 em quem alcançar, e perde 15 m de altura e 1d10 de dano por rodada." },
  { chave: "palavra-de-poder-curar", nome: "Palavra de poder: curar", circulo: 9, escola: "evocacao", tempo: "1 ação", alcance: "Toque", duracao: "Instantânea", componentes: VS, classes: ["bardo"],
    resumo: "O alvo recupera todos os PV e deixa de estar enfeitiçado, amedrontado, paralisado ou atordoado. Se estiver caído, pode levantar com a reação. Não afeta mortos-vivos nem constructos." },
];
