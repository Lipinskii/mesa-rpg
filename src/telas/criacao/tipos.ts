import type { Catalogo, Escolhas, Etapa, FichaMontada } from '../../../convex/regras/ficha'

export type PropsDaEtapa = {
  escolhas: Escolhas
  ficha: FichaMontada
  catalogo: Catalogo
  salvar: (mudancas: Partial<Escolhas>) => void
}

export const NOMES: Record<Etapa, string> = {
  nome: 'Nome e nível',
  raca: 'Raça',
  classe: 'Classe',
  atributos: 'Atributos',
  pericias: 'Antecedente e perícias',
  equipamento: 'Equipamento',
  magias: 'Magias',
  revisao: 'Revisão',
}

export const AJUDAS: Record<Etapa, string> = {
  nome: 'Dá para mudar os dois até concluir a ficha.',
  raca: 'De que povo é o seu personagem.',
  classe: 'O que ele sabe fazer de melhor.',
  atributos: 'Os seis números que definem o que é fácil ou difícil para ele.',
  pericias: 'O que ele fazia antes da aventura, e no que é treinado.',
  equipamento: 'O que ele leva no começo.',
  magias: 'O que ele consegue conjurar.',
  revisao: 'Confira tudo antes de concluir.',
}
