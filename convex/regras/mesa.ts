/**
 * Os números da ficha em uso: o que muda conforme o que está nas mãos e no corpo.
 * Cada número vem com a explicação de onde saiu.
 */
import type { Doc } from "../_generated/dataModel";
import { pericias } from "../dados/pericias";
import { ajustesDe, somarAjustes } from "./ajustes";
import type { Atributos } from "./atributos";
import { deslocamentoComExaustao } from "./exaustao";
import { categoriasDentroDe, maximoDaDestreza } from "./ficha";
import type { Catalogo, Escolhas, FichaMontada } from "./ficha";
import { ATRIBUTOS, comSinal, juntar, nomeDaMedida, nomeDoAtributo, nomeDoDano, somarNoDado } from "./textos";

/** O que a ficha guarda de cada item. */
export type ItemGuardado = Pick<
  Doc<"itensDoPersonagem">,
  "item" | "quantidade" | "emUso" | "naMao" | "bonus" | "sintonizado" | "proprio"
> & { _id?: string };

/** O que se sabe de um item, venha do catálogo ou da cabeça do jogador. */
export type DadosDoItem = Pick<Doc<"itens">, "chave" | "nome" | "resumo" | "categoria"> &
  Partial<Doc<"itens">>;

type ItemDoCatalogo = DadosDoItem;

export function dadosDoItem(
  guardado: Pick<ItemGuardado, "item" | "proprio">,
  catalogo: Pick<Catalogo, "itens">,
): DadosDoItem | undefined {
  if (guardado.proprio) return { chave: "", ...guardado.proprio };
  return catalogo.itens.find((i) => i.chave === guardado.item);
}

/** "Rapieira +1" */
export const nomeComBonus = (nome: string, bonus: number | undefined) =>
  bonus ? `${nome} +${bonus}` : nome;

export const LIMITE_DE_SINTONIA = 3;
export const KG_POR_FORCA = 7.5;
const KG_POR_MOEDA = 0.01;

/** O que cada arma dispara. */
const MUNICAO: Record<string, string> = {
  "arco-curto": "flecha",
  "arco-longo": "flecha",
  "besta-leve": "virote",
  "besta-de-mao": "virote",
  "besta-pesada": "virote",
  funda: "bala-de-funda",
  zarabatana: "agulha-de-zarabatana",
};

export type TipoDeItem = "arma" | "armadura" | "escudo" | "vestivel" | "outro";

export function tipoDoItem(
  item: Pick<ItemDoCatalogo, "categoria" | "ca" | "vestivel"> | undefined,
): TipoDeItem {
  if (item?.ca) return "bonus" in item.ca ? "escudo" : "armadura";
  if (item?.categoria.startsWith("armas-")) return "arma";
  return item?.vestivel ? "vestivel" : "outro";
}

/** Quantas mãos cada unidade ocupa. */
export function maosDoItem(
  item: Pick<ItemDoCatalogo, "categoria" | "ca" | "vestivel" | "propriedades"> | undefined,
): number {
  const tipo = tipoDoItem(item);
  if (tipo === "escudo") return 1;
  if (tipo === "arma") return item?.propriedades?.includes("duas-maos") ? 2 : 1;
  return 0;
}

/** Quantas unidades estão em uso. */
export const emUsoDe = (item: ItemGuardado) => (item.emUso ? (item.naMao ?? 1) : 0);

/** Com o que o personagem começa no corpo e nas mãos, na ordem em que recebeu. */
export function primeirosEmUso(itens: { item: string }[], catalogo: Catalogo): Set<string> {
  const usados = new Set<string>();
  const tipos = new Set<TipoDeItem>();
  let maos = 0;
  for (const { item: chave } of itens) {
    const item = catalogo.itens.find((i) => i.chave === chave);
    const tipo = tipoDoItem(item);
    if (tipo === "outro" || tipo === "vestivel" || tipos.has(tipo) || maos + maosDoItem(item) > 2) continue;
    usados.add(chave);
    tipos.add(tipo);
    maos += maosDoItem(item);
  }
  return usados;
}

export type Ataque = {
  chave: string;
  nome: string;
  /** Para onde vai o ajuste manual deste ataque. */
  alvo: string;
  /** O que soma além do atributo e da proficiência. */
  extra?: { acerto: number; dano: number };
  acaoBonus: boolean;
  /** Quando é o alvo que rola: com qual atributo. Aí "acerto" é a CD. */
  resiste?: string;
  acerto: string;
  dano: string;
  tipoDeDano: string;
  duasMaos: { dano: string; aviso: string } | null;
  uso: string;
  origem: string;
};

/** O que pede sintonia só funciona depois dela. */
const valendo = (item: DadosDoItem, guardado: Pick<ItemGuardado, "sintonizado">) =>
  !item.sintonia || !!guardado.sintonizado;

/** O maior valor que os itens em uso fixam para cada atributo. */
export function atributosFixos(linhas: { item: DadosDoItem | undefined; emUso: boolean; sintonizado?: boolean }[]) {
  const fixos: Record<string, number> = {};
  for (const { item, emUso, sintonizado } of linhas) {
    if (!item?.atributos || !emUso || !valendo(item, { sintonizado })) continue;
    for (const [atributo, valor] of Object.entries(item.atributos)) {
      fixos[atributo] = Math.max(fixos[atributo] ?? 0, valor);
    }
  }
  return Object.keys(fixos).length > 0 ? fixos : undefined;
}

export function numerosDaMesa(
  escolhas: Escolhas,
  ficha: FichaMontada,
  itens: ItemGuardado[],
  catalogo: Catalogo,
  dinheiro?: Doc<"personagens">["dinheiro"],
) {
  const { mod, proficiencia, ajustes } = ficha;
  const alvoDaArma = (guardado: ItemGuardado) => `arma:${guardado._id ?? guardado.item}`;
  const emUso = itens
    .filter((i) => i.emUso)
    .flatMap((i) => {
      const item = dadosDoItem(i, catalogo);
      return item ? [{ item, quantas: emUsoDe(i), bonus: valendo(item, i) ? (i.bonus ?? 0) : 0, guardado: i }] : [];
    });
  // Itens mágicos de vestir, contando só os que estão valendo.
  const magicos = emUso.filter(
    ({ item, guardado }) => item.bonus && valendo(item, guardado),
  );
  const temProficiencia = (item: ItemDoCatalogo) =>
    ficha.proficiencias.some(
      (p) => p === item.chave || p === item.base || categoriasDentroDe(p, catalogo).includes(item.categoria),
    );
  const parcela = (atributo: keyof Atributos) => `${comSinal(mod(atributo))} de ${nomeDoAtributo(atributo)}`;

  // Classe de armadura
  const armaduraEmUso = emUso.find(({ item }) => tipoDoItem(item) === "armadura");
  const escudoEmUso = emUso.find(({ item }) => tipoDoItem(item) === "escudo");
  const armadura = armaduraEmUso?.item;
  const escudo = escudoEmUso?.item;
  const avisos: string[] = [];
  let ca: number;
  let origemDaCa: string;
  if (armadura?.ca && "base" in armadura.ca) {
    const defesa = ficha.estilos.has("defesa") ? 1 : 0;
    const maximo = maximoDaDestreza(armadura, ficha.estilos);
    const destreza = Math.min(mod("destreza"), maximo);
    ca = armadura.ca.base + destreza + defesa;
    origemDaCa =
      maximo === 0
        ? `${armadura.ca.base} de ${armadura.nome}, que não soma Destreza`
        : `${armadura.ca.base} de ${armadura.nome} e ${comSinal(destreza)} de Destreza${
            destreza < mod("destreza") ? ` (o máximo desta armadura é ${comSinal(maximo)})` : ""
          }`;
    if (defesa) origemDaCa += ". +1 do estilo Defesa";
    if (!temProficiencia(armadura)) {
      avisos.push(
        `Sem proficiência em ${armadura.nome}: desvantagem em testes, resistências e ataques de Força e Destreza, e não dá para conjurar.`,
      );
    }
    const treinou = armadura.categoria === "armaduras-medias" && ficha.estilos.has("armadura-media");
    if (armadura.atrapalhaFurtividade && !treinou) avisos.push(`${armadura.nome} dá desvantagem em Furtividade.`);
    if (armadura.forcaMinima && (ficha.atributos?.forca ?? 0) < armadura.forcaMinima) {
      avisos.push(`${armadura.nome} pede Força ${armadura.forcaMinima}: o deslocamento cai 3 m.`);
    }
  } else {
    const { valor, base, somar, origem } = ficha.caSemArmadura(!!escudo);
    ca = valor;
    origemDaCa = origem
      ? `${base}, ${juntar(somar.map(parcela))}, sem armadura (${origem})`
      : `10 e ${parcela("destreza")}, sem armadura`;
  }
  if (escudo?.ca && "bonus" in escudo.ca) {
    ca += escudo.ca.bonus;
    origemDaCa += `. ${escudo.nome} soma ${escudo.ca.bonus}`;
    if (!temProficiencia(escudo)) {
      avisos.push(
        `Sem proficiência em ${escudo.nome}: desvantagem em testes, resistências e ataques de Força e Destreza, e não dá para conjurar.`,
      );
    }
  }
  for (const usado of [armaduraEmUso, escudoEmUso]) {
    if (!usado?.bonus) continue;
    ca += usado.bonus;
    origemDaCa += `. +${usado.bonus} mágico de ${usado.item.nome}`;
  }
  for (const { item } of magicos) {
    const { ca: soma, semArmaduraNemEscudo } = item.bonus!;
    if (!soma || (semArmaduraNemEscudo && (armadura || escudo))) continue;
    ca += soma;
    origemDaCa += `. +${soma} de ${item.nome}`;
  }
  const ajusteDaCa = somarAjustes(ajustes, "ca");
  const pesoDemais =
    !!armadura?.forcaMinima && (ficha.atributos?.forca ?? 0) < armadura.forcaMinima;

  const semPesada = armadura?.categoria !== "armaduras-pesadas";
  const deslocamentosExtras: { metros: number; origem: string }[] = [];
  for (const { efeitos, origem } of ficha.partes) {
    for (const e of efeitos) {
      if (e.tipo !== "deslocamentoExtra" || ficha.removidas.includes(e.habilidade)) continue;
      if (e.semArmadura ? armadura || escudo : !semPesada && !e.comPesada) continue;
      // O monge ganha um pouco em vários níveis: aparece somado.
      const mesma = deslocamentosExtras.find((d) => d.origem === origem);
      if (mesma) mesma.metros += e.metros;
      else deslocamentosExtras.push({ metros: e.metros, origem });
    }
  }
  const somaDosExtras = deslocamentosExtras.reduce((n, e) => n + e.metros, 0);

  // Mãos e ataques
  const maosOcupadas = emUso.reduce((n, { item, quantas }) => n + maosDoItem(item) * quantas, 0);
  const armas = emUso.filter(({ item }) => tipoDoItem(item) === "arma");
  const naMao = armas.flatMap(({ item, quantas, bonus, guardado }) =>
    Array.from({ length: quantas }, () => ({ item, bonus, alvo: alvoDaArma(guardado) })),
  );
  const duasArmas = naMao.length === 2;
  const ambidestro =
    ficha.estilos.has("ambidestro") && naMao.every(({ item }) => item.categoria.endsWith("-corpo"));
  if (ambidestro && duasArmas) {
    ca += 1;
    origemDaCa += ". +1 por uma arma em cada mão";
  }
  const leves = naMao.every(
    ({ item }) =>
      (item.propriedades?.includes("leve") || ambidestro) && item.categoria.endsWith("-corpo"),
  );
  // Só valem sem armadura e sem escudo.
  const artesMarciais = armadura || escudo ? undefined : ficha.artesMarciais;
  const maior = mod("destreza") > mod("forca") ? "destreza" : "forca";
  const media = (dados: string) => {
    const [n, faces] = dados.split("d").map(Number);
    return faces ? (n * (faces + 1)) / 2 : n;
  };

  const ataques: Ataque[] = [];
  const temAjuste = (alvo: string) => ajustesDe(ajustes, alvo).length > 0;
  naMao.forEach(({ item, bonus, alvo }, i) => {
    const segunda = i === 1;
    const primeira = naMao[0];
    const iguais =
      primeira.item === item &&
      primeira.bonus === bonus &&
      (primeira.alvo === alvo || (!temAjuste(primeira.alvo) && !temAjuste(alvo)));
    if (segunda && !leves && iguais) return; // seria repetido
    const acaoBonus = segunda && leves;
    const tem = (p: NonNullable<DadosDoItem["propriedades"]>[number]) =>
      !!item.propriedades?.includes(p);
    const aDistancia = item.categoria.endsWith("-distancia");
    const deMonge =
      !!artesMarciais &&
      (item.chave === "espada-curta" || item.base === "espada-curta" ||
        (item.categoria === "armas-simples-corpo" && !tem("duas-maos") && !tem("pesada")));
    const comDado = (dados: string) =>
      deMonge && media(artesMarciais) > media(dados) ? artesMarciais : dados;
    const atributo: keyof Atributos = tem("acuidade") || deMonge
      ? maior
      : aDistancia
        ? "destreza"
        : "forca";
    const treinado = temProficiencia(item);
    const arquearia = aDistancia && ficha.estilos.has("arquearia") ? 2 : 0;
    const extra = {
      acerto: arquearia + bonus + somarAjustes(ajustes, alvo, "acerto"),
      dano: bonus + somarAjustes(ajustes, alvo, "dano"),
    };
    const comAtributo = !acaoBonus || ficha.estilos.has("duas-armas");
    const somaDoDano = (comAtributo ? mod(atributo) : Math.min(0, mod(atributo))) + extra.dano;
    const comSoma = (dados: string) => somarNoDado(dados, somaDoDano);
    // Uma arma corpo a corpo em uma mão, e nenhuma outra arma.
    const duelismo =
      ficha.estilos.has("duelismo") && !aDistancia && !tem("duas-maos") && naMao.length === 1 ? 2 : 0;

    const uso: string[] = [];
    if (item.alcance) {
      const { normal, longo } = item.alcance;
      uso.push(
        `${tem("arremesso") && !aDistancia ? "Também dá para arremessar. " : ""}Alcance de ${nomeDaMedida(normal)}. Até ${nomeDaMedida(longo)}, você ataca com desvantagem.`,
      );
    }
    if (tem("alcance")) uso.push("Alcança 1,5 m a mais que as outras armas.");
    if (tem("municao")) {
      const municao = item.municao ?? MUNICAO[item.chave];
      const restam = itens
        .filter((x) => x.item === municao)
        .reduce((soma, x) => soma + x.quantidade, 0);
      uso.push(`Gasta uma munição por ataque.${municao ? ` Você tem ${restam}.` : ""}`);
    }
    if (tem("recarga")) uso.push("Só faz um disparo por ação, mesmo com ataques extras.");
    if (tem("pesada")) uso.push("É pesada: halflings, gnomos e outros Pequenos atacam com desvantagem.");
    if (item.resumo) uso.push(item.resumo);
    if (uso.length === 0) uso.push("Ataque corpo a corpo.");

    const origem = [
      `Para acertar: ${parcela(atributo)}${treinado ? ` e +${proficiencia} de proficiência` : ", sem proficiência nesta arma"}.`,
      arquearia ? "O estilo Arquearia soma 2 no acerto." : "",
      duelismo ? "O estilo Duelismo soma 2 no dano, com a arma em uma mão só." : "",
      deMonge ? "É arma de monge: vale o maior entre Força e Destreza, e o dado das artes marciais se for melhor." : "",
      !comAtributo
        ? "No dano deste ataque, o atributo não soma."
        : item.dano
          ? `No dano: ${parcela(atributo)}.`
          : "Não causa dano.",
      bonus ? `O +${bonus} mágico entra no acerto e no dano.` : "",
      tem("acuidade") ? "Tem acuidade: vale o maior entre Força e Destreza." : "",
    ];

    ataques.push({
      chave: `${item.chave}-${i}`,
      nome: nomeComBonus(item.nome, bonus),
      alvo,
      extra,
      acaoBonus,
      acerto: comSinal(mod(atributo) + (treinado ? proficiencia : 0) + extra.acerto),
      dano: item.dano ? somarNoDado(comDado(item.dano.dados), somaDoDano + duelismo) : "",
      tipoDeDano: item.dano ? nomeDoDano(item.dano.tipo) : "",
      duasMaos: item.dano?.versatil
        ? {
            dano: comSoma(comDado(item.dano.versatil)),
            aviso: maosOcupadas > 1 ? "Precisa da outra mão livre" : "",
          }
        : null,
      uso: uso.join(" "),
      origem: origem.filter(Boolean).join(" "),
    });
  });
  if (ataques.length === 0 || artesMarciais || ficha.desarmado) {
    const alvo = "ataque:desarmado";
    const atributo = artesMarciais ? maior : "forca";
    const doAjuste = somarAjustes(ajustes, alvo, "dano");
    const dado = artesMarciais ?? ficha.desarmado;
    ataques.push({
      chave: "desarmado",
      nome: "Golpe desarmado",
      alvo,
      acaoBonus: false,
      acerto: comSinal(mod(atributo) + proficiencia + somarAjustes(ajustes, alvo, "acerto")),
      dano: dado
        ? somarNoDado(dado, mod(atributo) + doAjuste)
        : String(Math.max(0, 1 + mod(atributo) + doAjuste)),
      tipoDeDano: nomeDoDano("concussao"),
      duasMaos: null,
      uso: artesMarciais
        ? "Depois de atacar com a ação, desarmado ou com arma de monge, você pode dar mais um golpe destes com a ação bônus."
        : "Soco, chute ou cabeçada. Para atacar com uma arma, use-a na aba Mochila.",
      origem: `Para acertar: ${parcela(atributo)} e +${proficiencia} de proficiência. No dano: ${artesMarciais ? `${artesMarciais} das artes marciais` : (dado ?? "1")} e ${parcela(atributo)}.`,
    });
  }

  // Perícias: todas, porque também se testa o que não foi treinado.
  const listaDePericias = Object.entries(pericias)
    .map(([chave, { nome, atributo }]) => {
      const especialista = ficha.especialistas.has(chave);
      const treinada = ficha.pericias.some((p) => p.chave === chave);
      const extra = treinada
        ? proficiencia * (especialista ? 2 : 1)
        : ficha.semTreino(atributo);
      return {
        chave,
        nome,
        atributo: nomeDoAtributo(atributo),
        treinada,
        bonus: mod(atributo) + extra + somarAjustes(ajustes, `pericia:${chave}`),
        origem: treinada
          ? `${parcela(atributo)} e +${extra} de ${especialista ? "especialização (proficiência em dobro)" : "proficiência"}.`
          : extra
            ? `${parcela(atributo)} e +${extra}, metade da proficiência.`
            : `${parcela(atributo)}. Sem proficiência.`,
      };
    })
    .sort((a, b) => a.nome.localeCompare(b.nome));
  const percepcao = listaDePericias.find((p) => p.chave === "percepcao")!.bonus;

  const { resistencias } = ficha;
  const daResistencia = magicos.filter(({ item }) => item.bonus!.resistencias);
  const somaDaResistencia = daResistencia.reduce((n, { item }) => n + item.bonus!.resistencias!, 0);
  const atributos = ATRIBUTOS.map(({ chave, nome }) => {
    const base = escolhas.atributos?.[chave] ?? 0;
    const daRaca = ficha.bonusDaRaca(chave);
    const dosNiveis = ficha.aumentoDosNiveis(chave);
    const semAjuste = base + daRaca + dosNiveis;
    const origens = [
      `${base} da criação`,
      ...(daRaca ? [`${daRaca} da raça`] : []),
      ...(dosNiveis ? [`${dosNiveis} ${ficha.nivel > 1 ? "dos níveis" : "do talento"}`] : []),
    ];
    const treinado = resistencias.includes(chave);
    const alvo = `atributo:${chave}`;
    const valor = ficha.atributos?.[chave] ?? 0;
    const fixo = escolhas.atributosDeItens?.[chave] ?? 0;
    return {
      chave,
      nome,
      valor,
      mod: mod(chave),
      origem: fixo === valor && fixo > 0
        ? `Valor ${fixo}, por causa de um item em uso. Sem ele, seria ${semAjuste}.`
        : origens.length > 1
          ? `Valor ${semAjuste}: ${juntar(origens)}.`
          : `Valor ${base}, definido na criação.`,
      resistencia:
        mod(chave) +
        (treinado ? proficiencia : 0) +
        somaDaResistencia +
        ficha.somaNasResistencias +
        somarAjustes(ajustes, alvo, "resistencia"),
      resistenciaTreinada: treinado,
      resistenciaDeItens: [
        ...(ficha.somaNasResistencias ? [`+${ficha.somaNasResistencias} da aura de proteção`] : []),
        ...daResistencia.map(({ item }) => `+${item.bonus!.resistencias} de ${item.nome}`),
        ...ajustesDe(ajustes, alvo, "resistencia").map((a) => `ajuste de ${comSinal(a.valor)}`),
      ].join(" e "),
    };
  });

  // Peso: só informa, nunca bloqueia.
  const semPeso: string[] = [];
  let pesoDosItens = 0;
  for (const guardado of itens) {
    const item = dadosDoItem(guardado, catalogo);
    if (item?.peso === undefined) semPeso.push(item?.nome ?? "item desconhecido");
    else pesoDosItens += item.peso * guardado.quantidade;
  }
  const moedas = Object.values(dinheiro ?? {}).reduce((soma, n) => soma + n, 0);

  return {
    peso: {
      itens: pesoDosItens,
      moedas: moedas * KG_POR_MOEDA,
      total: pesoDosItens + moedas * KG_POR_MOEDA,
      pelasRegras: (ficha.atributos?.forca ?? 0) * KG_POR_FORCA,
      maximo: Math.max(
        0,
        (ficha.atributos?.forca ?? 0) * KG_POR_FORCA + somarAjustes(ajustes, "carga"),
      ),
      semPeso,
    },
    sintonizados: itens.filter((i) => i.sintonizado).length,
    ca: {
      valor: ca + ajusteDaCa,
      origem: `${origemDaCa}.`,
      avisos,
    },
    iniciativa: {
      valor: ficha.iniciativa + somarAjustes(ajustes, "iniciativa"),
      origem: `${parcela("destreza")}${
        ficha.semTreino("destreza") ? ` e +${ficha.semTreino("destreza")}, metade da proficiência` : ""
      }${ficha.naIniciativa.map((i) => ` e ${comSinal(i.valor)} de ${i.origem}`).join("")}.`,
    },
    deslocamento: {
      valor: deslocamentoComExaustao(
        Math.max(
          0,
          (ficha.deslocamento ?? 0) + somaDosExtras - (pesoDemais ? 3 : 0) + somarAjustes(ajustes, "deslocamento"),
        ),
        ficha.exaustao,
      ),
      origem: `${nomeDaMedida(ficha.deslocamento ?? 0)} da raça${deslocamentosExtras
        .map((e) => ` e mais ${nomeDaMedida(e.metros)} de ${e.origem}`)
        .join("")}${pesoDemais ? `, menos 3 m pelo peso de ${armadura!.nome}` : ""}.${
        ficha.exaustao >= 5
          ? " Zero, pela exaustão."
          : ficha.exaustao >= 2
            ? " Metade, pela exaustão."
            : ""
      }`,
    },
    maosOcupadas,
    ataques,
    notaDosAtaques:
      duasArmas && !leves
        ? "Com estas duas armas não há ataque extra, porque ele exige duas armas leves corpo a corpo."
        : "",
    pericias: listaDePericias,
    percepcaoPassiva: 10 + percepcao + ficha.percepcaoPassiva + somarAjustes(ajustes, "percepcao-passiva"),
    atributos,
  };
}
