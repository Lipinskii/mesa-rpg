/** O que um descanso recupera. A tela mostra antes, e o servidor refaz a conta ao confirmar. */
import { CONVOCAM } from "./companheiros";
import { estaMorto } from "./estados";
import type { Doc } from "../_generated/dataModel";
import type { Catalogo } from "./ficha";
import { montarFicha } from "./ficha";
import { habilidadesNaMesa } from "./habilidades";
import { comSinal } from "./textos";

type Personagem = Doc<"personagens">;
export type TipoDeDescanso = "curto" | "longo";

/** O que o descanso mexe. Serve também para desfazer. */
export type Estado = {
  pvAtual?: number;
  pvTemporario?: number;
  gastos?: Record<string, number>;
  exaustao?: number;
  trocaLiberada?: boolean;
};

export type Pedido = {
  tipo: TipoDeDescanso;
  /** Quantos dados de vida gastar, só no curto. */
  dados: number;
  /** A soma do que saiu nos dados, sem a Constituição. */
  soma: number;
  /** Comeu e bebeu: só assim o descanso longo tira exaustão. */
  alimentado: boolean;
};

export const DADOS_DE_VIDA = "dados-de-vida";

export const estadoDe = (p: Estado): Estado => ({
  pvAtual: p.pvAtual,
  pvTemporario: p.pvTemporario,
  gastos: p.gastos,
  exaustao: p.exaustao,
  trocaLiberada: p.trocaLiberada,
});

export const dadosDeVidaQueRestam = (p: Pick<Personagem, "nivel" | "gastos">) =>
  Math.max(0, p.nivel - (p.gastos?.[DADOS_DE_VIDA] ?? 0));

/** Só dá para desfazer enquanto nada mudou depois do descanso. */
export function podeDesfazer(p: Pick<Personagem, "descanso"> & Estado): boolean {
  if (!p.descanso) return false;
  const { depois } = p.descanso;
  const agora = estadoDe(p);
  const iguais = (a: Record<string, number> = {}, b: Record<string, number> = {}) =>
    [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => (a[k] ?? 0) === (b[k] ?? 0));
  return (
    agora.pvAtual === depois.pvAtual &&
    (agora.pvTemporario ?? 0) === (depois.pvTemporario ?? 0) &&
    (agora.exaustao ?? 0) === (depois.exaustao ?? 0) &&
    !!agora.trocaLiberada === !!depois.trocaLiberada &&
    iguais(agora.gastos, depois.gastos)
  );
}

/** No longo, a pessoa dorme. No curto, passa a 1 hora das magias que trazem criaturas. */
export const magiaQueAcaba = ({ concentracao }: Pick<Doc<"personagens">, "concentracao">, tipo: TipoDeDescanso) =>
  concentracao && (tipo === "longo" || concentracao.magia in CONVOCAM) ? concentracao : undefined;

export function calcularDescanso(
  personagem: Personagem,
  adicionadas: Parameters<typeof habilidadesNaMesa>[2],
  catalogo: Catalogo,
  { tipo, dados, soma, alimentado }: Pedido,
) {
  const curto = tipo === "curto";
  const ficha = montarFicha(personagem, catalogo);
  const dado = ficha.classe?.dadoDeVida ?? 0;
  const constituicao = ficha.mod("constituicao");
  const maximo = ficha.pv ?? 1;
  const pv = Math.min(personagem.pvAtual ?? maximo, maximo);
  const temporarios = personagem.pvTemporario ?? 0;
  const exaustao = personagem.exaustao ?? 0;
  const restam = dadosDeVidaQueRestam(personagem);

  let problema = "";
  if (estaMorto(pv, personagem.morte)) {
    problema = "Quem morreu não descansa. Se voltou à vida, marque isso primeiro.";
  } else if (!curto && pv === 0) {
    problema = "Com 0 pontos de vida, o descanso longo não vale. Recupere ao menos 1 antes.";
  } else if (curto && (!Number.isInteger(dados) || dados < 0 || dados > restam)) {
    problema = `Você tem ${restam} ${restam === 1 ? "dado" : "dados"} de vida para gastar.`;
  } else if (curto && dados > 0 && (!Number.isInteger(soma) || soma < dados || soma > dados * dado)) {
    problema = `Digite ${dados > 1 ? "a soma" : "o resultado"}, de ${dados} a ${dados * dado}.`;
  }

  // Exaustão primeiro: ela pode devolver o máximo de PV.
  const novaExaustao = !curto && alimentado ? Math.max(0, exaustao - 1) : exaustao;
  const novoMaximo =
    novaExaustao === exaustao
      ? maximo
      : (montarFicha({ ...personagem, exaustao: novaExaustao }, catalogo).pv ?? 1);
  const ganho = curto && dados > 0 && !problema ? Math.max(0, soma + dados * constituicao) : 0;
  const novoPv = curto ? Math.min(maximo, pv + ganho) : novoMaximo;
  const novosDados = curto
    ? restam - (problema ? 0 : dados)
    : Math.min(personagem.nivel, restam + Math.max(1, Math.floor(personagem.nivel / 2)));

  const recursos = [
    ...(ficha.conjuracao?.espacos ?? []).map((total, i) => ({
      recurso: `espaco:${i + 1}`,
      nome: `Espaços do ${i + 1}º círculo`,
      total,
      voltaNo: ficha.conjuracao?.pacto ? "curto" : "longo",
    })),
    ...habilidadesNaMesa(ficha, catalogo, adicionadas, personagem.habilidadesRemovidas).flatMap(
      (h) => (h.usos ? [{ ...h.usos, nome: h.nome }] : []),
    ),
  ];
  const gastos: Record<string, number> = curto ? { ...personagem.gastos } : {};
  const mudancas: { nome: string; de: string; para: string }[] = [];
  const mudou = (nome: string, de: number, para: number) => {
    if (de !== para) mudancas.push({ nome, de: String(de), para: String(para) });
  };
  mudou("Pontos de vida", pv, novoPv);
  mudou("PV temporários", temporarios, curto ? temporarios : 0);
  mudou("Dados de vida", restam, novosDados);
  mudou("Exaustão", exaustao, novaExaustao);
  for (const { recurso, nome, total, voltaNo } of recursos) {
    if (curto && voltaNo !== "curto") continue;
    mudou(nome, Math.max(0, total - (personagem.gastos?.[recurso] ?? 0)), total);
    delete gastos[recurso];
  }
  // No nível 20, o feiticeiro recupera alguns pontos também no descanso curto.
  const pontos = recursos.find((r) => r.recurso === "habilidade:pontos-de-feiticaria");
  const temRestauracao = ficha.partes.some((p) =>
    p.efeitos.some((e) => e.tipo === "habilidade" && e.habilidade === "restauracao-mistica"),
  );
  if (curto && pontos && temRestauracao && !ficha.removidas.includes("restauracao-mistica")) {
    const gastosAntes = Math.min(pontos.total, gastos[pontos.recurso] ?? 0);
    const gastosAgora = Math.max(0, gastosAntes - 4);
    mudou(pontos.nome, pontos.total - gastosAntes, pontos.total - gastosAgora);
    gastos[pontos.recurso] = gastosAgora;
  }
  const dadosGastos = personagem.nivel - novosDados;
  if (dadosGastos > 0) gastos[DADOS_DE_VIDA] = dadosGastos;
  else delete gastos[DADOS_DE_VIDA];

  const prepara = !!ficha.conjuracao?.prepara;
  const depois: Estado = {
    pvAtual: novoPv,
    pvTemporario: curto ? temporarios : 0,
    gastos,
    exaustao: novaExaustao,
    trocaLiberada: curto || !prepara ? personagem.trocaLiberada : true,
  };

  const notas: string[] = [];
  if (ganho > 0 || (curto && dados > 0 && !problema)) {
    notas.push(
      `Recupera ${ganho} PV: ${soma} dos dados e ${comSinal(dados * constituicao)} de Constituição.${
        pv + ganho > maximo ? ` Só ${maximo - pv === 1 ? "cabe" : "cabem"} ${maximo - pv}, até o máximo.` : ""
      }`,
    );
  }
  const recuperar = recursos.find((r) =>
    ["habilidade:recuperacao-natural", "habilidade:recuperacao-arcana"].includes(r.recurso),
  );
  if (curto && recuperar && recuperar.total > (personagem.gastos?.[recuperar.recurso] ?? 0)) {
    notas.push(`Você ainda pode usar ${recuperar.nome}, na aba Habilidades.`);
  }
  const acaba = !problema && magiaQueAcaba(personagem, tipo);
  if (acaba) notas.push(`${acaba.nome} acaba, porque a concentração não dura o descanso inteiro.`);
  if (!curto && prepara) notas.push("Depois dele, você pode trocar as magias preparadas.");
  if (!curto && pv === 0) {
    notas.push("Pelas regras, é preciso ter ao menos 1 PV no começo do descanso longo.");
  }
  return { problema, dado, restam, mudancas, notas, prepara, depois };
}
