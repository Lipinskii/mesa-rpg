import { useState } from 'react'
import type { ReactNode } from 'react'
import { combina } from '../../../convex/regras/textos'
import { escreverNumero, lerNumero } from './cadastro'

export type Opcao = { chave: string; nome: string; detalhe?: string }

export function Texto(props: {
  nome: string
  valor: string
  aoMudar: (valor: string) => void
  linhas?: number
  exemplo?: string
  maximo?: number
}) {
  const comum = {
    value: props.valor,
    placeholder: props.exemplo,
    maxLength: props.maximo ?? (props.linhas ? 4000 : 80),
    onChange: (e: { target: { value: string } }) => props.aoMudar(e.target.value),
  }
  return (
    <label>
      {props.nome}
      {props.linhas ? <textarea rows={props.linhas} {...comum} /> : <input type="text" autoComplete="off" {...comum} />}
    </label>
  )
}

/** Um número, com vírgula ou sem. Vazio avisa com NaN, ou com nada se for opcional. */
export function Numero(props: {
  nome: string
  valor: number | null | undefined
  aoMudar: (valor: number) => void
  exemplo?: string
}) {
  const [texto, setTexto] = useState(escreverNumero(props.valor))
  return (
    <label>
      {props.nome}
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        maxLength={9}
        placeholder={props.exemplo}
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value)
          props.aoMudar(lerNumero(e.target.value))
        }}
      />
    </label>
  )
}

export function Selecao<T extends string>(props: {
  nome: string
  valor: T | ''
  opcoes: readonly (readonly [T | '', string])[]
  aoMudar: (valor: T) => void
}) {
  return (
    <label>
      {props.nome}
      <select value={props.valor} onChange={(e) => props.aoMudar(e.target.value as T)}>
        {props.opcoes.map(([chave, nome]) => <option key={chave} value={chave}>{nome}</option>)}
      </select>
    </label>
  )
}

export function Marcar(props: { nome: string; valor: boolean; aoMudar: (valor: boolean) => void }) {
  return (
    <label className="marcar">
      <input type="checkbox" checked={props.valor} onChange={(e) => props.aoMudar(e.target.checked)} />
      {props.nome}
    </label>
  )
}

/** Vários botões que ligam e desligam. */
export function Varios(props: {
  nome: string
  opcoes: readonly (readonly [string, string])[]
  marcados: readonly string[]
  aoMudar: (marcados: string[]) => void
}) {
  const { marcados } = props
  return (
    <div className="campo" role="group" aria-label={props.nome}>
      <strong>{props.nome}</strong>
      <div className="chips">
        {props.opcoes.map(([chave, nome]) => (
          <button
            key={chave}
            type="button"
            className="chip"
            aria-pressed={marcados.includes(chave)}
            onClick={() =>
              props.aoMudar(marcados.includes(chave) ? marcados.filter((m) => m !== chave) : [...marcados, chave])
            }
          >
            {nome}
          </button>
        ))}
      </div>
    </div>
  )
}

const ACHADOS = 8

/** Procura em uma lista longa pelo nome e devolve o que foi tocado. */
export function Procurar(props: { nome: string; opcoes: Opcao[]; aoEscolher: (chave: string) => void }) {
  const [busca, setBusca] = useState('')
  const achados = busca.trim()
    ? props.opcoes.filter((o) => combina(o.nome, busca)).sort((a, b) => a.nome.length - b.nome.length)
    : []
  return (
    <div className="procurar">
      <label>
        {props.nome}
        <input
          type="search"
          autoComplete="off"
          placeholder="Escreva parte do nome"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          // Enter não pode salvar o formulário pela metade.
          onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }}
        />
      </label>
      {busca.trim() !== '' && achados.length === 0 && <p className="suave">Nada encontrado com esse nome.</p>}
      {achados.slice(0, ACHADOS).map((o) => (
        <button
          key={o.chave}
          type="button"
          className="achado"
          onClick={() => {
            setBusca('')
            props.aoEscolher(o.chave)
          }}
        >
          <strong>{o.nome}</strong>
          {o.detalhe && <span className="suave">{o.detalhe}</span>}
        </button>
      ))}
      {achados.length > ACHADOS && <p className="suave">E mais {achados.length - ACHADOS}. Escreva mais um pouco do nome.</p>}
    </div>
  )
}

/** O que já foi posto, cada um com o botão de tirar. */
export function Postos(props: { itens: Opcao[]; aoTirar: (chave: string, posicao: number) => void }) {
  if (props.itens.length === 0) return null
  return (
    <ul className="postos">
      {props.itens.map((o, i) => (
        <li key={`${o.chave}:${i}`}>
          <span>{o.nome}</span>
          <button type="button" aria-label={`Tirar ${o.nome}`} onClick={() => props.aoTirar(o.chave, i)}>×</button>
        </li>
      ))}
    </ul>
  )
}

/** Uma peça do cadastro, com título e o botão de tirar. */
export function Peca(props: { titulo: string; aoTirar?: () => void; children?: ReactNode }) {
  return (
    <section className="peca" aria-label={props.titulo}>
      <div className="peca-topo">
        <strong>{props.titulo}</strong>
        {props.aoTirar && (
          <button type="button" className="mais-opcoes" aria-label={`Tirar ${props.titulo}`} onClick={props.aoTirar}>Tirar</button>
        )}
      </div>
      {props.children}
    </section>
  )
}

/** Uma linha que abre o que está dentro, no mesmo fundo do formulário. */
export function Dobra(props: {
  nome: string
  detalhe?: string
  aberta: boolean
  aoTocar: () => void
  children: ReactNode
}) {
  return (
    <div className="dobra">
      <button type="button" aria-expanded={props.aberta} onClick={props.aoTocar}>
        <strong>{props.nome}</strong>
        {props.detalhe && <span className="suave">{props.detalhe}</span>}
      </button>
      {props.aberta && <div>{props.children}</div>}
    </div>
  )
}
