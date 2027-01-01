/** O que dá para adicionar em uma raça, um talento ou um nível, e como cada coisa começa. */
import type { Efeito, Escolha } from '../../../convex/dados/tipos'
import { pericias } from '../../../convex/dados/pericias'
import { ATRIBUTOS } from '../../../convex/regras/textos'
import type { Atributos } from '../../../convex/regras/atributos'
import { novaChave } from './cadastro'

export type Atributo = keyof Atributos
export const atributos = ATRIBUTOS.map(({ chave, nome }) => [chave, nome] as [Atributo, string])
export const todasAsPericias = Object.entries(pericias).map(([chave, { nome }]) => [chave, nome] as const)

/** Estas aparecem juntas em um bloco só, mesmo sendo várias. */
export const JUNTOS = ['atributo', 'proficiencia', 'resistencia', 'idioma', 'magiaNaLista'] as const
export type Junto = (typeof JUNTOS)[number]
export const ehJunto = (e: Efeito): e is Extract<Efeito, { tipo: Junto }> =>
  // O que passa de 20 é raro, e fica separado para não se perder.
  (JUNTOS as readonly string[]).includes(e.tipo) && !(e.tipo === 'atributo' && e.maximo !== undefined)

export const SEMPRE = [
  ['habilidade-nova', 'Habilidade, escrita por você'],
  ['habilidade-pronta', 'Habilidade que já existe no app'],
  ['atributo', 'Mais pontos em atributos'],
  ['proficiencia', 'Proficiência em perícia, arma, armadura ou ferramenta'],
  ['resistencia', 'Proficiência em teste de resistência'],
  ['idioma', 'Idioma'],
  ['magia', 'Magia ou truque'],
  ['magiaNaLista', 'Magias a mais na lista da classe'],
  ['deslocamentoExtra', 'Mais deslocamento'],
  ['pvPorNivel', 'Mais vida por nível'],
  ['ca', 'CA sem armadura'],
  ['iniciativa', 'Bônus na iniciativa'],
  ['percepcaoPassiva', 'Bônus na Percepção passiva'],
  ['somaNasResistencias', 'Um atributo soma em todas as resistências'],
  ['desarmado', 'Dado do soco'],
  ['maisUsos', 'Mais usos de uma habilidade'],
] as const
export const ESCOLHER = [
  ['opcao-habilidade', 'Uma habilidade entre várias'],
  ['pericia', 'Perícias'],
  ['idioma-escolha', 'Idiomas'],
  ['ferramenta', 'Ferramentas, instrumentos ou armas'],
  ['pericia-ou-ferramenta', 'Perícias ou ferramentas'],
  ['idioma-ou-ferramenta', 'Idiomas ou ferramentas'],
  ['especializacao', 'Especialização: dobro da proficiência'],
  ['truque', 'Truques'],
  ['magia-escolha', 'Magias'],
  ['opcao-atributo', 'Um atributo para subir'],
  ['melhoria', 'Atributo ou talento'],
  ['talento', 'Um talento'],
] as const
export type Adicao = (typeof SEMPRE)[number][0] | (typeof ESCOLHER)[number][0]

/** O efeito em branco. Os que só abrem um bloco ou pedem uma habilidade não passam por aqui. */
export function efeitoNovo(tipo: Adicao): Efeito | null {
  // Sem habilidade ao lado, vale sempre, e a ficha explica sozinha.
  const habilidade = ''
  switch (tipo) {
    case 'magia': return { tipo, magia: '' }
    case 'deslocamentoExtra': return { tipo, metros: 3, habilidade, comPesada: true }
    case 'pvPorNivel': return { tipo, bonus: 1 }
    case 'ca': return { tipo, base: 13, somar: ['destreza'] }
    case 'iniciativa': return { tipo, bonus: 1, habilidade }
    case 'percepcaoPassiva': return { tipo, bonus: 5, habilidade }
    case 'somaNasResistencias': return { tipo, atributo: 'carisma', habilidade }
    case 'desarmado': return { tipo, dado: '1d4', habilidade }
    case 'maisUsos': return { tipo, habilidade, quantos: 1 }
    default: return null
  }
}

export const umDestes = (quais: string[], bonus: number) => ({
  opcoes: quais,
  efeitosPorOpcao: Object.fromEntries(
    quais.map((a) => [a, [{ tipo: 'atributo' as const, atributo: a as Atributo, bonus }]]),
  ),
})

export function escolhaNova(tipo: Adicao): Escolha | null {
  const chave = novaChave()
  switch (tipo) {
    case 'opcao-habilidade':
      return { chave, titulo: 'Escolha uma habilidade', tipo: 'opcao', quantas: 1, daHabilidade: true, opcoes: [] }
    case 'opcao-atributo':
      return {
        chave, titulo: 'Qual atributo sobe?', tipo: 'opcao', quantas: 1,
        ...umDestes(atributos.map(([a]) => a), 1),
      }
    case 'pericia':
      return { chave, titulo: 'Perícias', tipo, quantas: 2, opcoes: todasAsPericias.map(([p]) => p) }
    case 'idioma-escolha': return { chave, titulo: 'Idiomas', tipo: 'idioma', quantas: 1 }
    case 'ferramenta': return { chave, titulo: 'Ferramentas', tipo, quantas: 1, categorias: ['ferramentas'] }
    case 'pericia-ou-ferramenta': return { chave, titulo: 'Perícias ou ferramentas', tipo, quantas: 2 }
    case 'idioma-ou-ferramenta': return { chave, titulo: 'Idiomas ou ferramentas', tipo, quantas: 2 }
    case 'especializacao': return { chave, titulo: 'Especialização: dobro da proficiência', tipo, quantas: 2 }
    case 'truque': return { chave, titulo: 'Truques', tipo, quantas: 1, classe: 'mago' }
    case 'magia-escolha': return { chave, titulo: 'Magias', tipo: 'magia', quantas: 1, classe: 'mago', circulo: 1 }
    case 'melhoria': return { chave, titulo: 'Atributo ou talento', tipo, quantas: 2 }
    case 'talento': return { chave, titulo: 'Talento', tipo: 'melhoria', quantas: 2, soTalento: true }
    default: return null
  }
}

/** Como mostrar uma escolha de opções, conforme o que ela guarda. */
export function jeitoDaOpcao(e: Escolha): 'habilidades' | 'atributos' | 'outro' {
  if (e.daHabilidade) return e.efeitosPorOpcao || e.requisitos ? 'outro' : 'habilidades'
  const soAtributos = (e.opcoes ?? []).every((o) => {
    const efeitos = e.efeitosPorOpcao?.[o] ?? []
    return atributos.some(([a]) => a === o) && efeitos.length === 1 && efeitos[0].tipo === 'atributo'
  })
  return soAtributos && e.efeitosPorOpcao ? 'atributos' : 'outro'
}
