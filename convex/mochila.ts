import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import { DESFAZER_ATE, anotarMudanca, exigirPronta, itensDe } from "./apoio";
import { catalogoDoPersonagem } from "./catalogo";
import { ehMestreDa } from "./apoioDoConteudo";
import { vItemProprio } from "./dados/tipos";
import { exigirUsuario } from "./permissoes";
import { calcularTroca, minimoParaTrocar } from "./regras/moedas";
import { atributosFixos, emUsoDe, maosDoItem, nomeComBonus, tipoDoItem } from "./regras/mesa";
import type { DadosDoItem } from "./regras/mesa";
import { juntar } from "./regras/textos";

type ItemGuardado = Doc<"itensDoPersonagem">;

const MAXIMO_POR_ITEM = 9999;
const MAXIMO_DE_LINHAS = 300;

/** O item, a ficha a que ele pertence e o que se sabe dele. */
async function exigirItem(ctx: MutationCtx, itemId: Id<"itensDoPersonagem">, removido = false) {
  const guardado = await ctx.db.get("itensDoPersonagem", itemId);
  // Primeiro confere de quem é, para não revelar que o item existe.
  const personagem = await exigirPronta(ctx, guardado?.personagemId ?? "");
  if (!guardado || !!guardado.removidoEm !== removido) {
    throw new ConvexError("Este item não está mais na ficha.");
  }
  const { lerItem } = await catalogoDoPersonagem(ctx, personagem);
  const dadosDe = async (item: ItemGuardado): Promise<DadosDoItem | undefined> =>
    item.proprio ? { chave: "", ...item.proprio } : await lerItem(item.item);
  const dados = await dadosDe(guardado);
  return { guardado, personagem, dadosDe, dados, nome: dados?.nome ?? "Item" };
}

/** Depois de mudar o que está em uso, refaz os atributos que os itens fixam. */
async function refazerAtributos(
  ctx: MutationCtx,
  personagem: Doc<"personagens">,
  dadosDe: (item: ItemGuardado) => Promise<DadosDoItem | undefined>,
) {
  const linhas = [];
  for (const linha of await itensDe(ctx, personagem._id)) {
    if (linha.emUso) linhas.push({ item: await dadosDe(linha), emUso: true, sintonizado: linha.sintonizado });
  }
  const novos = atributosFixos(linhas);
  if (JSON.stringify(novos) !== JSON.stringify(personagem.atributosDeItens)) {
    await ctx.db.patch("personagens", personagem._id, { atributosDeItens: novos });
  }
}

function conferirQuantidade(quantidade: number, minimo: number) {
  if (
    !Number.isInteger(quantidade) ||
    quantidade < minimo ||
    quantidade > MAXIMO_POR_ITEM
  ) {
    throw new ConvexError(`A quantidade vai de ${minimo} a ${MAXIMO_POR_ITEM}, sem vírgula.`);
  }
}

/** Passa a usar ou guarda uma arma, uma armadura, um escudo ou um item de vestir. */
export const usar = mutation({
  args: {
    itemId: v.id("itensDoPersonagem"),
    quantas: v.number(),
    // O que o jogador aceitou guardar para liberar as mãos.
    guardar: v.optional(v.array(v.id("itensDoPersonagem"))),
  },
  handler: async (ctx, { itemId, quantas, guardar = [] }) => {
    const { guardado, personagem, dadosDe, dados, nome } = await exigirItem(ctx, itemId);
    const tipo = tipoDoItem(dados);
    if (tipo === "outro") throw new ConvexError(`${nome} não se veste nem se empunha.`);
    const limite = Math.min(tipo === "arma" ? 2 : 1, guardado.quantidade);
    if (!Number.isInteger(quantas) || quantas < 0 || quantas > limite) {
      throw new ConvexError(`Você não tem ${nome} suficiente para isso.`);
    }

    const outros: { linha: ItemGuardado; item: DadosDoItem | undefined; usadas: number }[] = [];
    for (const linha of await itensDe(ctx, personagem._id)) {
      if (linha.emUso && linha._id !== itemId) {
        outros.push({ linha, item: await dadosDe(linha), usadas: emUsoDe(linha) });
      }
    }
    const guardarUnidades = async (outro: (typeof outros)[number], ficam: number) => {
      const antes = outro.usadas;
      outro.usadas = ficam;
      await ctx.db.patch("itensDoPersonagem", outro.linha._id, {
        emUso: ficam > 0,
        naMao: ficam > 1 ? ficam : undefined,
      });
      if (antes !== ficam) {
        await anotarMudanca(ctx, personagem, outro.item?.nome ?? "Item", "", estado(ficam));
      }
    };

    if (quantas > 0 && tipo === "armadura") {
      // Vestir uma armadura guarda a outra.
      for (const outro of outros) {
        if (tipoDoItem(outro.item) === "armadura") await guardarUnidades(outro, 0);
      }
    }

    const precisa = maosDoItem(dados) * quantas;
    if (precisa > 2) throw new ConvexError(`${nome} já ocupa as duas mãos.`);
    if (precisa > 0) {
      const ocupadas = () => outros.reduce((n, o) => n + maosDoItem(o.item) * o.usadas, 0);
      for (const outro of outros) {
        // Só o necessário: de duas adagas na mão, pode bastar guardar uma.
        while (guardar.includes(outro.linha._id) && outro.usadas > 0 && precisa + ocupadas() > 2) {
          await guardarUnidades(outro, outro.usadas - 1);
        }
      }
      const outroEscudo = outros.find(
        (o) => tipo === "escudo" && o.usadas > 0 && tipoDoItem(o.item) === "escudo",
      );
      if (outroEscudo) {
        if (!guardar.includes(outroEscudo.linha._id)) {
          throw new ConvexError("Só um escudo por vez soma na CA.");
        }
        await guardarUnidades(outroEscudo, 0);
      }
      if (precisa + ocupadas() > 2) {
        const nomes = outros
          .filter((o) => o.usadas > 0 && maosDoItem(o.item) > 0)
          .map((o) => (o.usadas > 1 ? `${o.usadas}× ${o.item!.nome}` : o.item!.nome));
        throw new ConvexError(
          `Faltam mãos: ${nome} ocupa ${precisa === 2 ? "as duas" : "uma"}, e você já segura ${juntar(nomes)}.`,
        );
      }
    }

    await ctx.db.patch("itensDoPersonagem", itemId, {
      emUso: quantas > 0,
      naMao: quantas > 1 ? quantas : undefined,
    });
    await refazerAtributos(ctx, personagem, dadosDe);
    if (emUsoDe(guardado) !== quantas) {
      await anotarMudanca(ctx, personagem, nome, "", estado(quantas));
    }
  },
});

const estado = (n: number) => (n === 0 ? "guardado" : n === 1 ? "em uso" : "um em cada mão");

async function guardarNaMochila(
  ctx: MutationCtx,
  personagem: Doc<"personagens">,
  item: string,
  quantidade: number,
  separado: boolean,
  bonus?: number,
) {
  const linhas = await itensDe(ctx, personagem._id);
  // Soma ao que já existe, menos nos que têm bônus: um +1 não se mistura com os comuns.
  const igual = linhas.find((l) => l.item === item && !l.proprio && (l.bonus ?? 0) === (bonus ?? 0));
  if (igual && !separado) {
    conferirQuantidade(igual.quantidade + quantidade, 1);
    await ctx.db.patch("itensDoPersonagem", igual._id, {
      quantidade: igual.quantidade + quantidade,
    });
    return;
  }
  if (linhas.length >= MAXIMO_DE_LINHAS) throw new ConvexError("A mochila está cheia demais.");
  await ctx.db.insert("itensDoPersonagem", {
    personagemId: personagem._id,
    item,
    quantidade,
    emUso: false,
    bonus,
  });
}

/** Põe na mochila um item do catálogo. Um pacote já entra aberto. */
export const adicionar = mutation({
  args: { personagemId: v.id("personagens"), item: v.string(), quantidade: v.number() },
  handler: async (ctx, { personagemId, item, quantidade }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    conferirQuantidade(quantidade, 1);
    const { lerItem } = await catalogoDoPersonagem(ctx, personagem);
    const dados = await lerItem(item);
    const escondido = dados?.soDoMestre &&
      !(await ehMestreDa(ctx, dados.campanhaId, await exigirUsuario(ctx)));
    const deOutra = dados?.campanhaId && dados.campanhaId !== personagem.campanhaId;
    if (!dados || dados.arquivado || escondido || deOutra) {
      throw new ConvexError("Este item não está no catálogo.");
    }

    if (dados.cargas && quantidade > 1) throw new ConvexError("Adicione um de cada vez.");
    for (const parte of dados.conteudo ?? [{ item, quantidade: 1 }]) {
      // Cada varinha tem as suas cargas, então não se somam.
      await guardarNaMochila(
        ctx, personagem, parte.item, parte.quantidade * quantidade, !!dados.cargas,
        dados.conteudo ? undefined : dados.magico,
      );
    }
    const quantos = quantidade > 1 ? `${quantidade}× ` : "";
    await anotarMudanca(ctx, personagem, quantos + dados.nome, "", "entrou na mochila");
  },
});

const CATEGORIAS_DE_ARMA = [
  "armas-simples-corpo",
  "armas-simples-distancia",
  "armas-marciais-corpo",
  "armas-marciais-distancia",
];
const CATEGORIAS_DE_PROTECAO = [
  "armaduras-leves",
  "armaduras-medias",
  "armaduras-pesadas",
  "escudos",
];

/** Põe na mochila um item inventado, que existe só nesta ficha. */
export const adicionarProprio = mutation({
  args: {
    personagemId: v.id("personagens"),
    item: vItemProprio,
    bonus: v.optional(v.number()),
  },
  handler: async (ctx, { personagemId, item, bonus }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    const nome = item.nome.trim();
    if (!nome) throw new ConvexError("Dê um nome ao item.");
    if (nome.length > 60) throw new ConvexError("O nome pode ter até 60 letras.");
    if (item.resumo.length > 1000) throw new ConvexError("A descrição pode ter até 1.000 letras.");
    if (item.peso !== undefined && !(item.peso >= 0 && item.peso <= 5000)) {
      throw new ConvexError("O peso vai de 0 a 5.000 kg.");
    }

    const ehArma = CATEGORIAS_DE_ARMA.includes(item.categoria);
    const ehProtecao = CATEGORIAS_DE_PROTECAO.includes(item.categoria);
    if (!ehArma && !ehProtecao && !["itens-magicos", "geral"].includes(item.categoria)) {
      throw new ConvexError("Escolha uma categoria.");
    }
    if (ehArma !== !!item.dano) throw new ConvexError("Diga o dano da arma, como 1d8.");
    if (item.dano && !/^([1-9]\d?d(4|6|8|10|12|20)|[1-9]\d?)$/.test(item.dano.dados)) {
      throw new ConvexError("Escreva o dano como 1d8 ou 2d6.");
    }
    if (ehProtecao !== !!item.ca) throw new ConvexError("Diga a CA.");
    if (item.ca) {
      const valor = "bonus" in item.ca ? item.ca.bonus : item.ca.base;
      const [minimo, maximo] = "bonus" in item.ca ? [1, 10] : [10, 30];
      if (("bonus" in item.ca) !== (item.categoria === "escudos")) {
        throw new ConvexError("Escolha uma categoria.");
      }
      if (!Number.isInteger(valor) || valor < minimo || valor > maximo) {
        throw new ConvexError(
          item.categoria === "escudos"
            ? "O escudo soma de 1 a 10 na CA."
            : "A CA de uma armadura vai de 10 a 30.",
        );
      }
    }
    if (item.alcance) {
      const { normal, longo } = item.alcance;
      if (!item.categoria.endsWith("-distancia") || !(normal > 0 && longo >= normal && longo <= 1000)) {
        throw new ConvexError("O alcance longo precisa ser igual ou maior que o normal.");
      }
    }
    if ((item.vestivel || item.sintonia || item.bonus) && item.categoria !== "itens-magicos") {
      throw new ConvexError("Só um item mágico pode ser de vestir ou pedir sintonia.");
    }
    conferirBonus(item.bonus?.ca ?? 0);
    conferirBonus(item.bonus?.resistencias ?? 0);
    conferirBonus(bonus ?? 0);
    if ((await itensDe(ctx, personagem._id)).length >= MAXIMO_DE_LINHAS) {
      throw new ConvexError("A mochila está cheia demais.");
    }
    await ctx.db.insert("itensDoPersonagem", {
      personagemId: personagem._id,
      item: "",
      proprio: { ...item, nome, resumo: item.resumo.trim() },
      quantidade: 1,
      emUso: false,
      bonus: (ehArma || ehProtecao) && bonus ? bonus : undefined,
    });
    await anotarMudanca(ctx, personagem, nome, "", "entrou na mochila");
  },
});

/** Soma ou tira unidades. Em zero, a linha fica, para poder repor depois. */
export const mudarQuantidade = mutation({
  args: { itemId: v.id("itensDoPersonagem"), diferenca: v.number() },
  handler: async (ctx, { itemId, diferenca }) => {
    const { guardado, personagem, dadosDe, dados, nome } = await exigirItem(ctx, itemId);
    if (!Number.isInteger(diferenca)) throw new ConvexError("Use um número inteiro.");
    const quantidade = Math.max(0, guardado.quantidade + diferenca);
    if (dados?.cargas && quantidade > 1) {
      throw new ConvexError("Cada um tem as suas cargas. Para ter outro, use Adicionar item.");
    }
    conferirQuantidade(quantidade, 0);
    const usadas = Math.min(emUsoDe(guardado), quantidade);
    await ctx.db.patch("itensDoPersonagem", itemId, {
      quantidade,
      emUso: usadas > 0,
      naMao: usadas > 1 ? usadas : undefined,
    });
    await refazerAtributos(ctx, personagem, dadosDe);
    await anotarMudanca(
      ctx,
      personagem,
      `Quantidade de ${nome}`,
      String(guardado.quantidade),
      String(quantidade),
    );
  },
});

function conferirBonus(bonus: number) {
  if (![0, 1, 2, 3].includes(bonus)) throw new ConvexError("O bônus vai de +1 a +3.");
}

export const mudarBonus = mutation({
  args: { itemId: v.id("itensDoPersonagem"), bonus: v.number() },
  handler: async (ctx, { itemId, bonus }) => {
    const { guardado, personagem, dados, nome } = await exigirItem(ctx, itemId);
    conferirBonus(bonus);
    if (!["arma", "armadura", "escudo"].includes(tipoDoItem(dados))) {
      throw new ConvexError("Só armas, armaduras e escudos têm bônus mágico.");
    }
    await ctx.db.patch("itensDoPersonagem", itemId, { bonus: bonus || undefined });
    await anotarMudanca(
      ctx,
      personagem,
      `Bônus de ${nome}`,
      guardado.bonus ? `+${guardado.bonus}` : "nenhum",
      bonus ? `+${bonus}` : "nenhum",
    );
  },
});

/** Gasta (negativo) ou repõe (positivo) cargas de um item, como uma varinha. */
export async function gastarCargas(
  ctx: MutationCtx,
  itemId: Id<"itensDoPersonagem">,
  diferenca: number,
) {
  const { guardado, personagem, dados, nome } = await exigirItem(ctx, itemId);
  if (!dados?.cargas) throw new ConvexError(`${nome} não tem cargas.`);
  if (!Number.isInteger(diferenca)) throw new ConvexError("Use um número inteiro.");
  const { total } = dados.cargas;
  const gastas = guardado.cargasGastas ?? 0;
  if (diferenca < 0 && gastas - diferenca > total) {
    throw new ConvexError(`${nome} só tem ${total - gastas} de ${total} cargas.`);
  }
  if (diferenca < 0 && dados.sintonia && !guardado.sintonizado) {
    throw new ConvexError(`Sintonize ${nome} antes de usar.`);
  }
  const novas = Math.max(0, gastas - diferenca);
  await ctx.db.patch("itensDoPersonagem", itemId, { cargasGastas: novas || undefined });
  await anotarMudanca(
    ctx, personagem, `Cargas de ${nome}`, String(total - gastas), String(total - novas),
  );
  return personagem._id;
}

export const mudarCargas = mutation({
  args: { itemId: v.id("itensDoPersonagem"), diferenca: v.number() },
  handler: async (ctx, { itemId, diferenca }) => {
    await gastarCargas(ctx, itemId, diferenca);
  },
});

/** O limite de três é avisado na tela, mas não bloqueia. */
export const sintonizar = mutation({
  args: { itemId: v.id("itensDoPersonagem"), sintonizado: v.boolean() },
  handler: async (ctx, { itemId, sintonizado }) => {
    const { guardado, personagem, dadosDe, dados, nome } = await exigirItem(ctx, itemId);
    if (!dados?.sintonia) throw new ConvexError(`${nome} não precisa de sintonia.`);
    await ctx.db.patch("itensDoPersonagem", itemId, { sintonizado: sintonizado || undefined });
    await refazerAtributos(ctx, personagem, dadosDe);
    if (!!guardado.sintonizado !== sintonizado) {
      const texto = sintonizado ? "sintonizado" : "sintonia encerrada";
      await anotarMudanca(ctx, personagem, nome, "", texto);
    }
  },
});

export const remover = mutation({
  args: { itemId: v.id("itensDoPersonagem") },
  handler: async (ctx, { itemId }) => {
    const { guardado, personagem, dadosDe, nome } = await exigirItem(ctx, itemId);
    // Os últimos removidos ainda podem voltar. Os mais antigos somem de vez.
    const linhas = await ctx.db
      .query("itensDoPersonagem")
      .withIndex("por_personagem", (q) => q.eq("personagemId", personagem._id))
      .take(1000);
    const antigos = linhas
      .filter((l) => l.removidoEm)
      .sort((a, b) => b.removidoEm! - a.removidoEm!)
      .slice(DESFAZER_ATE - 1);
    for (const antigo of antigos) await ctx.db.delete("itensDoPersonagem", antigo._id);
    await ctx.db.patch("itensDoPersonagem", itemId, { removidoEm: Date.now() });
    await refazerAtributos(ctx, personagem, dadosDe);
    await anotarMudanca(
      ctx, personagem, nomeComBonus(nome, guardado.bonus), "", "saiu da mochila",
    );
  },
});

export const devolver = mutation({
  args: { itemId: v.id("itensDoPersonagem") },
  handler: async (ctx, { itemId }) => {
    const { guardado, personagem, dadosDe, dados, nome } = await exigirItem(ctx, itemId, true);
    // Volta como estava. Se o lugar já foi ocupado, volta guardado.
    let maos = maosDoItem(dados) * emUsoDe(guardado);
    let cabe = true;
    for (const linha of await itensDe(ctx, personagem._id)) {
      if (!linha.emUso) continue;
      const outro = await dadosDe(linha);
      const tipo = tipoDoItem(outro);
      maos += maosDoItem(outro) * emUsoDe(linha);
      if ((tipo === "armadura" || tipo === "escudo") && tipo === tipoDoItem(dados)) cabe = false;
    }
    if (maosDoItem(dados) > 0 && maos > 2) cabe = false;
    await ctx.db.patch("itensDoPersonagem", itemId, {
      removidoEm: undefined,
      ...(!cabe && { emUso: false, naMao: undefined }),
    });
    await refazerAtributos(ctx, personagem, dadosDe);
    await anotarMudanca(
      ctx, personagem, nomeComBonus(nome, guardado.bonus), "", "voltou para a mochila",
    );
  },
});

const vMoeda = v.union(
  v.literal("platina"),
  v.literal("ouro"),
  v.literal("electro"),
  v.literal("prata"),
  v.literal("cobre"),
);

const SEM_DINHEIRO = { platina: 0, ouro: 0, electro: 0, prata: 0, cobre: 0 };

/** Ganha (positivo) ou gasta (negativo) moedas. O app não faz troco sozinho. */
export const mudarDinheiro = mutation({
  args: { personagemId: v.id("personagens"), moeda: vMoeda, diferenca: v.number() },
  handler: async (ctx, { personagemId, moeda, diferenca }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    if (!Number.isInteger(diferenca) || diferenca === 0 || Math.abs(diferenca) > 1_000_000) {
      throw new ConvexError("Use um número inteiro, de 1 a 1.000.000.");
    }
    const dinheiro = personagem.dinheiro ?? SEM_DINHEIRO;
    const tinha = dinheiro[moeda];
    const fica = tinha + diferenca;
    if (fica < 0) throw new ConvexError(`Você só tem ${tinha} de ${moeda}.`);
    if (fica > 100_000_000) throw new ConvexError("É dinheiro demais para uma ficha.");
    await ctx.db.patch("personagens", personagem._id, {
      dinheiro: { ...dinheiro, [moeda]: fica },
    });
    await anotarMudanca(ctx, personagem, `Peças de ${moeda}`, String(tinha), String(fica));
  },
});

/** Troca moedas pelo valor justo. O que não completa uma moeda inteira fica como estava. */
export const trocarMoedas = mutation({
  args: { personagemId: v.id("personagens"), de: vMoeda, para: vMoeda, quantidade: v.number() },
  handler: async (ctx, { personagemId, de, para, quantidade }) => {
    const personagem = await exigirPronta(ctx, personagemId);
    if (de === para) throw new ConvexError("Escolha duas moedas diferentes.");
    if (!Number.isInteger(quantidade) || quantidade < 1) {
      throw new ConvexError("Digite um número inteiro, maior que zero.");
    }
    const dinheiro = personagem.dinheiro ?? SEM_DINHEIRO;
    if (quantidade > dinheiro[de]) throw new ConvexError(`Você só tem ${dinheiro[de]} de ${de}.`);
    const { usa, recebe } = calcularTroca(de, para, quantidade);
    if (recebe === 0) {
      throw new ConvexError(`São precisas ${minimoParaTrocar(de, para)} de ${de} para 1 de ${para}.`);
    }
    await ctx.db.patch("personagens", personagem._id, {
      dinheiro: { ...dinheiro, [de]: dinheiro[de] - usa, [para]: dinheiro[para] + recebe },
    });
    await anotarMudanca(ctx, personagem, "Moedas", "", `${usa} de ${de} por ${recebe} de ${para}`);
  },
});
