/** Subir e voltar de nível. A tela mostra antes, e o servidor refaz a conta ao confirmar. */
import type { Doc } from "../_generated/dataModel";
import { modificador } from "./atributos";
import { DADOS_DE_VIDA } from "./descanso";
import { montarFicha } from "./ficha";
import type { Catalogo, EscolhaPronta, FichaMontada, MagiaDaFicha } from "./ficha";
import { habilidadesDaFicha } from "./habilidades";
import { mediaDoDado } from "./pv";
import { ATRIBUTOS, comSinal, descreverEfeito, juntar } from "./textos";

type Personagem = Doc<"personagens">;
export type MetodoPv = NonNullable<Personagem["metodoPv"]>;

export type PedidoDeNivel = {
  respostas: Record<string, string[]>;
  /** Só na primeira subida. Depois, vale o que já foi escolhido. */
  metodoPv?: MetodoPv;
  /** O que saiu no dado, para quem rola. */
  dado?: number;
};

/** O método já está decidido depois da primeira subida. */
export const metodoDecidido = (p: Pick<Personagem, "nivel" | "metodoPv">) =>
  p.nivel > 1 ? p.metodoPv : undefined;

/** Quanto cada nível acima do 1º rendeu no dado, sem a Constituição. */
export function dadosPorNivel(
  p: Pick<Personagem, "nivel" | "metodoPv" | "pvPorNivel" | "pvFixosAte">,
  dadoDeVida: number,
): number[] {
  return Array.from({ length: p.nivel - 1 }, (_, i) =>
    p.metodoPv === "media" && i + 2 > (p.pvFixosAte ?? 0)
      ? mediaDoDado(dadoDeVida)
      : (p.pvPorNivel[i] ?? 0),
  );
}

/** As que estão em uma ficha e não na outra. A mesma magia pode vir da raça e da classe. */
const semAsDe = ({ magias }: FichaMontada, { magias: outras }: FichaMontada): MagiaDaFicha[] =>
  magias.filter((m) => !outras.some((o) => o.magia === m.magia && o.fonte === m.fonte));

/** Uma magia que ficou faltando, como depois de voltar de nível, pode ser escolhida ao subir. */
const ficouFaltando = (e: EscolhaPronta) =>
  (e.tipo === "magia" || e.tipo === "opcao") && e.faltam > 0;
const podeCompletar = (e: EscolhaPronta) =>
  !["melhoria", "troca", "subclasse"].includes(e.tipo) && e.faltam > 0;

/**
 * O que o jogador tinha antes de um nível tirar, como o truque que passou a vir da subclasse.
 * Fica guardado como "antes-2:classe-truques", para voltar ao desfazer o nível 2.
 */
const chaveDeAntes = (nivel: number, chave: string) => `antes-${nivel}:${chave}`;

/** Só as respostas das escolhas que a ficha tem: o rascunho pode ter deixado outras. */
function respostasDe(personagem: Personagem, ficha: FichaMontada) {
  const chaves = [...ficha.escolhas.map((e) => e.chave), ...ficha.escondidas];
  return Object.fromEntries(
    Object.entries(personagem.respostas).filter(
      ([chave]) => chaves.includes(chave) || Number(/^antes-(\d+):/.exec(chave)?.[1]) <= ficha.nivel,
    ),
  );
}

export function calcularSubida(personagem: Personagem, catalogo: Catalogo, pedido: PedidoDeNivel) {
  const antes = montarFicha(personagem, catalogo);
  const nivel = personagem.nivel + 1;
  const { classe } = antes;
  const maximo = classe?.niveis.length ?? 0;
  const dadoDeVida = classe?.dadoDeVida ?? 0;
  const metodoPv = metodoDecidido(personagem) ?? pedido.metodoPv;

  const rolou = metodoPv === "rolagem";
  const pvPorNivel = dadosPorNivel(personagem, dadoDeVida);
  if (rolou) pvPorNivel.push(pedido.dado ?? 0);
  const doPedido = { ...pedido.respostas, ...respostasDe(personagem, antes) };
  const novo: Personagem = {
    ...personagem,
    nivel,
    metodoPv,
    // Quem usa a média não precisa guardar nada: a conta sai do dado da classe.
    pvPorNivel: rolou ? pvPorNivel : personagem.pvPorNivel.slice(0, personagem.nivel - 1),
    respostas: doPedido,
  };
  // O que o nível dá pode já ter sido escolhido antes, como um truque: aí se escolhe outro.
  const perdidas = montarFicha(novo, catalogo).escolhas.filter(
    (e) => podeCompletar(e) && antes.escolhas.some((a) => a.chave === e.chave && a.faltam <= 0),
  );
  const aCompletar = [...antes.escolhas.filter(ficouFaltando), ...perdidas].map((e) => e.chave);
  novo.respostas = {
    ...doPedido,
    ...Object.fromEntries(
      aCompletar.flatMap((c) => (pedido.respostas[c] ? [[c, pedido.respostas[c]]] : [])),
    ),
    ...Object.fromEntries(
      perdidas.map((e) => [chaveDeAntes(nivel, e.chave), personagem.respostas[e.chave] ?? []]),
    ),
  };
  const depois = montarFicha(novo, catalogo);
  novo.respostas = respostasDe(novo, depois);

  const todas: EscolhaPronta[] = depois.escolhas.filter(
    (e) => aCompletar.includes(e.chave) || !antes.escolhas.some((a) => a.chave === e.chave),
  );
  // O que uma opção abre, como os truques do Livro das Sombras, vem logo depois dela.
  const novas = todas.filter((e) => !e.seOpcao);
  for (const e of todas) {
    if (!e.seOpcao) continue;
    const onde = novas.findLastIndex((n) => n.validas.includes(e.seOpcao!));
    novas.splice(onde < 0 ? novas.length : onde + 1, 0, e);
  }
  const { dado } = pedido;
  const dadoErrado =
    rolou && !(dado !== undefined && Number.isInteger(dado) && dado >= 1 && dado <= dadoDeVida);
  const errada = novas.find((e) => e.problema);
  const incompleta = novas.find((e) => e.faltam !== 0);

  let problema = "";
  if (nivel > maximo) problema = `Por enquanto, a sua classe vai até o nível ${maximo}.`;
  else if (!metodoPv) problema = "Escolha como calcular os pontos de vida.";
  else if (dadoErrado) problema = `Digite o resultado do d${dadoDeVida}, de 1 a ${dadoDeVida}.`;
  else if (errada) problema = errada.problema!;
  else if (incompleta) problema = `Falta escolher: ${incompleta.titulo.replace(/[.?!]$/, "")}.`;

  return {
    nivel,
    maximo,
    dadoDeVida,
    metodoPv,
    novo,
    novas,
    problema,
    antes,
    depois,
    ganhos: ganhosDoNivel(antes, depois, catalogo),
    mudancas: mudancasDoNivel(antes, depois, !!metodoPv && !dadoErrado),
    magias: semAsDe(depois, antes),
    /** As que saíram em uma troca. */
    magiasQueSaem: semAsDe(antes, depois),
  };
}

/** O que entra sozinho, sem o jogador escolher nada. */
function ganhosDoNivel(antes: FichaMontada, depois: FichaMontada, catalogo: Catalogo) {
  const ganhos: { nome: string; detalhe: string }[] = [];
  const deAntes = habilidadesDaFicha(antes, catalogo);
  const novas = habilidadesDaFicha(depois, catalogo);
  for (const parte of depois.partes) {
    if (parte.nivel !== depois.nivel || parte.escolhida) continue;
    for (const efeito of parte.efeitos) {
      // Um número cadastrado sozinho, como mais deslocamento, não tem habilidade que o explique.
      const solto = "habilidade" in efeito && efeito.habilidade === "";
      if (efeito.tipo !== "habilidade" && efeito.tipo !== "texto" && !solto) continue;
      const { nome, texto } = descreverEfeito(efeito, catalogo);
      const agora =
        efeito.tipo === "habilidade" &&
        novas.find((h) => h.chave === efeito.habilidade)?.agora;
      ganhos.push({ nome, detalhe: agora ? `${texto} Agora: ${agora}.` : texto });
    }
  }
  for (const h of novas) {
    const velha = deAntes.find((a) => a.chave === h.chave);
    if (!velha) continue;
    const partes = [
      h.agora !== velha.agora && h.agora,
      h.usos && h.usos.total !== velha.usos?.total && `${h.usos.total} ${h.usos.total === 1 ? "uso" : "usos"}`,
    ].filter(Boolean);
    if (partes.length > 0) ganhos.push({ nome: h.nome, detalhe: `Agora: ${partes.join(", ")}.` });
  }
  const magias = semAsDe(depois, antes).filter((m) =>
    depois.conjuracao?.sempre.includes(m.magia),
  );
  for (const { magia, recurso } of semAsDe(depois, antes)) {
    if (!recurso || depois.escolhas.some((e) => e.recurso === recurso)) continue;
    const nome = catalogo.magias.find((m) => m.chave === magia)?.nome ?? magia;
    ganhos.push({ nome, detalhe: "Entra na aba Magias, sem gastar espaço." });
  }
  if (magias.length > 0) {
    const nomes = magias.map((m) => catalogo.magias.find((x) => x.chave === m.magia)?.nome ?? "");
    ganhos.push(
      depois.conjuracao?.prepara
        ? {
            nome: "Magias sempre preparadas",
            detalhe: `${juntar(nomes)}, fora do limite do dia.`,
          }
        : { nome: "Mais uma magia", detalhe: `${juntar(nomes)}, além das que você escolhe.` },
    );
  }
  const { pacto, espacos: novosEspacos = [] } = depois.conjuracao ?? {};
  const espacos = novosEspacos.flatMap((n, i) => {
    const eram = antes.conjuracao?.espacos[i] ?? 0;
    return n > eram ? [`${i + 1}º círculo: ${eram ? `de ${eram} para ${n}` : n}`] : [];
  });
  if (espacos.length > 0 && pacto) {
    ganhos.push({
      nome: "Espaços de magia",
      detalhe: `Agora são ${novosEspacos.at(-1)}, todos do ${novosEspacos.length}º círculo.`,
    });
  } else if (espacos.length > 0) {
    ganhos.push({ nome: "Espaços de magia", detalhe: `${juntar(espacos)}.` });
  }
  if (depois.proficiencia > antes.proficiencia) {
    ganhos.push({
      nome: `Proficiência ${comSinal(depois.proficiencia)}`,
      detalhe: `Antes era ${comSinal(antes.proficiencia)}. Entra sozinha nos ataques, nas perícias e nas magias.`,
    });
  }
  return ganhos;
}

function mudancasDoNivel(antes: FichaMontada, depois: FichaMontada, comPv: boolean) {
  const mudancas: { nome: string; de: string; para: string }[] = [];
  const mudou = (nome: string, de: string | number, para: string | number) => {
    if (de !== para) mudancas.push({ nome, de: String(de), para: String(para) });
  };
  if (comPv) mudou("Máximo de PV", antes.pv ?? 0, depois.pv ?? 0);
  mudou("Dados de vida", antes.nivel, depois.nivel);
  const escrever = (valor: number) => `${valor} (${comSinal(modificador(valor))})`;
  for (const { chave, nome } of ATRIBUTOS) {
    mudou(nome, escrever(antes.atributos?.[chave] ?? 0), escrever(depois.atributos?.[chave] ?? 0));
  }
  if (antes.conjuracao?.prepara || depois.conjuracao?.prepara) {
    mudou("Magias preparadas", antes.conjuracao?.limite ?? 0, depois.conjuracao?.limite ?? 0);
  }
  return mudancas;
}

/** O PV atual acompanha o máximo: quem está ferido continua ferido. */
export function pvDepois(personagem: Personagem, antes: number, depois: number): number {
  const pv = Math.min(personagem.pvAtual ?? antes, antes);
  const novo = Math.min(depois, pv + depois - antes);
  return pv > 0 ? Math.max(1, novo) : Math.max(0, Math.min(pv, novo));
}

/** Volta um nível, para corrigir um toque errado: tira o que ele deu. */
export function calcularVolta(personagem: Personagem, catalogo: Catalogo) {
  const agora = montarFicha(personagem, catalogo);
  const nivel = personagem.nivel - 1;
  const prefixo = chaveDeAntes(personagem.nivel, "");
  const deAntes = Object.entries(personagem.respostas).flatMap(([chave, resposta]) =>
    chave.startsWith(prefixo) ? [[chave.slice(prefixo.length), resposta]] : [],
  );
  const novo: Personagem = {
    ...personagem,
    nivel,
    respostas: { ...personagem.respostas, ...Object.fromEntries(deAntes) },
    pvPorNivel: personagem.pvPorNivel.slice(0, Math.max(0, nivel - 1)),
    pvFixosAte: personagem.pvFixosAte && Math.min(personagem.pvFixosAte, nivel),
    metodoPv: nivel > 1 ? personagem.metodoPv : undefined,
  };
  const depois = montarFicha(novo, catalogo);
  novo.respostas = respostasDe(novo, depois);
  if (novo.gastos?.[DADOS_DE_VIDA]) {
    novo.gastos = {
      ...novo.gastos,
      [DADOS_DE_VIDA]: Math.min(nivel, novo.gastos[DADOS_DE_VIDA]),
    };
  }
  return {
    novo,
    antes: agora,
    depois,
    magias: semAsDe(agora, depois),
    /** As que tinham saído em uma troca, e voltam. */
    magiasQueVoltam: semAsDe(depois, agora),
  };
}
