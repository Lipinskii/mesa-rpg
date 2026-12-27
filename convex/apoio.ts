/** O que várias funções da ficha usam. Aqui não há nada que a tela possa chamar. */
import { ConvexError } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { catalogoDoPersonagem } from "./catalogo";
import { exigirPersonagem, exigirUsuario } from "./permissoes";
import { montarFicha } from "./regras/ficha";

const UM_MINUTO = 60 * 1000;

/** A ficha concluída, para o dono ou para o mestre. */
export async function exigirPronta(ctx: QueryCtx, id: string): Promise<Doc<"personagens">> {
  const personagem = await exigirPersonagem(ctx, id);
  if (personagem.estado !== "pronto") {
    throw new ConvexError("Conclua a criação da ficha primeiro.");
  }
  return personagem;
}

/** Os itens da ficha, sem os que acabaram de ser removidos. */
export async function itensDe(ctx: QueryCtx, personagemId: Id<"personagens">) {
  const todos = await ctx.db
    .query("itensDoPersonagem")
    .withIndex("por_personagem", (q) => q.eq("personagemId", personagemId))
    .take(1000);
  return todos.filter((item) => !item.removidoEm);
}

/** As magias da ficha, sem as que acabaram de ser removidas. */
export async function magiasDe(ctx: QueryCtx, personagemId: Id<"personagens">) {
  const todas = await ctx.db
    .query("magiasDoPersonagem")
    .withIndex("por_personagem", (q) => q.eq("personagemId", personagemId))
    .take(500);
  return todas.filter((magia) => !magia.removidoEm);
}

/** As habilidades adicionadas depois da criação. */
export async function habilidadesDe(ctx: QueryCtx, personagemId: Id<"personagens">) {
  const todas = await ctx.db
    .query("habilidadesDoPersonagem")
    .withIndex("por_personagem", (q) => q.eq("personagemId", personagemId))
    .take(500);
  return todas.filter((habilidade) => !habilidade.removidoEm);
}

/** Quantas remoções seguidas dá para desfazer. */
export const DESFAZER_ATE = 10;

/**
 * Anota o que o mestre mudou. Toques seguidos no − ou no + viram uma linha só,
 * mas uma cura depois de um dano fica em outra linha.
 */
export async function anotarMudanca(
  ctx: MutationCtx,
  personagem: Doc<"personagens">,
  campo: string,
  de: string,
  para: string,
) {
  if (de === para) return;
  const usuarioId = await exigirUsuario(ctx);
  if (usuarioId === personagem.donoId) return;

  const ultima = await ctx.db
    .query("mudancasDoMestre")
    .withIndex("por_personagem", (q) => q.eq("personagemId", personagem._id))
    .order("desc")
    .first();
  const agora = Date.now();
  const seguida =
    ultima?.campo === campo && ultima.para === de && agora - ultima.quando < UM_MINUTO;
  const mesmoSentido =
    seguida && (Number(ultima.para) - Number(ultima.de)) * (Number(para) - Number(de)) > 0;
  if (mesmoSentido) {
    await ctx.db.patch("mudancasDoMestre", ultima._id, { para, quando: agora });
    return;
  }
  await ctx.db.insert("mudancasDoMestre", {
    personagemId: personagem._id,
    campo,
    de,
    para,
    quando: agora,
  });
}

/** O PV máximo não fica guardado: sai sempre da raça, da classe e dos atributos. */
export async function pvMaximoDe(
  ctx: QueryCtx,
  personagem: Doc<"personagens">,
): Promise<number> {
  return montarFicha(personagem, await catalogoDoPersonagem(ctx, personagem)).pv ?? 1;
}
