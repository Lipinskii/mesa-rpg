/** Lê o que foi cadastrado pela tela. Aqui não há nada que a tela possa chamar. */
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { habilidadesDe, itensDe, magiasDe } from "./linhasDaFicha";
import type { Catalogo } from "./regras/ficha";
import { chavesCitadas, chavesProprias } from "./regras/conteudo";

const TABELAS = ["racas", "classes", "subclasses", "habilidades", "antecedentes", "itens", "magias", "talentos"] as const;
type Tabela = (typeof TABELAS)[number];
const MAXIMO = 600;

/** A chave "mestre-<id>" já diz qual é a linha, em qualquer campanha. */
export async function lerPropria<T extends Tabela>(
  ctx: QueryCtx, tabela: T, chave: string,
): Promise<Doc<T> | undefined> {
  if (chavesProprias(chave)[0] !== chave) return undefined;
  const id = ctx.db.normalizeId(tabela as Tabela, chave.slice(chave.indexOf("-") + 1));
  const linha = id && (await ctx.db.get(id));
  return linha?.chave === chave ? (linha as unknown as Doc<T>) : undefined;
}

/** As linhas destas chaves e o que elas citam, como as habilidades de uma raça. */
export async function lerProprias(ctx: QueryCtx, chaves: string[]): Promise<Partial<Catalogo>> {
  const achadas: Partial<Record<Tabela, unknown[]>> = {};
  const vistas = new Set<string>();
  const fila = [...chaves];
  while (fila.length > 0 && vistas.size < MAXIMO) {
    const chave = fila.pop()!;
    if (vistas.has(chave)) continue;
    vistas.add(chave);
    for (const tabela of TABELAS) {
      const linha = await lerPropria(ctx, tabela, chave);
      if (!linha) continue;
      (achadas[tabela] ??= []).push(linha);
      // A magia cita as classes que a aprendem, e isso não é preciso para usá-la.
      if (tabela !== "magias") fila.push(...chavesCitadas(linha));
      break;
    }
  }
  return achadas as Partial<Catalogo>;
}

/** As chaves do que foi cadastrado pela tela e esta ficha usa. */
export async function chavesDaFicha(ctx: QueryCtx, p: Doc<"personagens">): Promise<string[]> {
  const { raca, classe, antecedente, respostas, equipamento, habilidadesRemovidas } = p;
  return chavesProprias([
    raca, classe, antecedente, respostas, equipamento, habilidadesRemovidas,
    (await itensDe(ctx, p._id)).map((i) => i.item),
    (await magiasDe(ctx, p._id)).map((m) => m.magia),
    (await habilidadesDe(ctx, p._id)).map((h) => h.habilidade),
  ]);
}

/** Para o jogador, o escondido que ele já usa aparece na ficha, mas não é oferecido de novo. */
export function foraDasListas(partes: Partial<Catalogo>): Partial<Catalogo> {
  return Object.fromEntries(
    Object.entries(partes).map(([tabela, linhas]) => [
      tabela,
      (linhas as { soDoMestre?: boolean }[]).map((l) => (l.soDoMestre ? { ...l, arquivado: true } : l)),
    ]),
  ) as Partial<Catalogo>;
}

export async function ehMestreDa(ctx: QueryCtx, campanhaId: Id<"campanhas"> | undefined, usuarioId: Id<"users">) {
  const campanha = campanhaId && (await ctx.db.get("campanhas", campanhaId));
  return campanha?.mestreId === usuarioId;
}
