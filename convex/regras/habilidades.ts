/** Tudo o que o personagem sabe fazer, para a aba Habilidades e para a revisão. */
import type { Catalogo, FichaMontada } from "./ficha";
import { nomeDaResposta } from "./ficha";
import { descreverEfeito, juntar } from "./textos";

export type HabilidadeDaFicha = {
  /** Identifica a habilidade na ficha, mesmo que o nome mude. */
  chave: string;
  nome: string;
  texto: string;
  /** Uma linha curta com o que foi escolhido, como "Furtividade e Percepção". */
  escolhido?: string;
  origem: string;
  acao: "acao" | "bonus" | "reacao" | "passiva" | "especial";
};

export function habilidadesDaFicha(ficha: FichaMontada, catalogo: Catalogo): HabilidadeDaFicha[] {
  const lista: HabilidadeDaFicha[] = [];
  for (const { origem, efeitos } of ficha.partes) {
    for (const efeito of efeitos) {
      const { nome, texto } = descreverEfeito(efeito, catalogo);
      if (efeito.tipo === "habilidade") {
        const dados = catalogo.habilidades.find((h) => h.chave === efeito.habilidade);
        lista.push({
          chave: efeito.habilidade, nome, texto, origem, acao: dados?.acao ?? "passiva",
        });
      } else if (efeito.tipo === "texto") {
        lista.push({ chave: `texto:${nome}`, nome, texto, origem, acao: "passiva" });
      } else if (efeito.tipo === "pvPorNivel") {
        lista.push({
          chave: "pv-por-nivel",
          nome: "Mais pontos de vida",
          texto: `Ganha ${efeito.bonus} ponto de vida a mais por nível. Já está somado no máximo.`,
          origem,
          acao: "passiva",
        });
      }
    }
  }
  // O que se ganha escolhendo também é habilidade.
  for (const escolha of ficha.escolhas) {
    if (escolha.validas.length === 0) continue;
    const escolhido = juntar(escolha.validas.map((v) => nomeDaResposta(v, escolha, catalogo)));
    if (escolha.tipo === "especializacao") {
      lista.push({
        chave: escolha.chave,
        nome: "Especialização",
        texto: "A proficiência conta em dobro nestas escolhas. O bônus já aparece somado na aba Perícias.",
        escolhido,
        origem: escolha.origem,
        acao: "passiva",
      });
    } else if (escolha.tipo === "opcao") {
      const opcao = escolha.opcoes.find((o) => o.chave === escolha.validas[0]);
      lista.push({
        chave: escolha.chave,
        nome: escolha.titulo,
        texto: opcao?.resumo ?? "",
        escolhido,
        origem: escolha.origem,
        acao: "passiva",
      });
    }
  }
  return lista;
}
