/** Ajustes manuais: do jogador ou do mestre, em qualquer número calculado. */
import { ConvexError, v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import { anotarMudanca, exigirPronta, habilidadesDe, itensDe } from "./apoio";
import { catalogoDoPersonagem } from "./catalogo";
import { vAjuste } from "./dados/personagem";
import {
  MAXIMO_DE_AJUSTES,
  PASSO_DO_DESLOCAMENTO,
  escreverAjuste,
  nomeDoAlvo,
  ondesDoAlvo,
} from "./regras/ajustes";
import { montarFicha } from "./regras/ficha";
import { usosNoNivel } from "./regras/habilidades";
import { ATRIBUTOS, nomeDoAtributo } from "./regras/textos";

type Personagem = Doc<"personagens">;

/** O nome do número, para o histórico. Recusa o que a ficha não tem. */
async function exigirAlvo(ctx: QueryCtx, personagem: Personagem, alvo: string): Promise<string> {
  const direto = nomeDoAlvo(alvo);
  const [tipo, chave = ""] = alvo.split(":");
  if (direto && tipo !== "limite-de-preparadas") return direto;

  const catalogo = await catalogoDoPersonagem(ctx, personagem);
  if (tipo === "ataque" && chave === "desarmado") return "Golpe desarmado";
  if (tipo === "cd" && ATRIBUTOS.some((a) => a.chave === chave)) {
    return `Magias com ${nomeDoAtributo(chave)}`;
  }
  if (tipo === "arma") {
    const item = (await itensDe(ctx, personagem._id)).find((i) => i._id === chave);
    const dados = item?.proprio ?? (item && (await catalogo.lerItem(item.item)));
    if (dados?.categoria.startsWith("armas-")) return dados.nome;
  }
  if (tipo === "magia") {
    const linhas = await ctx.db
      .query("magiasDoPersonagem")
      .withIndex("por_personagem", (q) => q.eq("personagemId", personagem._id))
      .take(500);
    const tem = linhas.some((m) => m.magia === chave && !m.removidoEm);
    const magia = tem ? await catalogo.lerMagia(chave) : undefined;
    if (magia?.ataque) return magia.nome;
  }
  const ficha = montarFicha(personagem, catalogo);
  const { conjuracao, partes } = ficha;
  if (alvo === "limite-de-preparadas" && conjuracao?.prepara) return direto;
  if (tipo === "espaco" && conjuracao && conjuracao.espacos[Number(chave) - 1] !== undefined) {
    return `Espaços do ${chave}º círculo`;
  }
  if (tipo === "habilidade" || tipo === "propria") {
    const linhas = await habilidadesDe(ctx, personagem._id);
    const propria = linhas.find((h) => tipo === "propria" && h._id === chave)?.propria;
    if (propria?.usos) return `Usos de ${propria.nome}`;
    const tem =
      linhas.some((h) => h.habilidade === chave) ||
      partes.some((parte) =>
        parte.efeitos.some((e) => e.tipo === "habilidade" && e.habilidade === chave),
      );
    const dados = tipo === "habilidade" && tem ? await catalogo.lerHabilidade(chave) : undefined;
    if (dados && usosNoNivel(dados, ficha)) return `Usos de ${dados.nome}`;
  }
  throw new ConvexError("Este número não aceita ajuste.");
}

/** Os ajustes de armas e habilidades que já saíram de vez não ocupam lugar. */
async function semOrfaos(ctx: QueryCtx, personagem: Personagem) {
  const lista = [];
  for (const ajuste of personagem.ajustes ?? []) {
    const [tipo, id] = ajuste.alvo.split(":");
    const tabela =
      tipo === "arma" ? "itensDoPersonagem" : tipo === "propria" ? "habilidadesDoPersonagem" : null;
    if (tabela) {
      const certo = ctx.db.normalizeId(tabela, id);
      if (!certo || !(await ctx.db.get(tabela, certo))) continue;
    }
    lista.push(ajuste);
  }
  return lista;
}

export const adicionar = mutation({
  args: {
    personagemId: v.id("personagens"),
    alvo: v.string(),
    valor: v.number(),
    motivo: v.string(),
    onde: vAjuste.fields.onde,
  },
  handler: async (ctx, { personagemId, alvo, valor, onde, ...args }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const nome = await exigirAlvo(ctx, personagem, alvo);
    const passo = alvo === "deslocamento" ? PASSO_DO_DESLOCAMENTO : 1;
    if (valor === 0) throw new ConvexError("O ajuste não pode ser zero.");
    if (!Number.isInteger(valor / passo) || Math.abs(valor) > 99) {
      throw new ConvexError("O ajuste vai até 99, para mais ou para menos.");
    }
    const motivo = args.motivo.trim();
    if (!motivo) throw new ConvexError("Escreva o motivo, para lembrar depois.");
    if (motivo.length > 80) throw new ConvexError("O motivo pode ter até 80 letras.");
    const ondes = ondesDoAlvo(alvo);
    if (ondes.length > 0 ? !onde || !ondes.includes(onde) : onde !== undefined) {
      throw new ConvexError("Escolha onde somar o ajuste.");
    }
    const ajustes = await semOrfaos(ctx, personagem);
    if (ajustes.length >= MAXIMO_DE_AJUSTES) {
      throw new ConvexError("São ajustes demais. Remova algum antes.");
    }
    const agora = Date.now();
    const maior = Math.max(0, ...ajustes.map((a) => Number(a.id)));
    const novo = { id: String(Math.max(agora, maior + 1)), alvo, valor, motivo, onde };
    await ctx.db.patch("personagens", personagem._id, {
      ajustes: [...ajustes, novo],
      descanso: undefined, // a ficha mudou: o descanso não se desfaz mais
    });
    await anotarMudanca(ctx, personagem, nome, "", `ajuste de ${escreverAjuste(novo)}`);
  },
});

export const remover = mutation({
  args: { personagemId: v.id("personagens"), id: v.string() },
  handler: async (ctx, { personagemId, id }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const ajuste = personagem.ajustes?.find((a) => a.id === id);
    if (!ajuste) return; // segundo toque
    await ctx.db.patch("personagens", personagem._id, {
      ajustes: personagem.ajustes!.filter((a) => a.id !== id),
      descanso: undefined,
    });
    // O número pode ter saído da ficha; aí o histórico diz só o que foi removido.
    const nome = await exigirAlvo(ctx, personagem, ajuste.alvo).catch(() => "Ajuste");
    await anotarMudanca(ctx, personagem, nome, "", `sem o ajuste de ${escreverAjuste(ajuste)}`);
  },
});
