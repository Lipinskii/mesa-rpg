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
  bardo: "Bardo",
  bruxo: "Bruxo",
  clerigo: "Clérigo",
  druida: "Druida",
  feiticeiro: "Feiticeiro",
  guardiao: "Guardião",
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
  if (!conjura || !magia.classes.includes(ficha.classe!.chave)) {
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
    const classe = ficha.classe!.chave;
    const daClasse = ficha.escolhas.filter((e) => e.tipo === "truque" && e.classe === classe);
    const total = daClasse.reduce((n, e) => n + e.quantas, 0);
    const fontes = [ficha.classe!.nome, ficha.subclasse?.nome];
    const tenho = minhas.filter(
      (m) =>
        fontes.includes(m.fonte) &&
        !m.foraDasRegras &&
        catalogo.magias.some((x) => x.chave === m.magia && x.circulo === 0),
    ).length;
    if (tenho >= total) return `Você já tem os ${total} truques da sua classe neste nível.`;
  }
  return "";
}

/** Só as magias que a classe prepara a cada dia precisam estar marcadas. */
export const pedePreparo = (guardada: MagiaGuardada, magia: Magia | undefined) =>
  !!magia && magia.circulo > 0 && guardada.preparada !== "sempre";

export const ehFoco = (item: { chave: string; categoria: string } | undefined, catalogo: Catalogo) =>
  !!item &&
  item.chave !== "simbolo-sagrado" &&
  categoriasDentroDe("focos", catalogo).includes(item.categoria);

/** Material sem preço pede foco ou bolsa. Material com preço e magia de item não bloqueiam. */
export const precisaDeFoco = (guardada: MagiaGuardada, magia: Magia | undefined) =>
  !!magia?.componentes.material &&
  !magia.componentes.precoDoMaterial &&
  guardada.fonte !== FONTE_DE_ITEM;

/** Com qual atributo se conjura: o da classe, ou o da lista de onde veio a magia. */
export function atributoDaMagia(
  guardada: MagiaGuardada,
  magia: Magia,
  ficha: FichaMontada,
): keyof Atributos {
  const daClasse = ficha.conjuracao?.atributo;
  const escolha = ficha.escolhas.find(
    (e) => e.tipo === "truque" && e.origem === guardada.fonte && e.validas.includes(magia.chave),
  );
  if (escolha?.classe) return ATRIBUTO_DA_LISTA[escolha.classe];
  if (daClasse && (magia.classes.includes(ficha.classe!.chave) || guardada.preparada !== "sempre")) {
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
    const { ajustes } = ficha;
    const acerto =
      ficha.mod(atributo) +
      ficha.proficiencia +
      somarAjustes(ajustes, `cd:${atributo}`, "acerto") +
      somarAjustes(ajustes, alvo, "acerto");
    return [
      {
        chave: `magia-${magia.chave}-${guardada.fonte}`,
        nome: magia.nome,
        alvo,
        acaoBonus: false,
        acerto: comSinal(acerto),
        dano: somarNoDado(dano.dados, somarAjustes(ajustes, alvo, "dano")),
        tipoDeDano: nomeDoDano(magia.ataque.tipo),
        duasMaos: null,
        uso: magia.resumo,
        origem: `Truque de ${guardada.fonte}. Para acertar: ${comSinal(ficha.mod(atributo))} de ${nomeDoAtributo(atributo)} e +${ficha.proficiencia} de proficiência. O atributo não soma no dano.${explicarAjustes(ajustes, `cd:${atributo}`, "acerto")}`,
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
