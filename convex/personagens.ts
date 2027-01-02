import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { internalMutation, mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { exigirPronta, habilidadesDe, itensDe, magiasDe, pvMaximoDe } from "./apoio";
import { tirarPersonagem } from "./apoioDoCombate";
import { companheirosDe } from "./apoioDosCompanheiros";
import { lerPropria } from "./apoioDoConteudo";
import { lerCatalogo } from "./catalogo";
import { vMudancas } from "./dados/personagem";
import {
  exigirDono,
  exigirParticipacao,
  exigirPersonagem,
  exigirUsuario,
} from "./permissoes";
import { vidaDeAgora } from "./regras/formas";
import { abrirPacotes, montarFicha } from "./regras/ficha";
import { primeirosEmUso } from "./regras/mesa";

async function exigirAberta(ctx: MutationCtx, campanhaId: Id<"campanhas">) {
  await exigirParticipacao(ctx, campanhaId);
  if ((await ctx.db.get("campanhas", campanhaId))?.encerrada) {
    throw new ConvexError("Esta campanha está encerrada.");
  }
}

export const comecar = mutation({
  // Já na campanha, o conteúdo próprio dela aparece desde a primeira etapa.
  args: { campanhaId: v.optional(v.id("campanhas")) },
  handler: async (ctx, { campanhaId }) => {
    const donoId = await exigirUsuario(ctx);
    if (campanhaId) await exigirAberta(ctx, campanhaId);
    return await ctx.db.insert("personagens", {
      donoId,
      campanhaId,
      estado: "rascunho",
      nome: "",
      nivel: 1,
      pvPorNivel: [],
      respostas: {},
      equipamento: {},
    });
  },
});

export const salvar = mutation({
  args: { personagemId: v.id("personagens"), mudancas: vMudancas },
  handler: async (ctx, { personagemId, mudancas }) => {
    const personagem = await exigirPersonagem(ctx, personagemId);
    if (personagem.estado !== "rascunho") {
      throw new ConvexError("Esta ficha já foi concluída.");
    }
    if (mudancas.nome !== undefined && mudancas.nome.length > 60) {
      throw new ConvexError("O nome pode ter até 60 letras.");
    }
    const { nivel } = mudancas;
    if (nivel !== undefined && !(Number.isInteger(nivel) && nivel >= 1 && nivel <= 20)) {
      throw new ConvexError("O nível vai de 1 a 20.");
    }

    await ctx.db.patch("personagens", personagem._id, {
      ...mudancas,
      // Respostas e equipamento se somam ao que já estava salvo.
      respostas: { ...personagem.respostas, ...mudancas.respostas },
      equipamento: { ...personagem.equipamento, ...mudancas.equipamento },
    });
  },
});

export const verRascunho = query({
  args: { personagemId: v.string() },
  handler: async (ctx, { personagemId }) => await exigirPersonagem(ctx, personagemId),
});

async function nomeNoCatalogo(
  ctx: QueryCtx,
  tabela: "racas" | "classes",
  chave: string | undefined,
  personagem: Doc<"personagens">,
): Promise<string | null> {
  if (!chave) return null;
  const propria = await lerPropria(ctx, tabela, chave);
  if (propria) return propria.nome;
  for (const campanhaId of [undefined, personagem.campanhaId]) {
    const linha = await ctx.db
      .query(tabela)
      .withIndex("por_chave", (q) => q.eq("campanhaId", campanhaId).eq("chave", chave))
      .first();
    if (linha) return linha.nome;
  }
  return null;
}

async function vidaDe(ctx: QueryCtx, personagem: Doc<"personagens">) {
  const maximo = await pvMaximoDe(ctx, personagem);
  const vida = vidaDeAgora(personagem, maximo);
  return { pv: vida.pv, maximo: vida.maximo };
}

export const meus = query({
  args: {},
  handler: async (ctx) => {
    const donoId = await exigirUsuario(ctx);
    const personagens = await ctx.db
      .query("personagens")
      .withIndex("por_dono", (q) => q.eq("donoId", donoId))
      .take(200);

    const lista = [];
    for (const p of personagens) {
      const campanha = p.campanhaId && (await ctx.db.get("campanhas", p.campanhaId));
      lista.push({
        id: p._id,
        nome: p.nome,
        nivel: p.nivel,
        raca: await nomeNoCatalogo(ctx, "racas", p.raca, p),
        classe: await nomeNoCatalogo(ctx, "classes", p.classe, p),
        estado: p.estado,
        vida: p.estado === "pronto" ? await vidaDe(ctx, p) : null,
        campanha: campanha
          ? { id: campanha._id, nome: campanha.nome, ...(campanha.encerrada && { encerrada: true }) }
          : null,
      });
    }
    return lista;
  },
});

export const ligar = mutation({
  args: { personagemId: v.id("personagens"), campanhaId: v.id("campanhas") },
  handler: async (ctx, { personagemId, campanhaId }) => {
    const personagem = await exigirDono(ctx, personagemId);
    await exigirAberta(ctx, campanhaId);
    const outra = personagem.campanhaId !== campanhaId && personagem.campanhaId;
    // De uma encerrada, a ficha pode ir direto para a próxima aventura.
    if (outra && !(await ctx.db.get("campanhas", outra))?.encerrada) {
      throw new ConvexError("Esta ficha já está em outra campanha. Tire-a de lá primeiro.");
    }
    await ctx.db.patch("personagens", personagem._id, { campanhaId });
  },
});

export const desligar = mutation({
  args: { personagemId: v.id("personagens") },
  handler: async (ctx, { personagemId }) => {
    const personagem = await exigirDono(ctx, personagemId);
    await tirarPersonagem(ctx, personagem._id);
    await ctx.db.patch("personagens", personagem._id, { campanhaId: undefined });
  },
});

/** Confere tudo de novo no servidor e grava a ficha, os itens e as magias de uma vez. */
export const concluir = mutation({
  args: { personagemId: v.id("personagens") },
  handler: async (ctx, { personagemId }) => {
    const personagem = await exigirPersonagem(ctx, personagemId);
    if (personagem.estado === "pronto") return; // segundo toque no botão

    const catalogo = await lerCatalogo(ctx, personagem);
    const ficha = montarFicha(personagem, catalogo);
    if (ficha.pendencias.length > 0) {
      throw new ConvexError(`Ainda não dá para concluir. ${ficha.pendencias[0].motivo}`);
    }

    const emUso = primeirosEmUso(ficha.itens, catalogo);
    for (const { item, quantidade } of abrirPacotes(ficha.itens, catalogo)) {
      await ctx.db.insert("itensDoPersonagem", {
        personagemId,
        item,
        quantidade,
        emUso: emUso.has(item),
        bonus: catalogo.itens.find((i) => i.chave === item)?.magico,
      });
    }

    const preparadas = ficha.conjuracao?.preparadas ?? [];
    for (const { magia, fonte, preparada } of ficha.magias) {
      const marcada = preparada === "nao" && preparadas.includes(magia);
      await ctx.db.insert("magiasDoPersonagem", {
        personagemId,
        magia,
        fonte,
        preparada: marcada ? "sim" : preparada,
      });
    }
    // Quem tem grimório já recebeu todas as dele acima.
    if (!ficha.conjuracao?.grimorio) {
      for (const magia of preparadas) {
        await ctx.db.insert("magiasDoPersonagem", {
          personagemId,
          magia,
          fonte: ficha.conjuracao!.fonte,
          preparada: "sim",
        });
      }
    }

    await ctx.db.patch("personagens", personagemId, {
      estado: "pronto",
      nome: personagem.nome.trim(),
      pvAtual: ficha.pv!,
      pvTemporario: 0,
      // Quem concluiu sem preparar nenhuma pode fazer isso sem esperar um descanso.
      trocaLiberada: (!!ficha.conjuracao?.prepara && preparadas.length === 0) || undefined,
      dinheiro: { platina: 0, ouro: ficha.ouro!, electro: 0, prata: 0, cobre: 0 },
    });
  },
});

/** Joga fora um rascunho. Uma ficha pronta não se apaga por aqui. */
export const descartar = mutation({
  args: { personagemId: v.id("personagens") },
  handler: async (ctx, { personagemId }) => {
    const personagem = await exigirDono(ctx, personagemId);
    if (personagem.estado !== "rascunho") {
      throw new ConvexError("Só dá para descartar um rascunho.");
    }
    await ctx.db.delete("personagens", personagem._id);
  },
});

const MAXIMO_DE_FICHAS = 150;

/** Uma cópia independente, com itens, magias e anotações, e sem campanha. */
export const duplicar = mutation({
  args: { personagemId: v.id("personagens") },
  handler: async (ctx, { personagemId }) => {
    const donoId = await exigirUsuario(ctx);
    await exigirDono(ctx, personagemId);
    const original = await exigirPronta(ctx, personagemId);
    const minhas = await ctx.db
      .query("personagens")
      .withIndex("por_dono", (q) => q.eq("donoId", donoId))
      .take(MAXIMO_DE_FICHAS);
    if (minhas.length >= MAXIMO_DE_FICHAS) {
      throw new ConvexError("São fichas demais. Apague alguma antes.");
    }

    // O histórico do mestre e o "Desfazer" do descanso ficam só na original.
    const { _id, _creationTime, campanhaId, descanso, ...resto } = original;
    void [_creationTime, campanhaId, descanso];
    const copiaId = await ctx.db.insert("personagens", {
      ...resto,
      nome: nomeDaCopia(original.nome, minhas.map((p) => p.nome)),
    });

    // Gastos e ajustes citam itens e habilidades pelo id, que muda na cópia.
    const novos = new Map<string, string>();
    for (const linha of await itensDe(ctx, _id)) {
      const { _id: antigo, _creationTime: quando, ...dados } = linha;
      void quando;
      novos.set(antigo, await ctx.db.insert("itensDoPersonagem", { ...dados, personagemId: copiaId }));
    }
    for (const linha of await habilidadesDe(ctx, _id)) {
      const { _id: antigo, _creationTime: quando, ...dados } = linha;
      void quando;
      novos.set(
        antigo,
        await ctx.db.insert("habilidadesDoPersonagem", { ...dados, personagemId: copiaId }),
      );
    }
    for (const linha of await magiasDe(ctx, _id)) {
      const { _id: antigo, _creationTime: quando, ...dados } = linha;
      void [antigo, quando];
      await ctx.db.insert("magiasDoPersonagem", { ...dados, personagemId: copiaId });
    }
    const anotacoes = await ctx.db
      .query("anotacoes")
      .withIndex("por_personagem", (q) => q.eq("personagemId", _id))
      .take(1000);
    for (const { titulo, texto, removidaEm } of anotacoes) {
      if (!removidaEm) await ctx.db.insert("anotacoes", { personagemId: copiaId, titulo, texto });
    }

    // Os convocados são da concentração de agora: ficam só na original.
    for (const { _id: antigo, _creationTime: quando, ...dados } of await companheirosDe(ctx, _id)) {
      void [antigo, quando];
      if (dados.fonte !== "convocado") await ctx.db.insert("companheiros", { ...dados, personagemId: copiaId });
    }

    const trocarId = (chave: string) => {
      const [tipo, id] = chave.split(":");
      if (tipo !== "arma" && tipo !== "propria") return chave;
      const novo = novos.get(id);
      return novo && `${tipo}:${novo}`;
    };
    await ctx.db.patch("personagens", copiaId, {
      gastos: Object.fromEntries(
        Object.entries(original.gastos ?? {}).flatMap(([chave, n]) => {
          const nova = trocarId(chave);
          return nova ? [[nova, n]] : [];
        }),
      ),
      ajustes: (original.ajustes ?? []).flatMap((a) => {
        const alvo = trocarId(a.alvo);
        return alvo ? [{ ...a, alvo }] : [];
      }),
    });
    return copiaId;
  },
});

/** "Nim (cópia)", e depois "Nim (cópia 2)". */
function nomeDaCopia(nome: string, usados: string[]): string {
  const base = nome.replace(/ \(cópia(?: \d+)?\)$/, "").slice(0, 48).trim();
  for (let n = 1; ; n++) {
    const novo = `${base} (cópia${n > 1 ? ` ${n}` : ""})`;
    if (!usados.includes(novo)) return novo;
  }
}

const DEPENDENTES = [
  "itensDoPersonagem",
  "magiasDoPersonagem",
  "habilidadesDoPersonagem",
  "anotacoes",
  "mudancasDoMestre",
  "companheiros",
] as const;
const POR_VEZ = 500;

/** Apaga até 500 linhas de cada tabela. Devolve se ainda sobrou algo. */
async function apagarDependentes(ctx: MutationCtx, personagemId: Id<"personagens">) {
  let sobrou = false;
  for (const tabela of DEPENDENTES) {
    const linhas = await ctx.db
      .query(tabela)
      .withIndex("por_personagem", (q) => q.eq("personagemId", personagemId))
      .take(POR_VEZ);
    for (const linha of linhas) await ctx.db.delete(tabela, linha._id);
    if (linhas.length === POR_VEZ) sobrou = true;
  }
  return sobrou;
}

/** Apaga uma ficha pronta de vez. Só o dono pode; o mestre, não. */
export const apagar = mutation({
  args: { personagemId: v.id("personagens") },
  handler: async (ctx, { personagemId }) => {
    const personagem = await exigirDono(ctx, personagemId);
    await tirarPersonagem(ctx, personagem._id);
    const sobrou = await apagarDependentes(ctx, personagem._id);
    await ctx.db.delete("personagens", personagem._id);
    if (sobrou) {
      await ctx.scheduler.runAfter(0, internal.personagens.apagarResto, { personagemId });
    }
  },
});

export const apagarResto = internalMutation({
  args: { personagemId: v.id("personagens") },
  handler: async (ctx, { personagemId }): Promise<void> => {
    if (await apagarDependentes(ctx, personagemId)) {
      await ctx.scheduler.runAfter(0, internal.personagens.apagarResto, { personagemId });
    }
  },
});
