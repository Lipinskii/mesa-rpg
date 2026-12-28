import type { numerosDaMesa } from '../../../convex/regras/mesa'

/** Para que serve cada número, em uma frase. */
export const USOS_DOS_ATRIBUTOS: Record<string, string> = {
  forca: 'Empurrar, escalar, erguer peso.',
  destreza: 'Esquivar, agir em silêncio, atacar com armas leves.',
  constituicao: 'Aguentar dano, veneno e cansaço.',
  inteligencia: 'Lembrar, investigar, deduzir.',
  sabedoria: 'Perceber detalhes e intenções.',
  carisma: 'Convencer, enganar, intimidar.',
}

export const USOS_DAS_PERICIAS: Record<string, string> = {
  acrobacia: 'Manter o equilíbrio, rolar, dar piruetas.',
  arcanismo: 'Lembrar de magias, símbolos e criaturas mágicas.',
  atletismo: 'Escalar, nadar, saltar, agarrar.',
  atuacao: 'Tocar, cantar, contar histórias para uma plateia.',
  enganacao: 'Mentir, blefar, se disfarçar na conversa.',
  furtividade: 'Passar sem ser visto nem ouvido.',
  historia: 'Lembrar de reinos, guerras e lendas.',
  intimidacao: 'Ameaçar para conseguir o que quer.',
  intuicao: 'Perceber se alguém mente ou o que pretende.',
  investigacao: 'Procurar pistas e tirar conclusões.',
  'lidar-com-animais': 'Acalmar, conduzir e entender animais.',
  medicina: 'Estabilizar um ferido, reconhecer uma doença.',
  natureza: 'Reconhecer plantas, animais e terrenos.',
  percepcao: 'Notar algo escondido, ouvir um ruído.',
  persuasao: 'Convencer com tato, boa conversa ou honestidade.',
  prestidigitacao: 'Bater carteira, esconder um objeto na mão.',
  religiao: 'Lembrar de deuses, ritos e símbolos sagrados.',
  sobrevivencia: 'Seguir rastros, caçar, se orientar.',
}

export const ACOES: Record<string, string> = {
  acao: 'Ação',
  bonus: 'Ação bônus',
  reacao: 'Reação',
  passiva: 'Sempre ativo',
  especial: 'Quando a situação permite',
}

/** Para manter a concentração depois de um golpe. */
export const bonusDeConstituicao = (numeros: ReturnType<typeof numerosDaMesa>) =>
  numeros.atributos.find((a) => a.chave === 'constituicao')?.resistencia ?? 0
