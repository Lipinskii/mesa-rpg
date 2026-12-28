/** As 28 subclasses do Livro do Jogador que não estão nas regras gratuitas. */
import { GRUPO_DE_MAGIAS, comHabilidades, mais, proficiencias, sempreProntas } from "../moldes";
import type { Subclasse } from "../moldes";
import type { Efeito, Escolha, Nivel } from "../tipos";

const opcoes = (chave: string, titulo: string, quantas: number, quais: string[], resto: Partial<Escolha> = {}): Escolha => ({
  chave, titulo, tipo: "opcao", quantas, daHabilidade: true, opcoes: quais, ...resto,
});
const trocar = (chave: string, titulo: string, grupo: string): Escolha => ({ chave, titulo, tipo: "troca", quantas: 2, grupo });

/** Junta efeitos aos níveis, criando os que a subclasse não tinha. */
function comEfeitos(niveis: Nivel[], porNivel: Record<number, Efeito[]>): Nivel[] {
  const todos = [...niveis];
  for (const [texto, efeitos] of Object.entries(porNivel)) {
    const nivel = Number(texto);
    const onde = todos.findIndex((n) => n.nivel === nivel);
    if (onde < 0) todos.push({ nivel, efeitos, escolhas: [] });
    else todos[onde] = mais(todos[onde], [], efeitos);
  }
  return todos.sort((a, b) => a.nivel - b.nivel);
}
const comSempreProntas = (magias: Record<number, string>, niveis: Nivel[]) =>
  comEfeitos(niveis, Object.fromEntries(Object.keys(magias).map((n) => [n, sempreProntas(magias, Number(n))])));
/** O bruxo ainda precisa aprender as do patrono. */
const comMagiasNaLista = (magias: Record<number, string>, niveis: Nivel[]) =>
  comEfeitos(
    niveis,
    Object.fromEntries(
      Object.entries(magias).map(([n, quais]) => [n, quais.split(" ").map((magia): Efeito => ({ tipo: "magiaNaLista", magia }))]),
    ),
  );

// ---------- Quem conjura só pela subclasse, com um terço da velocidade

/** Espaços e magias conhecidas do nível 3 ao 20. */
const ESPACOS_DE_TERCO = [
  [2], [3], [3], [3], [4, 2], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2], [4, 3, 2],
  [4, 3, 3], [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1],
];
const CONHECIDAS = [3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13];
/** Nestes, a magia nova pode ser de qualquer escola. */
const LIVRES = [8, 14, 20];

function conjuradorDeTerco(chave: string, nome: string, escolas: Escolha["escolas"], niveis: Nivel[]): Nivel[] {
  const magias = (nivel: number, quantas: number, livre: boolean): Escolha => ({
    chave: `${chave}-magias-${nivel}${livre && nivel === 3 ? "-livre" : ""}`,
    titulo: `${quantas === 1 ? "Magia nova" : "Magias novas"} de ${nome} (nível ${nivel})`,
    tipo: "magia", quantas, classe: "mago", grupo: GRUPO_DE_MAGIAS, ...(livre ? {} : { escolas }),
  });
  const truques = (nivel: number, quantas: number): Escolha => ({
    chave: `${chave}-truques-${nivel}`,
    titulo: nivel === 3 ? "Truques de mago" : `Mais um truque de mago (nível ${nivel})`,
    tipo: "truque", quantas, classe: "mago",
  });
  return ESPACOS_DE_TERCO.map((espacos, i) => {
    const nivel = i + 3;
    const novas = CONHECIDAS[i] - (CONHECIDAS[i - 1] ?? 0);
    const base = niveis.find((n) => n.nivel === nivel) ?? comHabilidades(nivel);
    return {
      ...mais(base, [
        ...(nivel === 3 ? [truques(3, 2), magias(3, 2, false), magias(3, 1, true)] : []),
        ...(nivel === 10 ? [truques(10, 1)] : []),
        ...(nivel > 3 && novas > 0 ? [magias(nivel, novas, LIVRES.includes(nivel))] : []),
        ...(nivel > 3 ? [trocar(`${chave}-troca-${nivel}`, "Trocar uma magia (opcional)", GRUPO_DE_MAGIAS)] : []),
      ]),
      espacos,
    };
  });
}

// ---------- Manobras do guerreiro

export const MANOBRAS = [
  "aparar", "ataque-ameacador", "ataque-de-encontrao", "ataque-de-finta", "ataque-de-manobra", "ataque-de-precisao",
  "ataque-desarmante", "ataque-estendido", "ataque-provocante", "ataque-trespassante", "contra-atacar", "derrubar",
  "golpe-distrativo", "golpe-do-comandante", "inspirar", "passo-evasivo",
].map((m) => `manobra-${m}`);
export const manobras = (chave: string, quantas: number, titulo = "Manobras") =>
  opcoes(chave, titulo, quantas, MANOBRAS, { grupo: "manobras" });
const maisManobras = (nivel: number) => [
  manobras(`manobras-${nivel}`, 2, `Mais duas manobras (nível ${nivel})`),
  trocar(`troca-manobras-${nivel}`, "Trocar uma manobra (opcional)", "manobras"),
];

// ---------- Magias do monge, pagas com chi

const comChi = (magia: string, custo: number, sobe = false): Efeito => ({
  tipo: "magia", magia, recurso: "chi", custo, atributo: "sabedoria", semMaterial: true,
  ...(sobe
    ? { maisForte: { porCirculo: 1, ate: [{ nivel: 5, total: 3 }, { nivel: 9, total: 4 }, { nivel: 13, total: 5 }, { nivel: 17, total: 6 }] } }
    : {}),
});
/** A partir de que nível, e a magia que conjura. */
const DISCIPLINAS: Record<string, { nivel?: number; magia?: Efeito }> = {
  "chicote-de-agua": {},
  "investida-da-ventania": { magia: comChi("lufada-de-vento", 2) },
  "moldar-o-rio": {},
  "presas-de-fogo": {},
  "punho-do-ar": {},
  "quatro-trovoes": { magia: comChi("onda-trovejante", 2, true) },
  "varredura-cauterizante": { magia: comChi("maos-flamejantes", 2, true) },
  "gongo-do-pico": { nivel: 6, magia: comChi("despedacar", 3, true) },
  "vento-do-norte": { nivel: 6, magia: comChi("imobilizar-pessoa", 3, true) },
  "cavalgar-o-vento": { nivel: 11, magia: comChi("voo", 4) },
  "chamas-da-fenix": { nivel: 11, magia: comChi("bola-de-fogo", 4, true) },
  "postura-da-neblina": { nivel: 11, magia: comChi("forma-gasosa", 4) },
  "chamas-famintas": { nivel: 17, magia: comChi("muralha-de-fogo", 5, true) },
  "defesa-da-montanha": { nivel: 17, magia: comChi("pele-de-pedra", 5) },
  "pedras-rolantes": { nivel: 17, magia: comChi("muralha-de-pedra", 6) },
  "sopro-do-inverno": { nivel: 17, magia: comChi("cone-de-frio", 6) },
};
const disciplina = (nivel: number): Escolha => {
  const todas = Object.entries(DISCIPLINAS).map(([chave, dados]) => ({ chave: `disciplina-${chave}`, ...dados }));
  return opcoes(`disciplinas-${nivel}`, nivel === 3 ? "Disciplina elemental" : `Mais uma disciplina (nível ${nivel})`, 1, todas.map((d) => d.chave), {
    grupo: "disciplinas",
    requisitos: Object.fromEntries(todas.flatMap((d) => (d.nivel ? [[d.chave, { nivel: d.nivel }]] : []))),
    efeitosPorOpcao: Object.fromEntries(todas.flatMap((d) => (d.magia ? [[d.chave, [d.magia]]] : []))),
  });
};

const totem = (nivel: number, parte: string, titulo: string) =>
  opcoes(`totem-${nivel}`, titulo, 1, ["aguia", "lobo", "urso"].map((animal) => `${parte}-${animal}`));
const soRitual = (magia: string): Efeito => ({ tipo: "magia", magia, soRitual: true, atributo: "sabedoria" });
const noGrimorio = (magia: string): Efeito => ({ tipo: "magia", magia, noGrimorio: true });
const conjuracaoPoderosa = mais(comHabilidades(8, "conjuracao-poderosa"), [], [
  { tipo: "danoDeTruque", lista: "clerigo", atributo: "sabedoria", habilidade: "conjuracao-poderosa" },
]);
const PERICIAS_DO_SABER = "arcanismo historia natureza religiao".split(" ");

export const subclassesDoLivro: Subclasse[] = [
  {
    chave: "caminho-do-guerreiro-totemico", nome: "Caminho do Guerreiro Totêmico", classe: "barbaro",
    resumo: "Um animal guia a sua fúria: a águia, o lobo ou o urso.",
    niveis: [
      mais(comHabilidades(3, "conselheiro-espiritual"), [totem(3, "totem", "Totem espiritual")], [soRitual("sentido-bestial"), soRitual("falar-com-animais")]),
      mais(comHabilidades(6), [totem(6, "aspecto", "Aspecto da besta")]),
      mais(comHabilidades(10, "andarilho-espiritual"), [], [soRitual("comunhao-com-a-natureza")]),
      mais(comHabilidades(14), [totem(14, "sintonia", "Sintonia totêmica")]),
    ],
  },
  {
    chave: "colegio-da-bravura", nome: "Colégio da Bravura", classe: "bardo",
    resumo: "Luta na linha de frente e inspira o grupo no meio da batalha.",
    niveis: [
      mais(comHabilidades(3, "inspiracao-em-combate"), [], proficiencias("armaduras-medias escudos armas-marciais")),
      comHabilidades(6, "ataque-extra"),
      comHabilidades(14, "magia-de-batalha"),
    ],
  },
  {
    chave: "a-arquifada", nome: "A Arquifada", classe: "bruxo",
    resumo: "Um senhor ou senhora das fadas dá poderes de encanto, medo e ilusão.",
    niveis: comMagiasNaLista(
      { 1: "fogo-das-fadas sono", 3: "acalmar-emocoes forca-fantasmagorica", 5: "piscar crescer-plantas", 7: "dominar-animal invisibilidade-maior", 9: "dominar-pessoa similaridade" },
      [comHabilidades(1, "presenca-feerica"), comHabilidades(6, "nevoa-de-fuga"), comHabilidades(10, "defesa-sedutora"), comHabilidades(14, "delirio-sombrio")],
    ),
  },
  {
    chave: "o-grande-antigo", nome: "O Grande Antigo", classe: "bruxo",
    resumo: "Um ser incompreensível abre a sua mente para a telepatia e segredos proibidos.",
    niveis: comMagiasNaLista(
      { 1: "sussurros-dissonantes riso-histerico", 3: "detectar-pensamentos forca-fantasmagorica", 5: "clarividencia enviar-mensagem", 7: "dominar-animal tentaculos-negros", 9: "dominar-pessoa telecinesia" },
      [comHabilidades(1, "despertar-a-mente"), comHabilidades(6, "protecao-entropica"), comHabilidades(10, "escudo-de-pensamentos"), comHabilidades(14, "criar-lacaio")],
    ),
  },
  {
    chave: "dominio-do-conhecimento", nome: "Domínio do Conhecimento", classe: "clerigo",
    resumo: "Serve a deuses do saber: domina perícias, lê mentes e enxerga o passado.",
    niveis: comSempreProntas(
      { 1: "comando identificacao", 3: "augurio sugestao", 5: "dificultar-deteccao falar-com-os-mortos", 7: "olho-arcano confusao", 9: "conhecimento-lendario videncia" },
      [
        mais(comHabilidades(1), [
          { chave: "conhecimento-idiomas", titulo: "Bênçãos do conhecimento: idiomas", tipo: "idioma", quantas: 2 },
          { chave: "conhecimento-pericias", titulo: "Bênçãos do conhecimento: perícias com o dobro da proficiência", tipo: "pericia", quantas: 2, dobro: true, opcoes: PERICIAS_DO_SABER },
        ]),
        comHabilidades(2, "conhecimento-das-eras"), comHabilidades(6, "ler-pensamentos"), conjuracaoPoderosa, comHabilidades(17, "visoes-do-passado"),
      ],
    ),
  },
  {
    chave: "dominio-da-enganacao", nome: "Domínio da Enganação", classe: "clerigo",
    resumo: "Serve a deuses trapaceiros, com ilusões, disfarces e furtividade.",
    niveis: comSempreProntas(
      { 1: "enfeiticar-pessoa disfarcar-se", 3: "reflexos passos-sem-pegadas", 5: "piscar dissipar-magia", 7: "porta-dimensional metamorfose", 9: "dominar-pessoa modificar-memoria" },
      [
        comHabilidades(1, "bencao-do-trapaceiro"), comHabilidades(2, "invocar-duplicidade"), comHabilidades(6, "manto-de-sombras-divino"),
        comHabilidades(8, "golpe-divino-veneno"), comHabilidades(17, "duplicidade-aprimorada"),
      ],
    ),
  },
  {
    chave: "dominio-da-guerra", nome: "Domínio da Guerra", classe: "clerigo",
    resumo: "Serve a deuses da batalha, de armadura pesada e arma na mão.",
    niveis: comSempreProntas(
      { 1: "auxilio-divino escudo-da-fe", 3: "arma-magica arma-espiritual", 5: "manto-do-cruzado espiritos-guardioes", 7: "movimentacao-livre pele-de-pedra", 9: "coluna-de-chamas imobilizar-monstro" },
      [
        mais(comHabilidades(1, "sacerdote-da-guerra"), [], proficiencias("armas-marciais armaduras-pesadas")),
        comHabilidades(2, "ataque-dirigido"), comHabilidades(6, "bencao-do-deus-da-guerra"),
        comHabilidades(8, "golpe-divino-arma"), comHabilidades(17, "avatar-da-batalha"),
      ],
    ),
  },
  {
    chave: "dominio-da-luz", nome: "Domínio da Luz", classe: "clerigo",
    resumo: "Serve a deuses do sol e da verdade, com fogo e clarões.",
    niveis: comSempreProntas(
      { 1: "maos-flamejantes fogo-das-fadas", 3: "esfera-flamejante raio-ardente", 5: "luz-do-dia bola-de-fogo", 7: "guardiao-da-fe muralha-de-fogo", 9: "coluna-de-chamas videncia" },
      [
        mais(comHabilidades(1, "labareda-protetora"), [], [{ tipo: "magia", magia: "luz" }]),
        comHabilidades(2, "radiancia-do-amanhecer"), comHabilidades(6, "labareda-aprimorada"), conjuracaoPoderosa, comHabilidades(17, "coroa-de-luz"),
      ],
    ),
  },
  {
    chave: "dominio-da-natureza", nome: "Domínio da Natureza", classe: "clerigo",
    resumo: "Serve a deuses das matas, com magia de druida e armadura pesada.",
    niveis: comSempreProntas(
      { 1: "amizade-animal falar-com-animais", 3: "pele-de-arvore crescer-espinhos", 5: "crescer-plantas muralha-de-vento", 7: "dominar-animal vinha-esmagadora", 9: "praga-de-insetos passo-arboreo" },
      [
        mais(comHabilidades(1), [
          { chave: "natureza-truque", titulo: "Acólito da natureza: um truque de druida", tipo: "truque", quantas: 1, classe: "druida" },
          { chave: "natureza-pericia", titulo: "Acólito da natureza: uma perícia", tipo: "pericia", quantas: 1, opcoes: ["lidar-com-animais", "natureza", "sobrevivencia"] },
        ], proficiencias("armaduras-pesadas")),
        comHabilidades(2, "enfeiticar-animais-e-plantas"), comHabilidades(6, "amortecer-elementos"),
        comHabilidades(8, "golpe-divino-elemental"), comHabilidades(17, "senhor-da-natureza"),
      ],
    ),
  },
  {
    chave: "dominio-da-tempestade", nome: "Domínio da Tempestade", classe: "clerigo",
    resumo: "Serve a deuses do trovão e do mar, e devolve os golpes com raios.",
    niveis: comSempreProntas(
      { 1: "nevoa-obscurecente onda-trovejante", 3: "lufada-de-vento despedacar", 5: "convocar-relampagos nevasca", 7: "controlar-a-agua tempestade-de-gelo", 9: "onda-destrutiva praga-de-insetos" },
      [
        mais(comHabilidades(1, "ira-da-tormenta"), [], proficiencias("armas-marciais armaduras-pesadas")),
        comHabilidades(2, "ira-destruidora"), comHabilidades(6, "golpe-de-relampago"),
        comHabilidades(8, "golpe-divino-trovao"), comHabilidades(17, "filho-da-tormenta"),
      ],
    ),
  },
  {
    chave: "circulo-da-lua", nome: "Círculo da Lua", classe: "druida",
    resumo: "Mestre da transformação: luta como fera e, depois, como elemental.",
    niveis: [
      comHabilidades(2, "forma-selvagem-de-combate"), comHabilidades(6, "ataque-primitivo"), comHabilidades(10, "forma-selvagem-elemental"),
      mais(comHabilidades(14, "mil-formas"), [], [{ tipo: "magia", magia: "alterar-se", recurso: "mil-formas" }]),
    ],
  },
  {
    chave: "magia-selvagem", nome: "Magia Selvagem", classe: "feiticeiro",
    resumo: "Magia do puro caos: muda a sorte e às vezes sai do controle.",
    niveis: [
      comHabilidades(1, "surto-de-magia-selvagem", "mares-do-caos"), comHabilidades(6, "dobrar-a-sorte"),
      comHabilidades(14, "caos-controlado"), comHabilidades(18, "bombardeio-de-magia"),
    ],
  },
  {
    chave: "cavaleiro-arcano", nome: "Cavaleiro Arcano", classe: "guerreiro",
    resumo: "Une a espada à magia de mago, com proteção e ataque.",
    conjuracao: { atributo: "inteligencia", prepara: false, lista: "mago", foco: "focos-arcanos" },
    niveis: conjuradorDeTerco("cavaleiro-arcano", "cavaleiro arcano", ["abjuracao", "evocacao"], [
      comHabilidades(3, "vinculo-com-arma"), comHabilidades(7, "magia-de-guerra"), comHabilidades(10, "golpe-mistico"),
      comHabilidades(15, "investida-arcana"), comHabilidades(18, "magia-de-guerra-aprimorada"),
    ]),
  },
  {
    chave: "mestre-de-batalha", nome: "Mestre de Batalha", classe: "guerreiro",
    resumo: "Luta com técnica: manobras que derrubam, desarmam e ajudam o grupo.",
    niveis: [
      mais(comHabilidades(3, "dados-de-superioridade"), [
        manobras("manobras-3", 3),
        { chave: "estudioso-da-guerra", titulo: "Estudioso da guerra: uma ferramenta de artesão", tipo: "ferramenta", quantas: 1, categorias: ["ferramentas-de-artesao"] },
      ]),
      mais(comHabilidades(7, "conheca-seu-inimigo"), maisManobras(7)),
      mais(comHabilidades(10), maisManobras(10)),
      mais(comHabilidades(15, "implacavel"), maisManobras(15)),
    ],
  },
  {
    chave: "assassino", nome: "Assassino", classe: "ladino",
    resumo: "Disfarce, veneno e um primeiro golpe devastador.",
    niveis: [
      mais(comHabilidades(3, "assassinar"), [], proficiencias("kit-de-disfarce kit-de-venenos")),
      comHabilidades(9, "especializacao-em-infiltracao"), comHabilidades(13, "impostor"), comHabilidades(17, "golpe-letal"),
    ],
  },
  {
    chave: "trapaceiro-arcano", nome: "Trapaceiro Arcano", classe: "ladino",
    resumo: "Um ladrão que usa encantos e ilusões de mago.",
    conjuracao: { atributo: "inteligencia", prepara: false, lista: "mago", foco: "focos-arcanos" },
    niveis: conjuradorDeTerco("trapaceiro-arcano", "trapaceiro arcano", ["encantamento", "ilusao"], [
      mais(comHabilidades(3, "maos-magicas-malabaristas"), [], [{ tipo: "magia", magia: "mao-magica" }]),
      comHabilidades(9, "emboscada-magica"), comHabilidades(13, "trapaceiro-versatil"), comHabilidades(17, "ladrao-de-magia"),
    ]),
  },
  {
    chave: "escola-de-abjuracao", nome: "Escola de Abjuração", classe: "mago",
    resumo: "Protege a si e aos outros com barreiras mágicas.",
    niveis: [comHabilidades(2, "abjuracao-instruida", "protecao-arcana"), comHabilidades(6, "protecao-projetada"), comHabilidades(10, "abjuracao-aprimorada"), comHabilidades(14, "resistencia-a-magia")],
  },
  {
    chave: "escola-de-adivinhacao", nome: "Escola de Adivinhação", classe: "mago",
    resumo: "Enxerga o futuro e troca o resultado dos dados.",
    niveis: [comHabilidades(2, "adivinhacao-instruida", "prodigio"), comHabilidades(6, "especialista-em-adivinhacao"), comHabilidades(10, "o-terceiro-olho"), comHabilidades(14, "prodigio-maior")],
  },
  {
    chave: "escola-de-conjuracao", nome: "Escola de Conjuração", classe: "mago",
    resumo: "Cria objetos, invoca criaturas e aparece em outros lugares.",
    niveis: [comHabilidades(2, "conjuracao-instruida", "conjuracao-menor"), comHabilidades(6, "transposicao-benigna"), comHabilidades(10, "conjuracao-focada"), comHabilidades(14, "invocacoes-resistentes")],
  },
  {
    chave: "escola-de-encantamento", nome: "Escola de Encantamento", classe: "mago",
    resumo: "Hipnotiza, desvia ataques e mexe com a memória.",
    niveis: [comHabilidades(2, "encantamento-instruida", "olhar-hipnotizante"), comHabilidades(6, "encanto-instintivo"), comHabilidades(10, "dividir-encantamento"), comHabilidades(14, "alterar-memorias")],
  },
  {
    chave: "escola-de-ilusao", nome: "Escola de Ilusão", classe: "mago",
    resumo: "Engana os sentidos, até tornar reais as próprias ilusões.",
    niveis: [
      mais(comHabilidades(2, "ilusao-instruida", "ilusao-menor-aprimorada"), [], [{ tipo: "magia", magia: "ilusao-menor" }]),
      comHabilidades(6, "ilusoes-moldaveis"), comHabilidades(10, "eu-ilusorio"), comHabilidades(14, "realidade-ilusoria"),
    ],
  },
  {
    chave: "escola-de-necromancia", nome: "Escola de Necromancia", classe: "mago",
    resumo: "Rouba a vida dos inimigos e comanda mortos-vivos.",
    niveis: [
      comHabilidades(2, "necromancia-instruida", "colheita-sinistra"),
      mais(comHabilidades(6, "escravos-mortos-vivos"), [], [noGrimorio("animar-mortos")]),
      comHabilidades(10, "acostumado-a-morte"), comHabilidades(14, "comandar-mortos-vivos"),
    ],
  },
  {
    chave: "escola-de-transmutacao", nome: "Escola de Transmutação", classe: "mago",
    resumo: "Muda a matéria, o corpo e, no fim, a própria vida.",
    niveis: [
      comHabilidades(2, "transmutacao-instruida", "alquimia-menor"), comHabilidades(6, "pedra-do-transmutador"),
      mais(comHabilidades(10, "metamorfo"), [], [noGrimorio("metamorfose")]), comHabilidades(14, "mestre-transmutador"),
    ],
  },
  {
    chave: "caminho-da-sombra", nome: "Caminho da Sombra", classe: "monge",
    resumo: "Um ninja: some no escuro e salta de sombra em sombra.",
    niveis: [
      mais(comHabilidades(3, "artes-sombrias"), [], [
        { tipo: "magia", magia: "ilusao-menor", atributo: "sabedoria" },
        comChi("escuridao", 2), comChi("visao-no-escuro", 2), comChi("passos-sem-pegadas", 2), comChi("silencio", 2),
      ]),
      comHabilidades(6, "passo-das-sombras"), comHabilidades(11, "manto-de-sombras"), comHabilidades(17, "oportunista"),
    ],
  },
  {
    chave: "caminho-dos-quatro-elementos", nome: "Caminho dos Quatro Elementos", classe: "monge",
    resumo: "Usa o chi para dobrar água, ar, fogo e terra.",
    niveis: [
      mais(comHabilidades(3, "sintonia-elemental"), [disciplina(3)]),
      ...[6, 11, 17].map((nivel) => mais(comHabilidades(nivel), [disciplina(nivel), trocar(`troca-disciplinas-${nivel}`, "Trocar uma disciplina (opcional)", "disciplinas")])),
    ],
  },
  {
    chave: "juramento-dos-ancioes", nome: "Juramento dos Anciões", classe: "paladino",
    resumo: "Defende a luz e a vida, com a força da natureza.",
    niveis: comSempreProntas(
      { 3: "enredar falar-com-animais", 5: "raio-lunar passo-nebuloso", 9: "crescer-plantas protecao-contra-energia", 13: "tempestade-de-gelo pele-de-pedra", 17: "comunhao-com-a-natureza passo-arboreo" },
      [
        comHabilidades(3, "furia-da-natureza", "expulsar-os-infieis"), comHabilidades(7, "aura-de-vigilancia"),
        comHabilidades(15, "sentinela-imortal"), comHabilidades(20, "campeao-dos-ancioes"),
      ],
    ),
  },
  {
    chave: "juramento-de-vinganca", nome: "Juramento de Vingança", classe: "paladino",
    resumo: "Persegue e castiga quem fez o mal, a qualquer custo.",
    niveis: comSempreProntas(
      { 3: "perdicao marca-do-cacador", 5: "imobilizar-pessoa passo-nebuloso", 9: "velocidade protecao-contra-energia", 13: "banimento porta-dimensional", 17: "imobilizar-monstro videncia" },
      [
        comHabilidades(3, "abjurar-inimigo", "voto-de-inimizade"), comHabilidades(7, "vingador-implacavel"),
        comHabilidades(15, "alma-de-vinganca"), comHabilidades(20, "anjo-vingador"),
      ],
    ),
  },
  {
    chave: "mestre-das-bestas", nome: "Mestre das Bestas", classe: "patrulheiro",
    resumo: "Luta ao lado de um animal companheiro.",
    niveis: [
      comHabilidades(3, "companheiro-de-patrulha"), comHabilidades(7, "treinamento-excepcional"),
      comHabilidades(11, "furia-bestial"), comHabilidades(15, "compartilhar-magias"),
    ],
  },
];
