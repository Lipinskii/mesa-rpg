/** Tudo do Livro do Jogador que não faz parte das regras gratuitas. */
import { habilidadesDoLivro } from "./habilidades";
import { magiasDoLivro } from "./magias";
import { antecedentesDoLivro, itensDoLivro, racasDoLivro } from "./origens";
import { subclassesDoLivro } from "./subclasses";
import { talentosDoLivro } from "./talentos";

export const FONTE_DO_LIVRO = "Livro do Jogador";

export const livroDoJogador = {
  racas: racasDoLivro,
  habilidades: habilidadesDoLivro,
  subclasses: subclassesDoLivro,
  itens: itensDoLivro,
  magias: magiasDoLivro,
  antecedentes: antecedentesDoLivro,
  talentos: talentosDoLivro,
};
