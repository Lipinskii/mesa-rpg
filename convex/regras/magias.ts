/** O que muda nas magias quando a ficha está em uso. */
import type { Doc } from "../_generated/dataModel";
import { explicarAjustes, somarAjustes } from "./ajustes";
import type { Atributos } from "./atributos";
import { ATRIBUTO_DA_LISTA, categoriasDentroDe } from "./ficha";
import type { Catalogo, FichaMontada } from "./ficha";
import type { Ataque } from "./mesa";
import { comSinal, juntar, nomeDoAtributo, nomeDoDano, somarNoDado } from "./textos";

type Magia = Catalogo["magias"][number];
type MagiaGuardada = Pick<Doc<"magiasDoPersonagem">, "magia" | "fonte" | "preparada" | "propria">;

/** As fontes que o jogador escolhe ao adicionar algo fora da classe e da raça. */
export const FONTES = ["Classe", "Raça", "Talento", "Item mágico", "Outra"];
export const FONTE_DE_ITEM = "Item mágico";

/** Listas de classes que ainda não estão no catálogo, mas aparecem nas magias. */
const NOMES_DAS_LISTAS: Record<string, string> = {
  artifice: "Artífice",
  bardo: "Bardo",
  bruxo: "Bruxo",
  clerigo: "Clérigo",
  druida: "Druida",
  feiticeiro: "Feiticeiro",
  patrulheiro: "Patrulheiro",
  mago: "Mago",
  paladino: "Paladino",
};

/** Vazio quando a magia é da classe e cabe nos espaços e nos truques do nível. */
export function motivoDaMagia(
  magia: Magia,
  ficha: FichaMontada,
  catalogo: Catalogo,
  minhas: (MagiaGuardada & { foraDasRegras?: string })[] = [],
): string {
  const conjura = !!ficha.conjuracao;
  const { conjuracao } = ficha;
  if (
    !conjura ||
    (!magia.classes.includes(conjuracao!.daLista) && !conjuracao!.listaExtra.includes(magia.chave))
  ) {
    const nomes = magia.classes.map(
      (c) => catalogo.classes.find((x) => x.chave === c)?.nome ?? NOMES_DAS_LISTAS[c] ?? c,
    );
    return `Fora da sua classe: é de ${juntar(nomes)}.`;
  }
  const maximo = ficha.conjuracao!.espacos.length;
  if (magia.circulo > maximo) {
    return `É do ${magia.circulo}º círculo. No seu nível, você conjura até o ${maximo}º.`;
  }
  if (magia.circulo === 0) {
    const daClasse = ficha.escolhas.filter(
      (e) => e.tipo === "truque" && e.classe === conjuracao!.daLista && e.etapaDeOrigem === "classe",
    );
    const escolhidos = daClasse.flatMap((e) => e.validas);
    const total = daClasse.reduce((n, e) => n + e.quantas, 0);
    const fontes = [ficha.classe!.nome, ficha.subclasse?.nome];
    const tenho = minhas.filter(
      (m) =>
        fontes.includes(m.fonte) &&
        !m.foraDasRegras &&
        // Os que vêm prontos, ou de outra lista, não ocupam o lugar dos truques da classe.
        (escolhidos.includes(m.magia) ||
          !ficha.magias.some((x) => x.magia === m.magia && x.fonte === m.fonte)) &&
        catalogo.magias.some((x) => x.chave === m.magia && x.circulo === 0),
    ).length;
    if (tenho >= total) return `Você já tem os ${total} truques da sua classe neste nível.`;
  } else if (!conjuracao!.prepara) {
    const total = conjuracao!.totalConhecidas;
    const tenho = minhas.filter(
      (m) =>
        m.fonte === conjuracao!.fonte &&
        !m.foraDasRegras &&
        !conjuracao!.sempre.includes(m.magia) &&
        !recursoDaMagia(m, ficha) &&
        !soComoRitual(m, ficha) &&
        (conjuracao!.noGrimorio.includes(m.magia) ||
          catalogo.magias.some((x) => x.chave === m.magia && x.circulo > 0)),
    ).length;
    if (tenho >= total) return `Você já conhece as ${total} magias da sua classe neste nível.`;
  }
  return "";
}

/** A habilidade que conta os usos de uma magia que não gasta espaço. */
export const recursoDaMagia = (guardada: Pick<MagiaGuardada, "magia" | "fonte">, ficha: FichaMontada) =>
  ficha.magias.find((m) => m.magia === guardada.magia && m.fonte === guardada.fonte)?.recurso;

/** Quantos usos do recurso a magia gasta, como 2 pontos de chi. */
export const custoDaMagia = (guardada: Pick<MagiaGuardada, "magia" | "fonte">, ficha: FichaMontada) =>
  ficha.magias.find((m) => m.magia === guardada.magia && m.fonte === guardada.fonte)?.custo ?? 1;

/** Pagando mais, em que círculos a magia também sai. */
export const custosMaioresDa = (guardada: Pick<MagiaGuardada, "magia" | "fonte">, ficha: FichaMontada) =>
  ficha.magias.find((m) => m.magia === guardada.magia && m.fonte === guardada.fonte)?.custosMaiores ??
  [];

/** Os rituais do Livro das Sombras não saem gastando espaço. */
export const soComoRitual = (guardada: Pick<MagiaGuardada, "magia" | "fonte">, ficha: FichaMontada) =>
  ficha.magias.some((m) => m.soRitual && m.magia === guardada.magia && m.fonte === guardada.fonte);

/** O mago só prepara o que está no grimório. As outras classes, a lista inteira. */
export const listaParaPreparar = (
  { lista, grimorio }: NonNullable<FichaMontada["conjuracao"]>,
  guardadas: Pick<MagiaGuardada, "magia" | "preparada">[],
) =>
  grimorio
    ? lista.filter((m) => guardadas.some((g) => g.magia === m.chave && g.preparada !== "sempre"))
    : lista;

/** Só as magias que a classe prepara a cada dia precisam estar marcadas. */
export const pedePreparo = (
  guardada: MagiaGuardada,
  magia: Magia | undefined,
  ficha: FichaMontada,
) =>
  !!magia &&
  magia.circulo > 0 &&
  guardada.preparada !== "sempre" &&
  !ficha.conjuracao?.sempre.includes(magia.chave);

/** Cada classe usa um tipo de foco, e a bolsa de componentes serve para todas. */
export const ehFoco = (
  item: { chave: string; categoria: string } | undefined,
  catalogo: Catalogo,
  ficha: FichaMontada,
) =>
  !!item &&
  (item.chave === "bolsa-de-componentes" ||
    (!!ficha.conjuracao?.foco &&
      categoriasDentroDe(ficha.conjuracao.foco, catalogo).includes(item.categoria)));

/** Material sem preço pede foco ou bolsa. Material com preço e magia de item não bloqueiam. */
export const precisaDeFoco = (
  guardada: MagiaGuardada,
  magia: Magia | undefined,
  ficha: FichaMontada,
) =>
  !!magia?.componentes.material &&
  !ficha.magias.some(
    (m) => m.semMaterial && m.magia === guardada.magia && m.fonte === guardada.fonte,
  ) &&
  !magia.componentes.precoDoMaterial &&
  guardada.fonte !== FONTE_DE_ITEM;

/** Com qual atributo se conjura: o da classe, ou o da lista de onde veio a magia. */
export function atributoDaMagia(
  guardada: MagiaGuardada,
  magia: Magia,
  ficha: FichaMontada,
): keyof Atributos {
  const daClasse = ficha.conjuracao?.atributo;
  const fixo = ficha.magias.find((m) => m.magia === magia.chave && m.fonte === guardada.fonte);
  if (fixo?.atributo) return fixo.atributo;
  // O que veio da própria classe usa o atributo dela, mesmo sendo de outra lista.
  if (daClasse && [ficha.classe?.nome, ficha.subclasse?.nome].includes(guardada.fonte)) {
    return daClasse;
  }
  const escolha = ficha.escolhas.find(
    (e) => (e.tipo === "truque" || e.tipo === "magia") && e.origem === guardada.fonte && e.validas.includes(magia.chave),
  );
  if (escolha?.classe) return ATRIBUTO_DA_LISTA[escolha.classe];
  if (daClasse && (magia.classes.includes(ficha.conjuracao!.daLista) || guardada.preparada !== "sempre")) {
    return daClasse;
  }
  return daClasse ?? ATRIBUTO_DA_LISTA[magia.classes[0]] ?? "inteligencia";
}

/** Truques que atacam, para ficarem junto dos ataques com armas. */
export function ataquesDeMagia(
  guardadas: MagiaGuardada[],
  ficha: FichaMontada,
  catalogo: Catalogo,
): Ataque[] {
  return guardadas.flatMap((guardada) => {
    const magia = catalogo.magias.find((m) => m.chave === guardada.magia);
    if (!magia?.ataque) return [];
    const atributo = atributoDaMagia(guardada, magia, ficha);
    const dano = magia.ataque.dano.filter((d) => d.nivel <= ficha.nivel).at(-1)!;
    const alvo = `magia:${magia.chave}`;
    const agonizante =
      magia.chave === "rajada-mistica" &&
      ficha.partes.some((p) =>
        p.efeitos.some((e) => e.tipo === "habilidade" && e.habilidade === "rajada-agonizante"),
      ) &&
      !ficha.removidas.includes("rajada-agonizante");
    const daClasse = [ficha.classe?.nome, ficha.subclasse?.nome].includes(guardada.fonte);
    const somam = ficha.partes.flatMap((p) =>
      p.efeitos.flatMap((e) =>
        e.tipo === "danoDeTruque" &&
        daClasse &&
        magia.classes.includes(e.lista) &&
        !ficha.removidas.includes(e.habilidade)
          ? [e.atributo]
          : [],
      ),
    );
    const doAtributo = somam.reduce((n, a) => n + ficha.mod(a), 0);
    const { ajustes } = ficha;
    const acerto =
      ficha.mod(atributo) +
      ficha.proficiencia +
      somarAjustes(ajustes, `cd:${atributo}`, "acerto") +
      somarAjustes(ajustes, alvo, "acerto");
    const { resiste } = magia.ataque;
    const cd = ficha.cds.find((c) => c.atributo === atributo)?.cd ?? 8 + ficha.proficiencia + ficha.mod(atributo);
    const comoAcerta = resiste
      ? `O alvo resiste com ${nomeDoAtributo(resiste)}, contra a sua CD ${cd}.`
      : `Para acertar: ${comSinal(ficha.mod(atributo))} de ${nomeDoAtributo(atributo)} e +${ficha.proficiencia} de proficiência.`;
    return [
      {
        chave: `magia-${magia.chave}-${guardada.fonte}`,
        nome: magia.nome,
        alvo,
        acaoBonus: false,
        resiste: resiste && nomeDoAtributo(resiste),
        acerto: resiste ? `CD ${cd}` : comSinal(acerto),
        dano: somarNoDado(
          dano.dados,
          somarAjustes(ajustes, alvo, "dano") + (agonizante ? ficha.mod(atributo) : 0) + doAtributo,
        ),
        tipoDeDano: nomeDoDano(magia.ataque.tipo),
        duasMaos: null,
        uso: magia.resumo,
        origem: `Truque de ${guardada.fonte}. ${comoAcerta} ${agonizante ? "Rajada agonizante soma o Carisma no dano de cada raio." : somam.length > 0 ? `No dano: ${comSinal(doAtributo)} de ${juntar(somam.map(nomeDoAtributo))}.` : "O atributo não soma no dano."}${resiste ? "" : explicarAjustes(ajustes, `cd:${atributo}`, "acerto")}`,
      },
    ];
  });
}

/** Quem sabe Bordão místico vê, no próprio bordão, como ele fica com a magia. */
export function comBordaoMistico(
  ataques: Ataque[],
  guardadas: MagiaGuardada[],
  ficha: FichaMontada,
  catalogo: Catalogo,
): Ataque[] {
  const guardada = guardadas.find((g) => g.magia === "bordao-mistico");
  const magia = catalogo.magias.find((m) => m.chave === "bordao-mistico");
  if (!guardada || !magia) return ataques;
  const atributo = atributoDaMagia(guardada, magia, ficha);
  const mod = ficha.mod(atributo);
  return ataques.map((ataque) =>
    /^(bordao|clava)-\d$/.test(ataque.chave) && !ataque.acaoBonus
      ? {
          ...ataque,
          uso: `${ataque.uso} Com Bordão místico ativo, usa ${nomeDoAtributo(atributo)}: ${comSinal(mod + ficha.proficiencia + (ataque.extra?.acerto ?? 0))} para acertar e ${somarNoDado("1d8", mod + (ataque.extra?.dano ?? 0))} de dano.`,
        }
      : ataque,
  );
}
