/** O que os formulários do catálogo dividem entre si. */
import { createContext, useContext } from 'react'
import type { HabilidadeEscrita, TipoDeConteudo } from '../../../convex/dados/conteudo'
import type { Efeito, Escolha } from '../../../convex/dados/tipos'
import { ESTA, NOMES_DOS_TIPOS, chavesProprias } from '../../../convex/regras/conteudo'
import type { Catalogo } from '../../../convex/regras/ficha'
import { emNumero } from '../../../convex/regras/textos'

export type Linha = Catalogo[TipoDeConteudo][number]
export type QueDaDoCadastro = { efeitos: Efeito[]; escolhas: Escolha[] }

export type Cadastro = {
  catalogo: Catalogo
  /** As novas e as que mudaram neste formulário. */
  escritas: Record<string, HabilidadeEscrita>
  escrever: (habilidade: HabilidadeEscrita) => void
  /** As que são deste cadastro: dá para mudar o texto aqui. */
  podeMudar: (chave: string) => boolean
  /** Como jogadores de outras fichas chamam a classe em que se está mexendo. */
  listas: { chave: string; nome: string }[]
}

export const ContextoDoCadastro = createContext<Cadastro | null>(null)
export const useCadastro = () => useContext(ContextoDoCadastro)!

export const ROTA_DAS_CRIATURAS = 'criaturas'
export const TIPOS = Object.keys(NOMES_DOS_TIPOS) as TipoDeConteudo[]

export function novaChave() {
  const letras = crypto.getRandomValues(new Uint32Array(2))
  return `nova-${[...letras].map((n) => n.toString(36)).join('')}`
}

/** A habilidade como está neste formulário, ou como está no catálogo. */
export function lerHabilidade(chave: string, { escritas, catalogo }: Cadastro): HabilidadeEscrita | undefined {
  if (escritas[chave]) return escritas[chave]
  const h = catalogo.habilidades.find((x) => x.chave === chave)
  return h && soEscrita(h)
}

export function soEscrita(h: HabilidadeEscrita): HabilidadeEscrita {
  const { chave, nome, resumo, acao, usos, cd, substitui, usosSomam, porNivel, voltaNo, voltaNoCurtoDesde } = h
  return limpo({ chave, nome, resumo, acao, usos, cd, substitui, usosSomam, porNivel, voltaNo, voltaNoCurtoDesde })
}

/** Sem os campos vazios, que o Convex não aceita dentro de uma lista. */
export const limpo = <T extends object>(dados: T): T =>
  Object.fromEntries(Object.entries(dados).filter(([, x]) => x !== undefined)) as T

/** Troca uma chave por outra em todos os textos e nomes de campo. */
export function renomear<T>(algo: T, nomes: Map<string, string>): T {
  if (typeof algo === 'string') return (nomes.get(algo) ?? algo) as T
  if (Array.isArray(algo)) return algo.map((x) => renomear(x, nomes)) as T
  if (algo === null || typeof algo !== 'object') return algo
  return Object.fromEntries(Object.entries(algo).map(([c, x]) => [nomes.get(c) ?? c, renomear(x, nomes)])) as T
}

const CAMPOS_DE_TODOS = [
  '_id', '_creationTime', 'chave', 'nome', 'resumo', 'fonte', 'arquivado', 'editado', 'campanhaId', 'soDoMestre', 'dona',
]
/** Só os campos do tipo, prontos para enviar de volta. */
export const soOsDados = (linha: object) =>
  Object.fromEntries(Object.entries(linha).filter(([c]) => !CAMPOS_DE_TODOS.includes(c)))

/**
 * Uma cópia independente: as habilidades criadas pela tela vêm junto, com chaves novas,
 * e as escolhas dos talentos mudam de nome, porque a mesma ficha pode ter os dois.
 */
export function copiar(tipo: TipoDeConteudo, linha: Linha, catalogo: Catalogo) {
  let dados = structuredClone(soOsDados(linha))
  const nomes = new Map<string, string>()
  const escritas: Record<string, HabilidadeEscrita> = {}
  for (const chave of chavesProprias(dados)) {
    const h = catalogo.habilidades.find((x) => x.chave === chave)
    if (!h) continue
    const nova = novaChave()
    nomes.set(chave, nova)
    escritas[nova] = { ...soEscrita(h), chave: nova }
  }
  // A cópia de uma espada longa continua valendo para quem treinou espada longa.
  if (tipo === 'itens' && String(dados.categoria).startsWith('armas-') && !dados.base && chavesProprias(linha.chave).length === 0) {
    dados = { ...dados, base: linha.chave }
  }
  if (tipo === 'talentos') {
    for (const e of dados.escolhas as Escolha[]) nomes.set(e.chave, novaChave())
  }
  if (tipo === 'classes' && dados.conjuracao) {
    const { conjuracao } = dados
    // A lista só dela vai junto; a das classes que vieram com o app continua sendo a de lá.
    if (conjuracao.magias) nomes.set(linha.chave, ESTA)
    else dados = { ...dados, conjuracao: { ...conjuracao, lista: conjuracao.lista ?? linha.chave } }
  }
  const trocadas = Object.fromEntries(Object.entries(escritas).map(([c, h]) => [c, renomear(h, nomes)]))
  return { dados: renomear(dados, nomes), escritas: trocadas as typeof escritas }
}

/** Vazio vira NaN, para o aviso dizer qual campo falta. */
export function lerNumero(texto: string) {
  if (texto.trim() === '') return NaN
  const n = Number(texto.trim().replace(',', '.').replace('−', '-'))
  // Com letras no meio não é vazio: nenhum campo aceita, e o aviso aparece.
  return Number.isNaN(n) ? -Infinity : n
}
export const escreverNumero = (n: number | null | undefined) =>
  n === undefined || n === null || !Number.isFinite(n) ? '' : emNumero(n)

/** O que foi começado e não foi salvo volta quando o formulário abre de novo, neste aparelho. */
export const rascunho = {
  ler<T>(chave: string): T | null {
    try { return JSON.parse(localStorage.getItem(chave) ?? 'null') } catch { return null }
  },
  /** Os começados de um tipo: "novo" ou o id de quem estava sendo mudado. */
  listar(inicio: string): string[] {
    try { return Object.keys(localStorage).filter((c) => c.startsWith(inicio)).map((c) => c.slice(inicio.length)) } catch { return [] }
  },
  guardar(chave: string, valor: unknown) {
    try {
      if (valor === null) localStorage.removeItem(chave)
      else localStorage.setItem(chave, JSON.stringify(valor))
    } catch { /* sem espaço para guardar, só perde o rascunho */ }
  },
}
