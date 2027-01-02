/** Magias e habilidades da ficha em uso. */
import { ConvexError, v } from "convex/values";
import type { Infer } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import {
  DESFAZER_ATE,
  anotarMudanca,
  exigirPronta,
  habilidadesDe,
  itensDe,
  magiasDe,
} from "./apoio";
import { soltarConvocados } from "./apoioDoCombate";
import { catalogoDoPersonagem, lerCatalogo } from "./catalogo";
import { vPoderProprio } from "./dados/tipos";
import { exigirUsuario } from "./permissoes";
import { somarAjustes } from "./regras/ajustes";
import { DADOS_DE_VIDA } from "./regras/descanso";
import { montarFicha } from "./regras/ficha";
import { conjuraNaForma, criteriosDaForma } from "./regras/formas";
import {
  habilidadesDaFicha,
  motivoDaHabilidade,
  origemNoCatalogo,
  usosNoNivel,
} from "./regras/habilidades";
import { juntar } from "./regras/textos";
import {
  FONTES,
  ehFoco,
  listaParaPreparar,
  motivoDaMagia,
  pedePreparo,
  precisaDeFoco,
  recursoDaMagia,
  soComoRitual,
} from "./regras/magias";

type Personagem = Doc<"personagens">;

const MAXIMO_DE_LINHAS = 300;

async function montar(ctx: QueryCtx, personagem: Personagem) {
  const catalogo = await lerCatalogo(ctx, personagem);
  return { catalogo, ficha: montarFicha(personagem, catalogo) };
}

// ---------- Espaços de magia e usos de habilidades

/** O nome e o total de um recurso. Recusa o que a ficha não tem. */
async function lerRecurso(ctx: QueryCtx, personagem: Personagem, recurso: string) {
  if (recurso === DADOS_DE_VIDA) return { nome: "Dados de vida", total: personagem.nivel };
  const [tipo, chave] = recurso.split(":");
  const parcial = await catalogoDoPersonagem(ctx, personagem);
  const ficha = montarFicha(personagem, parcial);

  if (tipo === "espaco") {
    const total = ficha.conjuracao?.espacos[Number(chave) - 1];
    if (total) return { nome: `Espaços do ${chave}º círculo`, total };
  }
  if (tipo === "habilidade") {
    const daFicha = ficha.partes.some((parte) =>
      parte.efeitos.some((e) => e.tipo === "habilidade" && e.habilidade === chave),
    );
    const tem =
      (daFicha && !personagem.habilidadesRemovidas?.includes(chave)) ||
      (await habilidadesDe(ctx, personagem._id)).some((h) => h.habilidade === chave);
    const dados = tem ? await parcial.lerHabilidade(chave) : undefined;
    const usos = usosNoNivel(dados, ficha);
    if (usos) return { nome: `Usos de ${dados!.nome}`, total: usos.total };
  }
  if (tipo === "propria") {
    const linha = (await habilidadesDe(ctx, personagem._id)).find((h) => h._id === chave);
    if (linha?.propria?.usos) {
      const total = Math.max(0, linha.propria.usos + somarAjustes(personagem.ajustes, recurso));
      return { nome: `Usos de ${linha.propria.nome}`, total };
    }
  }
  throw new ConvexError("Esta ficha não tem esse recurso.");
}

/** Também usada pelo combate. */
export async function gastar(
  ctx: MutationCtx,
  personagem: Personagem,
  recurso: string,
  quantos: number,
) {
  const { nome, total } = await lerRecurso(ctx, personagem, recurso);
  const gasto = Math.min(personagem.gastos?.[recurso] ?? 0, total);
  if (quantos > 0 && gasto + quantos > total) {
    const restam = total - gasto;
    throw new ConvexError(restam ? `${nome}: só ${restam > 1 ? "restam" : "resta"} ${restam}.` : `${nome}: acabou.`);
  }
  const novo = Math.max(0, gasto + quantos);
  await ctx.db.patch("personagens", personagem._id, {
    gastos: { ...personagem.gastos, [recurso]: novo },
  });
  await anotarMudanca(ctx, personagem, nome, String(total - gasto), String(total - novo));
}

/**
 * Gasta (positivo) ou devolve (negativo) espaços de magia ou usos de habilidade.
 * Vários de uma vez servem para reservas grandes, como a cura do paladino.
 */
export const mudarGasto = mutation({
  args: {
    personagemId: v.id("personagens"),
    recurso: v.string(),
    quantos: v.number(),
  },
  handler: async (ctx, { personagemId, recurso, quantos }) => {
    if (!Number.isInteger(quantos) || quantos === 0 || Math.abs(quantos) > 100) {
      throw new ConvexError("Use um número inteiro, de 1 a 100.");
    }
    await gastar(ctx, await exigirPronta(ctx, personagemId), recurso, quantos);
  },
});

async function exigirMagia(ctx: QueryCtx, id: Id<"magiasDoPersonagem">, removida = false) {
  const guardada = await ctx.db.get("magiasDoPersonagem", id);
  // Primeiro confere de quem é, para não revelar que a magia existe.
  const personagem = await exigirPronta(ctx, guardada?.personagemId ?? "");
  if (!guardada || !!guardada.removidoEm !== removida) {
    throw new ConvexError("Esta magia não está mais na ficha.");
  }
  return { guardada, personagem };
}

/** Gasta um espaço para conjurar, se a magia estiver preparada e houver foco. */
export async function gastarEspaco(
  ctx: MutationCtx,
  magiaId: Id<"magiasDoPersonagem">,
  circulo: number,
) {
  const { guardada, personagem } = await exigirMagia(ctx, magiaId);
  const catalogo = await lerCatalogo(ctx, personagem);
  const magia = catalogo.magias.find((m) => m.chave === guardada.magia);
  if (!magia || magia.circulo === 0) throw new ConvexError("Esta magia não gasta espaço.");
  const ficha = montarFicha(personagem, catalogo);
  if (personagem.forma && !conjuraNaForma(criteriosDaForma(ficha), magia)) {
    throw new ConvexError(`Na forma de ${personagem.forma.nome} não dá para conjurar ${magia.nome}.`);
  }
  if (pedePreparo(guardada, magia, ficha) && guardada.preparada === "nao") {
    throw new ConvexError(`${magia.nome} não está preparada hoje.`);
  }
  if (soComoRitual(guardada, ficha)) {
    throw new ConvexError(`${magia.nome} só pode ser conjurada como ritual, sem gastar espaço.`);
  }
  if (precisaDeFoco(guardada, magia, ficha)) {
    const itens = await itensDe(ctx, personagem._id);
    const temFoco = itens.some(
      (i) => i.quantidade > 0 && ehFoco(catalogo.itens.find((x) => x.chave === i.item), catalogo, ficha),
    );
    if (!temFoco) throw new ConvexError("Falta um foco ou uma bolsa de componentes.");
  }
  if (!Number.isInteger(circulo) || circulo < magia.circulo) {
    throw new ConvexError(`${magia.nome} pede um espaço do ${magia.circulo}º círculo ou maior.`);
  }
  await gastar(ctx, personagem, `espaco:${circulo}`, 1);
  if (magia.concentracao) {
    await ctx.db.patch("personagens", personagem._id, {
      concentracao: { magia: magia.chave, nome: magia.nome, golpes: [] },
    });
    await soltarConvocados(ctx, personagem._id, { recomecou: true });
  }
  return personagem._id;
}

export const conjurar = mutation({
  args: { magiaId: v.id("magiasDoPersonagem"), circulo: v.number() },
  handler: async (ctx, { magiaId, circulo }) => {
    await gastarEspaco(ctx, magiaId, circulo);
  },
});

/** Troca as magias preparadas do dia. As sempre preparadas não entram na conta. */
export const preparar = mutation({
  args: { personagemId: v.id("personagens"), magias: v.array(v.string()) },
  handler: async (ctx, { personagemId, magias }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const { ficha } = await montar(ctx, personagem);
    const { conjuracao } = ficha;
    const minhas = await magiasDe(ctx, personagem._id);
    if (!conjuracao?.prepara) {
      throw new ConvexError("Sua classe não prepara magias.");
    }
    const escolhidas = [...new Set(magias)];
    if (escolhidas.length > conjuracao.limite) {
      throw new ConvexError(
        `São ${escolhidas.length} magias, e o limite é ${conjuracao.limite}. Desmarque alguma.`,
      );
    }
    const lista = listaParaPreparar(conjuracao, minhas);
    for (const chave of escolhidas) {
      if (!lista.some((m) => m.chave === chave)) {
        throw new ConvexError(
          conjuracao.grimorio
            ? "Uma das magias não está no seu grimório."
            : "Uma das magias não é da sua classe e nível.",
        );
      }
    }

    const daClasse = minhas.filter(
      (m) => m.magia && m.preparada !== "sempre",
    );
    const antes = daClasse.filter((m) => m.preparada === "sim").map((m) => m.magia);
    const ehDono = (await exigirUsuario(ctx)) === personagem.donoId;
    // O mestre corrige quando quiser. Quem passou do limite pode desmarcar.
    const soDesmarca =
      antes.length > conjuracao.limite && escolhidas.every((chave) => antes.includes(chave));
    if (ehDono && !personagem.trocaLiberada && !soDesmarca) {
      throw new ConvexError("A troca só é liberada depois de um descanso longo.");
    }
    for (const linha of daClasse) {
      if (escolhidas.includes(linha.magia)) {
        await ctx.db.patch("magiasDoPersonagem", linha._id, { preparada: "sim" });
      } else if (linha.preparada === "sim") {
        // Fora do grimório, continua na lista de preparar; na ficha, só ficaria acumulando.
        if (conjuracao.grimorio) {
          await ctx.db.patch("magiasDoPersonagem", linha._id, { preparada: "nao" });
        } else await ctx.db.delete("magiasDoPersonagem", linha._id);
      }
    }
    for (const chave of escolhidas) {
      if (daClasse.some((m) => m.magia === chave)) continue;
      await ctx.db.insert("magiasDoPersonagem", {
        personagemId: personagem._id,
        magia: chave,
        fonte: conjuracao.fonte,
        preparada: "sim",
      });
    }
    if (ehDono && personagem.trocaLiberada) {
      await ctx.db.patch("personagens", personagem._id, { trocaLiberada: false });
    }
    const mudou = antes.length !== escolhidas.length || antes.some((m) => !escolhidas.includes(m));
    if (mudou) {
      const nomes = escolhidas.map((c) => conjuracao.lista.find((m) => m.chave === c)!.nome);
      const agora = nomes.length > 0 ? `agora são ${juntar(nomes)}` : "agora nenhuma";
      await anotarMudanca(ctx, personagem, "Magias preparadas", "", agora);
    }
  },
});

/** Com 8 horas de estudo, o mago troca as magias de Dominar magia. As assinaturas não mudam. */
export const trocarDominada = mutation({
  args: { personagemId: v.id("personagens"), escolha: v.string(), magia: v.string() },
  handler: async (ctx, { personagemId, escolha: chave, magia }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const { catalogo, ficha } = await montar(ctx, personagem);
    const escolha = ficha.escolhas.find((e) => e.chave === chave);
    if (!escolha?.doGrimorio || escolha.semprePronta) {
      throw new ConvexError("Esta escolha não pode ser trocada.");
    }
    const noGrimorio = (await magiasDe(ctx, personagem._id)).some((m) => m.magia === magia);
    if (!noGrimorio || !escolha.opcoes.some((o) => o.chave === magia)) {
      throw new ConvexError("Escolha uma magia do seu grimório, do círculo certo.");
    }
    if (escolha.validas[0] === magia) return;
    await ctx.db.patch("personagens", personagem._id, {
      respostas: { ...personagem.respostas, [chave]: [magia] },
    });
    const nome = catalogo.magias.find((m) => m.chave === magia)!.nome;
    await anotarMudanca(ctx, personagem, escolha.titulo, "", nome);
  },
});

// ---------- Adicionar e remover

function conferirFonte(fonte: string) {
  if (!FONTES.includes(fonte)) throw new ConvexError("Escolha de onde vem.");
}

function conferirProprio(poder: Infer<typeof vPoderProprio>) {
  const nome = poder.nome.trim();
  if (!nome) throw new ConvexError("Dê um nome.");
  if (nome.length > 60) throw new ConvexError("O nome pode ter até 60 letras.");
  if (poder.resumo.length > 1000) throw new ConvexError("A descrição pode ter até 1.000 letras.");
  const { usos } = poder;
  if (usos !== undefined && (!Number.isInteger(usos) || usos < 1 || usos > 99)) {
    throw new ConvexError("Os usos vão de 1 a 99.");
  }
  return { ...poder, nome, resumo: poder.resumo.trim() };
}

export const adicionarMagia = mutation({
  args: { personagemId: v.id("personagens"), magia: v.string(), fonte: v.string() },
  handler: async (ctx, { personagemId, magia: chave, fonte }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const { catalogo, ficha } = await montar(ctx, personagem);
    const magia = catalogo.magias.find((m) => m.chave === chave);
    if (!magia) throw new ConvexError("Esta magia não está no catálogo.");
    const minhas = await magiasDe(ctx, personagem._id);
    if (minhas.length >= MAXIMO_DE_LINHAS) throw new ConvexError("São magias demais.");
    if (minhas.some((m) => m.magia === chave && !recursoDaMagia(m, ficha))) {
      throw new ConvexError(`${magia.nome} já está na ficha.`);
    }

    const motivo = motivoDaMagia(magia, ficha, catalogo, minhas);
    if (motivo) conferirFonte(fonte);
    const prepara = !motivo && magia.circulo > 0 && !!ficha.conjuracao?.prepara;
    await ctx.db.insert("magiasDoPersonagem", {
      personagemId: personagem._id,
      magia: chave,
      fonte: motivo ? fonte : ficha.conjuracao!.fonte,
      preparada: prepara ? "nao" : "sempre",
      foraDasRegras: motivo || undefined,
    });
    await anotarMudanca(ctx, personagem, magia.nome, "", "entrou nas magias");
  },
});

export const adicionarMagiaPropria = mutation({
  args: { personagemId: v.id("personagens"), magia: vPoderProprio, fonte: v.string() },
  handler: async (ctx, { personagemId, magia, fonte }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    conferirFonte(fonte);
    const propria = conferirProprio(magia);
    if ((await magiasDe(ctx, personagem._id)).length >= MAXIMO_DE_LINHAS) {
      throw new ConvexError("São magias demais.");
    }
    await ctx.db.insert("magiasDoPersonagem", {
      personagemId: personagem._id,
      magia: "",
      fonte,
      preparada: "sempre",
      propria: { nome: propria.nome, resumo: propria.resumo },
    });
    await anotarMudanca(ctx, personagem, propria.nome, "", "entrou nas magias");
  },
});

const nomeDaMagia = async (ctx: QueryCtx, personagem: Personagem, m: Doc<"magiasDoPersonagem">) =>
  m.propria?.nome ??
  (await lerCatalogo(ctx, personagem)).magias.find((x) => x.chave === m.magia)?.nome ??
  "Magia";

export const removerMagia = mutation({
  args: { magiaId: v.id("magiasDoPersonagem") },
  handler: async (ctx, { magiaId }) => {
    const { guardada, personagem } = await exigirMagia(ctx, magiaId);
    const linhas = await ctx.db
      .query("magiasDoPersonagem")
      .withIndex("por_personagem", (q) => q.eq("personagemId", personagem._id))
      .take(500);
    for (const antiga of maisAntigas(linhas)) await ctx.db.delete("magiasDoPersonagem", antiga._id);
    await ctx.db.patch("magiasDoPersonagem", magiaId, { removidoEm: Date.now() });
    const nome = await nomeDaMagia(ctx, personagem, guardada);
    await anotarMudanca(ctx, personagem, nome, "", "saiu das magias");
  },
});

export const devolverMagia = mutation({
  args: { magiaId: v.id("magiasDoPersonagem") },
  handler: async (ctx, { magiaId }) => {
    const { guardada, personagem } = await exigirMagia(ctx, magiaId, true);
    const minhas = await magiasDe(ctx, personagem._id);
    if (guardada.magia && minhas.some((m) => m.magia === guardada.magia)) {
      throw new ConvexError("Esta magia já voltou para a ficha.");
    }
    // Volta desmarcada se, nesse meio-tempo, as preparadas chegaram ao limite.
    let preparada = guardada.preparada;
    if (preparada === "sim") {
      const { ficha } = await montar(ctx, personagem);
      const quantas = minhas.filter((m) => m.preparada === "sim").length;
      if (quantas >= (ficha.conjuracao?.limite ?? 0)) preparada = "nao";
    }
    await ctx.db.patch("magiasDoPersonagem", magiaId, { removidoEm: undefined, preparada });
    const nome = await nomeDaMagia(ctx, personagem, guardada);
    await anotarMudanca(ctx, personagem, nome, "", "voltou para as magias");
  },
});

/** As remoções que passaram do limite de desfazer. */
function maisAntigas<T extends { removidoEm?: number }>(linhas: T[]): T[] {
  return linhas
    .filter((l) => l.removidoEm)
    .sort((a, b) => b.removidoEm! - a.removidoEm!)
    .slice(DESFAZER_ATE - 1);
}

export const adicionarHabilidade = mutation({
  args: { personagemId: v.id("personagens"), habilidade: v.string(), fonte: v.string() },
  handler: async (ctx, { personagemId, habilidade: chave, fonte }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const { catalogo, ficha } = await montar(ctx, personagem);
    const dados = catalogo.habilidades.find((h) => h.chave === chave);
    if (!dados) throw new ConvexError("Esta habilidade não está no catálogo.");

    const removidas = personagem.habilidadesRemovidas ?? [];
    const jaVem = habilidadesDaFicha(ficha, catalogo).some((h) => h.chave === chave);
    if (jaVem && removidas.includes(chave)) {
      // Era da própria ficha e tinha sido tirada: só volta.
      await ctx.db.patch("personagens", personagem._id, {
        habilidadesRemovidas: removidas.filter((r) => r !== chave),
      });
    } else {
      const adicionadas = await habilidadesDe(ctx, personagem._id);
      if (jaVem || adicionadas.some((h) => h.habilidade === chave)) {
        throw new ConvexError(`${dados.nome} já está na ficha.`);
      }
      if (adicionadas.length >= MAXIMO_DE_LINHAS) throw new ConvexError("São habilidades demais.");
      const motivo = motivoDaHabilidade(chave, ficha, catalogo);
      if (motivo) conferirFonte(fonte);
      await ctx.db.insert("habilidadesDoPersonagem", {
        personagemId: personagem._id,
        habilidade: chave,
        fonte: motivo ? fonte : (origemNoCatalogo(chave, catalogo, ficha)?.nome ?? fonte),
        foraDasRegras: motivo || undefined,
      });
    }
    await anotarMudanca(ctx, personagem, dados.nome, "", "entrou nas habilidades");
  },
});

export const adicionarHabilidadePropria = mutation({
  args: { personagemId: v.id("personagens"), habilidade: vPoderProprio, fonte: v.string() },
  handler: async (ctx, { personagemId, habilidade, fonte }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    conferirFonte(fonte);
    const propria = conferirProprio(habilidade);
    if ((await habilidadesDe(ctx, personagem._id)).length >= MAXIMO_DE_LINHAS) {
      throw new ConvexError("São habilidades demais.");
    }
    await ctx.db.insert("habilidadesDoPersonagem", {
      personagemId: personagem._id,
      habilidade: "",
      fonte,
      propria,
    });
    await anotarMudanca(ctx, personagem, propria.nome, "", "entrou nas habilidades");
  },
});

/**
 * "chave" é o que a lista de habilidades mostra: a chave do catálogo, quando ela
 * vem da raça ou da classe, ou o id da linha, quando foi adicionada.
 */
export const removerHabilidade = mutation({
  args: { personagemId: v.id("personagens"), chave: v.string() },
  handler: async (ctx, { personagemId, chave }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const { catalogo, ficha } = await montar(ctx, personagem);
    const removidas = personagem.habilidadesRemovidas ?? [];
    const daFicha = habilidadesDaFicha(ficha, catalogo).find((h) => h.chave === chave);
    if (daFicha && !removidas.includes(chave)) {
      await ctx.db.patch("personagens", personagem._id, {
        habilidadesRemovidas: [...removidas, chave],
      });
      await anotarMudanca(ctx, personagem, daFicha.nome, "", "saiu das habilidades");
      return;
    }
    const linha = (await habilidadesDe(ctx, personagem._id)).find((h) => h._id === chave);
    if (!linha) throw new ConvexError("Esta habilidade não está mais na ficha.");
    const linhas = await ctx.db
      .query("habilidadesDoPersonagem")
      .withIndex("por_personagem", (q) => q.eq("personagemId", personagem._id))
      .take(500);
    for (const antiga of maisAntigas(linhas)) {
      await ctx.db.delete("habilidadesDoPersonagem", antiga._id);
    }
    await ctx.db.patch("habilidadesDoPersonagem", linha._id, { removidoEm: Date.now() });
    const nome =
      linha.propria?.nome ??
      catalogo.habilidades.find((h) => h.chave === linha.habilidade)?.nome ??
      "Habilidade";
    await anotarMudanca(ctx, personagem, nome, "", "saiu das habilidades");
  },
});

export const devolverHabilidade = mutation({
  args: { personagemId: v.id("personagens"), chave: v.string() },
  handler: async (ctx, { personagemId, chave }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const { catalogo, ficha } = await montar(ctx, personagem);
    const removidas = personagem.habilidadesRemovidas ?? [];
    let nome: string | undefined;
    if (removidas.includes(chave)) {
      nome = habilidadesDaFicha(ficha, catalogo).find((h) => h.chave === chave)?.nome;
      await ctx.db.patch("personagens", personagem._id, {
        habilidadesRemovidas: removidas.filter((r) => r !== chave),
      });
    } else {
      const id = ctx.db.normalizeId("habilidadesDoPersonagem", chave);
      const linha = id && (await ctx.db.get("habilidadesDoPersonagem", id));
      if (!linha || linha.personagemId !== personagem._id || !linha.removidoEm) {
        throw new ConvexError("Esta habilidade não pode mais voltar.");
      }
      const repetida = (await habilidadesDe(ctx, personagem._id)).some(
        (h) => h.habilidade && h.habilidade === linha.habilidade,
      );
      if (repetida) throw new ConvexError("Esta habilidade já voltou para a ficha.");
      nome =
        linha.propria?.nome ??
        catalogo.habilidades.find((h) => h.chave === linha.habilidade)?.nome;
      await ctx.db.patch("habilidadesDoPersonagem", linha._id, { removidoEm: undefined });
    }
    await anotarMudanca(ctx, personagem, nome ?? "Habilidade", "", "voltou para as habilidades");
  },
});
