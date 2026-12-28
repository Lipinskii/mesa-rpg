import { useState } from 'react'
import type { ReactNode } from 'react'
import type { EscolhaPronta } from '../../../convex/regras/ficha'
import { useRecolher } from './useRecolher'

/** Um título com o conteúdo embaixo, como "Perícias da classe — 2 de 4". */
export function Bloco(props: {
  titulo?: string
  nota?: string
  notaOk?: boolean
  explica?: ReactNode
  children?: ReactNode
  id?: string
}) {
  return (
    <section className="bloco" id={props.id}>
      {props.titulo && (
        <div className="bloco-topo">
          <h2>{props.titulo}</h2>
          {props.nota && <span className={props.notaOk ? 'nota ok' : 'nota'}>{props.nota}</span>}
        </div>
      )}
      {props.children}
      {props.explica && <div className="suave">{props.explica}</div>}
    </section>
  )
}

export function Cartao(props: {
  nome: string
  detalhe?: string
  extra?: string
  ativo: boolean
  desativado?: boolean
  aoTocar: () => void
}) {
  return (
    <button
      type="button"
      className="opcao"
      aria-pressed={props.ativo}
      disabled={props.desativado}
      onClick={props.aoTocar}
    >
      <strong>{props.nome}</strong>
      {props.detalhe && <span className="suave">{props.detalhe}</span>}
      {props.extra && <span className="extra">{props.extra}</span>}
    </button>
  )
}

export function Chip(props: {
  nome: string
  ativo: boolean
  desativado?: boolean
  aoTocar: () => void
}) {
  return (
    <button
      type="button"
      className="chip"
      aria-pressed={props.ativo}
      disabled={props.desativado}
      onClick={props.aoTocar}
    >
      {props.nome}
    </button>
  )
}

export function VerTodas(props: { quantas: number; aoAbrir: () => void }) {
  return (
    <button type="button" className="contorno" onClick={props.aoAbrir}>
      {props.quantas === 1 ? 'Escolher outra' : 'Ver todas'}
    </button>
  )
}

/**
 * Serve para toda escolha do catálogo: idioma, perícia, truque, subclasse...
 * Com uma vaga só, tocar em outra opção troca. Com mais, é preciso desmarcar.
 */
export function EscolherAlguns(props: {
  escolha: EscolhaPronta
  explica?: string
  aoEscolher: (resposta: string[]) => void
}) {
  const { escolha } = props
  const { quantas, validas } = escolha
  const cheia = validas.length >= quantas
  const { bloco, recolhida, abrir, completou } = useRecolher(cheia, escolha.opcoes.length)

  function tocar(chave: string) {
    let novas: string[]
    if (validas.includes(chave)) novas = validas.filter((c) => c !== chave)
    else if (quantas === 1) novas = [chave]
    else novas = [...validas, chave]
    props.aoEscolher(novas)
    if (comResumo && novas.length === quantas) completou()
  }

  const repetidas = escolha.opcoes.filter((o) => o.jaTem)
  const livres = escolha.opcoes.filter((o) => !o.jaTem)
  const comResumo = livres.some((o) => o.resumo)
  const explicacoes = [
    props.explica,
    repetidas.length > 0 && `Você já tem: ${repetidas.map((o) => o.nome).join(', ')}.`,
  ].filter(Boolean)

  return (
    <Bloco
      id={bloco}
      titulo={escolha.titulo}
      nota={`${validas.length} de ${quantas}`}
      notaOk={validas.length === quantas}
      explica={explicacoes.join(' ')}
    >
      {livres.length === 0 && (
        <p className="aviso">Não há nada para escolher aqui. Mude a escolha que abriu esta lista.</p>
      )}
      <div className={comResumo ? 'opcoes' : 'chips'}>
        {livres.filter((o) => !comResumo || !recolhida || validas.includes(o.chave)).map((opcao) => {
          const ativo = validas.includes(opcao.chave)
          const comum = {
            nome: opcao.nome,
            ativo,
            desativado: !ativo && cheia && quantas > 1,
            aoTocar: () => tocar(opcao.chave),
          }
          return comResumo ? (
            <Cartao key={opcao.chave} {...comum} detalhe={opcao.resumo} />
          ) : (
            <Chip key={opcao.chave} {...comum} />
          )
        })}
      </div>
      {comResumo && recolhida && <VerTodas quantas={quantas} aoAbrir={abrir} />}
    </Bloco>
  )
}

/** Um número digitado. Vazio vale undefined. */
export function CampoNumero(props: {
  rotulo: string
  esconderRotulo?: boolean
  valor: number | undefined
  min?: number
  max?: number
  aoMudar: (valor: number | undefined) => void
}) {
  const [texto, setTexto] = useState(props.valor ? String(props.valor) : '')
  const { min = -Infinity, max = Infinity } = props
  const numero = Number(texto)
  const errado = texto !== '' && !(Number.isInteger(numero) && numero >= min && numero <= max)
  return (
    <label className="campo-numero">
      <span className={props.esconderRotulo ? 'so-leitor' : undefined}>{props.rotulo}</span>
      <input
        type="number"
        inputMode="numeric"
        aria-invalid={errado}
        min={props.min}
        max={props.max}
        value={texto}
        onChange={(evento) => {
          const novo = evento.target.value
          setTexto(novo)
          props.aoMudar(novo === '' || Number.isNaN(Number(novo)) ? undefined : Number(novo))
        }}
      />
      {errado && !props.esconderRotulo && (
        <span className="aviso">
          {props.max === undefined ? 'Use um número inteiro' : `De ${props.min} a ${props.max}`}
        </span>
      )}
    </label>
  )
}

export function CampoTexto(props: {
  rotulo: string
  valor: string
  aoMudar: (valor: string) => void
}) {
  const [texto, setTexto] = useState(props.valor)
  return (
    <label className="campo-texto">
      {props.rotulo}
      <input
        type="text"
        maxLength={60}
        autoComplete="off"
        value={texto}
        onChange={(evento) => {
          setTexto(evento.target.value)
          props.aoMudar(evento.target.value)
        }}
      />
    </label>
  )
}

export function Resumo({ linhas }: { linhas: [string, ReactNode][] }) {
  return (
    <dl className="resumo">
      {linhas.map(([nome, valor]) => (
        <div key={nome}>
          <dt>{nome}</dt>
          <dd>{valor}</dd>
        </div>
      ))}
    </dl>
  )
}
