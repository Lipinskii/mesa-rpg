/** O que se cadastra pela tela: o conteúdo de cada campanha e o dos livros, que vale para todas. */
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { lerPropria } from "./apoioDoConteudo";
import { linhaOriginal } from "./catalogo";
import { vConteudo, vHabilidadeEscrita, vTipoDeConteudo } from "./dados/conteudo";
import type { TipoDeConteudo } from "./dados/conteudo";
import { exigirQuemCadastra } from "./permissoes";
import { ESTA, chavesProprias, ehProvisoria, problemaDoConteudo, trocarChaves } from "./regras/conteudo";

const MAXIMO_POR_TIPO = 500;
const NOS_LIVROS = "Livros";

type Linha = Doc<TipoDeConteudo>;
type Dona = Id<"campanhas"> | undefined;
const prefixo = (campanhaId: Dona) => (campanhaId ? "mestre" : "catalogo");
/** As que vieram com o app têm chaves com nome, como "ladino". */
const veioComOApp = (linha: { chave: string }) => chavesProprias(linha.chave)[0] !== linha.chave;

async function acharLinha(ctx: QueryCtx, tipo: TipoDeConteudo, idRecebido: string): Promise<Linha> {
  const id = ctx.db.normalizeId(tipo, idRecebido);
  const linha = id && (await ctx.db.get(id));
  if (!linha) throw new ConvexError("Este cadastro não existe mais.");
  return linha;
}

/** As habilidades escritas junto com esta linha. */
async function habilidadesDaLinha(ctx: QueryCtx, linha: Linha) {
  const achadas: Doc<"habilidades">[] = [];
  if (linha.chave === "") return achadas;
  for (const chave of chavesProprias(linha)) {
    const h = await lerPropria(ctx, "habilidades", chave);
    if (h?.dona === linha.chave && h.campanhaId === linha.campanhaId) achadas.push(h);
  }
  return achadas;
}

/** Ninguém cita o que é de outra campanha, nem põe nos livros algo de uma só. */
async function conferirCitadas(ctx: QueryCtx, dados: unknown, campanhaId: Dona) {
  for (const chave of chavesProprias(dados)) {
    for (const tabela of ["habilidades", "magias", "itens", "racas", "classes", "subclasses", "talentos"] as const) {
      const linha = await lerPropria(ctx, tabela, chave);
      if (linha?.campanhaId && linha.campanhaId !== campanhaId) {
        throw new ConvexError(`${linha.nome} é de outra campanha, e não dá para usar aqui.`);
      }
    }
  }
}

async function gravarHabilidade(
  ctx: MutationCtx,
  { chave, ...dados }: typeof vHabilidadeEscrita.type,
  dona: string,
  campanhaId: Dona,
  soDoMestre: boolean | undefined,
  fonte: string,
): Promise<string> {
  const limpos = { ...dados, nome: dados.nome.trim(), resumo: dados.resumo.trim() };
  if (ehProvisoria(chave)) {
    const id = await ctx.db.insert("habilidades", {
      ...limpos, chave: "", fonte, arquivado: false, campanhaId, soDoMestre, dona,
    });
    const nova = `${prefixo(campanhaId)}-${id}`;
    await ctx.db.patch("habilidades", id, { chave: nova });
    return nova;
  }
  const atual = await ctx.db
    .query("habilidades")
    .withIndex("por_chave", (q) => q.eq("campanhaId", campanhaId).eq("chave", chave))
    .first();
  // Nos livros, também dá para corrigir o texto de uma que veio com o app.
  if (!atual || !(atual.dona === dona || (!campanhaId && !atual.dona))) {
    throw new ConvexError(`${limpos.nome}: esta habilidade é de outro cadastro.`);
  }
  await ctx.db.replace("habilidades", atual._id, {
    ...limpos, chave, fonte: atual.fonte, arquivado: false, campanhaId, soDoMestre, dona: atual.dona,
    editado: !campanhaId || undefined,
  });
  return chave;
}

export const salvar = mutation({
  args: {
    // Sem campanha, vale para todas.
    campanhaId: v.optional(v.id("campanhas")),
    id: v.optional(v.string()),
    nome: v.string(),
    resumo: v.string(),
    fonte: v.optional(v.string()),
    soDoMestre: v.boolean(),
    conteudo: vConteudo,
    /** Só as novas e as que mudaram. */
    habilidades: v.array(vHabilidadeEscrita),
  },
  returns: v.string(),
  handler: async (ctx, { campanhaId, id, conteudo, habilidades, ...args }) => {
    await exigirQuemCadastra(ctx, campanhaId);
    const nome = args.nome.trim().replace(/\s+/g, " ");
    const resumo = args.resumo.trim();
    const problema = problemaDoConteudo(nome, resumo, conteudo, habilidades);
    if (problema) throw new ConvexError(problema);
    const { tipo, dados } = conteudo;
    await conferirCitadas(ctx, dados, campanhaId);

    const atual = id ? await acharLinha(ctx, tipo, id) : undefined;
    if (atual && atual.campanhaId !== campanhaId) throw new ConvexError("Este cadastro não é daqui.");
    const fonte = campanhaId ? "Mestre" : (args.fonte?.trim().slice(0, 60) || (atual?.fonte ?? NOS_LIVROS));
    const soDoMestre = (campanhaId && args.soDoMestre) || undefined;
    const comuns = { nome, resumo, campanhaId, soDoMestre, arquivado: false };

    let linhaId = atual?._id;
    let chave = atual?.chave ?? "";
    if (!linhaId) {
      const minhas = await ctx.db
        .query(tipo)
        .withIndex("por_chave", (q) =>
          campanhaId
            ? q.eq("campanhaId", campanhaId)
            : q.eq("campanhaId", undefined).gte("chave", "catalogo-").lt("chave", "catalogo."),
        )
        .take(MAXIMO_POR_TIPO);
      if (minhas.length >= MAXIMO_POR_TIPO) throw new ConvexError("São cadastros demais deste tipo.");
      // Primeiro só o nome do lugar: as chaves de dentro dependem da chave dele.
      linhaId = await ctx.db.insert(tipo, { ...trocarChaves(dados, () => "provisoria"), ...comuns, fonte, chave: "" } as never);
      chave = `${prefixo(campanhaId)}-${linhaId}`;
    }

    const antes = atual ? await habilidadesDaLinha(ctx, atual) : [];

    const novas = new Map<string, string>([[ESTA, chave]]);
    for (const h of habilidades) {
      novas.set(h.chave, await gravarHabilidade(ctx, h, chave, campanhaId, soDoMestre, fonte));
    }
    // O que sobra são os nomes das escolhas, que só precisam não se repetir em outra ficha.
    const prontos = trocarChaves(dados, (p) => novas.get(p) ?? `${chave}-${p.slice(5)}`);
    await ctx.db.replace(linhaId as Id<"itens">, {
      ...prontos, ...comuns, fonte, chave, editado: (!campanhaId && !!atual) || undefined,
    } as never);

    const ficam = new Set(chavesProprias(prontos));
    for (const h of antes) {
      const some = !ficam.has(h.chave);
      if (some || h.soDoMestre !== soDoMestre) {
        await ctx.db.patch("habilidades", h._id, { soDoMestre, ...(some && { arquivado: true }) });
      }
    }
    return chave;
  },
});

/** Mostra ou esconde dos jogadores. Quem já usa continua vendo. */
export const mostrar = mutation({
  args: { tipo: vTipoDeConteudo, id: v.string(), visivel: v.boolean() },
  handler: async (ctx, { tipo, id, visivel }) => {
    const linha = await acharLinha(ctx, tipo, id);
    if (!linha.campanhaId) throw new ConvexError("O conteúdo dos livros aparece para todos.");
    await exigirQuemCadastra(ctx, linha.campanhaId);
    const soDoMestre = visivel ? undefined : true;
    for (const l of [linha, ...(await habilidadesDaLinha(ctx, linha))]) await ctx.db.patch(l._id, { soDoMestre });
  },
});

/** Tira das listas ou devolve. Quem já está usando continua com ele. */
export const arquivar = mutation({
  args: { tipo: vTipoDeConteudo, id: v.string(), arquivado: v.boolean() },
  handler: async (ctx, { tipo, id, arquivado }) => {
    const linha = await acharLinha(ctx, tipo, id);
    await exigirQuemCadastra(ctx, linha.campanhaId);
    if (veioComOApp(linha)) throw new ConvexError("Este veio com o app: dá para mudar, mas não para tirar.");
    for (const l of [linha, ...(await habilidadesDaLinha(ctx, linha))]) await ctx.db.patch(l._id, { arquivado });
  },
});

/** Volta um que veio com o app, e as habilidades que ele dá, para como eram. */
export const restaurar = mutation({
  args: { tipo: vTipoDeConteudo, id: v.string() },
  handler: async (ctx, { tipo, id }) => {
    await exigirQuemCadastra(ctx, undefined);
    const linha = await acharLinha(ctx, tipo, id);
    const original = linha.campanhaId ? undefined : linhaOriginal(tipo, linha.chave);
    if (!original) throw new ConvexError("Este não veio com o app.");
    for (const h of await habilidadesDaLinha(ctx, linha)) await ctx.db.patch("habilidades", h._id, { arquivado: true });
    await ctx.db.replace(linha._id as Id<"itens">, original as never);
    const mudadas = await ctx.db
      .query("habilidades")
      .withIndex("por_chave", (q) => q.eq("campanhaId", undefined))
      .take(2000);
    const citadas = JSON.stringify(original);
    for (const h of mudadas) {
      if (!h.editado || h.dona || !citadas.includes(JSON.stringify(h.chave))) continue;
      const antes = linhaOriginal("habilidades", h.chave);
      if (antes) await ctx.db.replace("habilidades", h._id, antes as never);
    }
  },
});

/** O que foi tirado das listas, para dar para devolver. */
export const tirados = query({
  args: { campanhaId: v.optional(v.id("campanhas")), tipo: vTipoDeConteudo },
  handler: async (ctx, { campanhaId, tipo }) => {
    await exigirQuemCadastra(ctx, campanhaId);
    const linhas = await ctx.db
      .query(tipo)
      .withIndex("por_chave", (q) =>
        campanhaId
          ? q.eq("campanhaId", campanhaId)
          : q.eq("campanhaId", undefined).gte("chave", "catalogo-").lt("chave", "catalogo."),
      )
      .take(MAXIMO_POR_TIPO);
    return linhas.filter((l) => l.arquivado).map((l) => ({ id: l._id as string, nome: l.nome }));
  },
});
