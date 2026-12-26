/**
 * Os números da ficha em uso: o que muda conforme o que está nas mãos e no corpo.
 * Cada número vem com a explicação de onde saiu.
 */
import type { Doc } from "../_generated/dataModel";
import { pericias } from "../dados/pericias";
import type { Atributos } from "./atributos";
import { categoriasDentroDe } from "./ficha";
import type { Catalogo, Escolhas, FichaMontada } from "./ficha";
import { ATRIBUTOS, comSinal, juntar, nomeDaMedida, nomeDoAtributo, nomeDoDano } from "./textos";

type ItemDoCatalogo = Catalogo["itens"][number];

/** O que a ficha guarda de cada item. */
export type ItemGuardado = Pick<
  Doc<"itensDoPersonagem">,
  "item" | "quantidade" | "emUso" | "naMao"
>;

export type TipoDeItem = "arma" | "armadura" | "escudo" | "outro";

export function tipoDoItem(item: Pick<ItemDoCatalogo, "dano" | "ca"> | undefined): TipoDeItem {
  if (item?.ca) return "bonus" in item.ca ? "escudo" : "armadura";
  return item?.dano ? "arma" : "outro";
}

/** Quantas mãos cada unidade ocupa. */
export function maosDoItem(
  item: Pick<ItemDoCatalogo, "dano" | "ca" | "propriedades"> | undefined,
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
    if (tipo === "outro" || tipos.has(tipo) || maos + maosDoItem(item) > 2) continue;
    usados.add(chave);
    tipos.add(tipo);
    maos += maosDoItem(item);
  }
  return usados;
}

export type Ataque = {
  chave: string;
  nome: string;
  acaoBonus: boolean;
  acerto: string;
  dano: string;
  tipoDeDano: string;
  duasMaos: { dano: string; aviso: string } | null;
  uso: string;
  origem: string;
};

export function numerosDaMesa(
  escolhas: Escolhas,
  ficha: FichaMontada,
  itens: ItemGuardado[],
  catalogo: Catalogo,
) {
  const { mod, proficiencia } = ficha;
  const emUso = itens
    .filter((i) => i.emUso)
    .flatMap((i) => {
      const item = catalogo.itens.find((x) => x.chave === i.item);
      return item ? [{ item, quantas: emUsoDe(i) }] : [];
    });
  const temProficiencia = (item: ItemDoCatalogo) =>
    ficha.proficiencias.some(
      (p) => p === item.chave || categoriasDentroDe(p, catalogo).includes(item.categoria),
    );
  const parcela = (atributo: keyof Atributos) => `${comSinal(mod(atributo))} de ${nomeDoAtributo(atributo)}`;

  // Classe de armadura
  const armadura = emUso.find(({ item }) => tipoDoItem(item) === "armadura")?.item;
  const escudo = emUso.find(({ item }) => tipoDoItem(item) === "escudo")?.item;
  const avisos: string[] = [];
  let ca: number;
  let origemDaCa: string;
  if (armadura?.ca && "base" in armadura.ca) {
    const maximo = armadura.ca.maximoDestreza ?? Infinity;
    const destreza = Math.min(mod("destreza"), maximo);
    ca = armadura.ca.base + destreza;
    origemDaCa =
      maximo === 0
        ? `${armadura.ca.base} de ${armadura.nome}, que não soma Destreza`
        : `${armadura.ca.base} de ${armadura.nome} e ${comSinal(destreza)} de Destreza${
            destreza < mod("destreza") ? ` (o máximo desta armadura é ${comSinal(maximo)})` : ""
          }`;
    if (!temProficiencia(armadura)) {
      avisos.push(
        `Sem proficiência em ${armadura.nome}: desvantagem em testes, resistências e ataques de Força e Destreza, e não dá para conjurar.`,
      );
    }
    if (armadura.atrapalhaFurtividade) avisos.push(`${armadura.nome} dá desvantagem em Furtividade.`);
    if (armadura.forcaMinima && (ficha.atributos?.forca ?? 0) < armadura.forcaMinima) {
      avisos.push(`${armadura.nome} pede Força ${armadura.forcaMinima}: o deslocamento cai 3 m.`);
    }
  } else {
    ca = 10 + mod("destreza");
    origemDaCa = `10 e ${parcela("destreza")}, sem armadura`;
    for (const parte of ficha.partes) {
      for (const efeito of parte.efeitos) {
        if (efeito.tipo !== "ca") continue;
        const valor = efeito.somar.reduce((soma, a) => soma + mod(a), efeito.base);
        if (valor <= ca) continue;
        ca = valor;
        origemDaCa = `${efeito.base}, ${juntar(efeito.somar.map(parcela))}, sem armadura (${parte.origem})`;
      }
    }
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
  const pesoDemais =
    !!armadura?.forcaMinima && (ficha.atributos?.forca ?? 0) < armadura.forcaMinima;

  // Mãos e ataques
  const maosOcupadas = emUso.reduce((n, { item, quantas }) => n + maosDoItem(item) * quantas, 0);
  const armas = emUso.filter(({ item }) => tipoDoItem(item) === "arma");
  const naMao = armas.flatMap(({ item, quantas }) => Array.from({ length: quantas }, () => item));
  const leves = naMao.every(
    (item) => item.propriedades?.includes("leve") && item.categoria.endsWith("-corpo"),
  );
  const duasArmas = naMao.length === 2;

  const ataques: Ataque[] = [];
  naMao.forEach((item, i) => {
    const segunda = i === 1;
    if (segunda && !leves && naMao[0].chave === item.chave) return; // seria repetido
    const acaoBonus = segunda && leves;
    const tem = (p: NonNullable<ItemDoCatalogo["propriedades"]>[number]) =>
      !!item.propriedades?.includes(p);
    const aDistancia = item.categoria.endsWith("-distancia");
    const atributo: keyof Atributos = tem("acuidade")
      ? mod("destreza") > mod("forca")
        ? "destreza"
        : "forca"
      : aDistancia
        ? "destreza"
        : "forca";
    const treinado = temProficiencia(item);
    const somaDoDano = acaoBonus ? Math.min(0, mod(atributo)) : mod(atributo);
    const comSoma = (dados: string) =>
      somaDoDano === 0 ? dados : `${dados} ${somaDoDano < 0 ? "−" : "+"} ${Math.abs(somaDoDano)}`;

    const uso: string[] = [];
    if (item.alcance) {
      const { normal, longo } = item.alcance;
      uso.push(
        `${tem("arremesso") && !aDistancia ? "Também dá para arremessar. " : ""}Alcance de ${nomeDaMedida(normal)}. Até ${nomeDaMedida(longo)}, você ataca com desvantagem.`,
      );
    }
    if (tem("alcance")) uso.push("Alcança 1,5 m a mais que as outras armas.");
    if (tem("municao")) uso.push("Gasta uma munição por ataque.");
    if (tem("recarga")) uso.push("Só faz um disparo por ação, mesmo com ataques extras.");
    if (tem("pesada")) uso.push("É pesada: halflings, gnomos e outros Pequenos atacam com desvantagem.");
    if (item.resumo) uso.push(item.resumo);
    if (uso.length === 0) uso.push("Ataque corpo a corpo.");

    const origem = [
      `Para acertar: ${parcela(atributo)}${treinado ? ` e +${proficiencia} de proficiência` : ", sem proficiência nesta arma"}.`,
      acaoBonus
        ? "No dano deste ataque, o atributo não soma."
        : `No dano: ${parcela(atributo)}.`,
      tem("acuidade") ? "Tem acuidade: vale o maior entre Força e Destreza." : "",
    ];

    ataques.push({
      chave: `${item.chave}-${i}`,
      nome: item.nome,
      acaoBonus,
      acerto: comSinal(mod(atributo) + (treinado ? proficiencia : 0)),
      dano: comSoma(item.dano!.dados),
      tipoDeDano: nomeDoDano(item.dano!.tipo),
      duasMaos: item.dano!.versatil
        ? {
            dano: comSoma(item.dano!.versatil),
            aviso: maosOcupadas > 1 ? "Precisa da outra mão livre" : "",
          }
        : null,
      uso: uso.join(" "),
      origem: origem.filter(Boolean).join(" "),
    });
  });
  if (ataques.length === 0) {
    ataques.push({
      chave: "desarmado",
      nome: "Golpe desarmado",
      acaoBonus: false,
      acerto: comSinal(mod("forca") + proficiencia),
      dano: String(Math.max(0, 1 + mod("forca"))),
      tipoDeDano: nomeDoDano("concussao"),
      duasMaos: null,
      uso: "Soco, chute ou cabeçada. Para atacar com uma arma, use-a na aba Mochila.",
      origem: `Para acertar: ${parcela("forca")} e +${proficiencia} de proficiência. No dano: 1 e ${parcela("forca")}.`,
    });
  }

  // Perícias: todas, porque também se testa o que não foi treinado.
  const listaDePericias = Object.entries(pericias)
    .map(([chave, { nome, atributo }]) => {
      const especialista = ficha.especialistas.has(chave);
      const treinada = ficha.pericias.some((p) => p.chave === chave);
      const extra = treinada ? proficiencia * (especialista ? 2 : 1) : 0;
      return {
        chave,
        nome,
        atributo: nomeDoAtributo(atributo),
        treinada,
        bonus: mod(atributo) + extra,
        origem: treinada
          ? `${parcela(atributo)} e +${extra} de ${especialista ? "especialização (proficiência em dobro)" : "proficiência"}.`
          : `${parcela(atributo)}. Sem proficiência.`,
      };
    })
    .sort((a, b) => a.nome.localeCompare(b.nome));
  const percepcao = listaDePericias.find((p) => p.chave === "percepcao")!.bonus;

  const resistencias = ficha.classe?.resistencias ?? [];
  const atributos = ATRIBUTOS.map(({ chave, nome }) => {
    const base = escolhas.atributos?.[chave] ?? 0;
    const daRaca = ficha.bonusDaRaca(chave);
    const treinado = resistencias.includes(chave);
    return {
      chave,
      nome,
      valor: base + daRaca,
      mod: mod(chave),
      origem: daRaca
        ? `Valor ${base + daRaca}: ${base} da criação e ${daRaca} da raça.`
        : `Valor ${base}, definido na criação.`,
      resistencia: mod(chave) + (treinado ? proficiencia : 0),
      resistenciaTreinada: treinado,
    };
  });

  return {
    ca: { valor: ca, origem: `${origemDaCa}.`, avisos },
    iniciativa: { valor: mod("destreza"), origem: `${parcela("destreza")}.` },
    deslocamento: {
      valor: (ficha.deslocamento ?? 0) - (pesoDemais ? 3 : 0),
      origem: `${nomeDaMedida(ficha.deslocamento ?? 0)} da raça${pesoDemais ? `, menos 3 m pelo peso de ${armadura!.nome}` : ""}.`,
    },
    maosOcupadas,
    ataques,
    notaDosAtaques:
      duasArmas && !leves
        ? "Com estas duas armas não há ataque extra, porque ele exige duas armas leves corpo a corpo."
        : "",
    pericias: listaDePericias,
    percepcaoPassiva: 10 + percepcao,
    atributos,
  };
}
