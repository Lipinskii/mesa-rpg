import type { ReactNode } from 'react'
import Lapis from './Lapis'
import Triangulo from './Triangulo'

/** Uma linha que abre a caixa amarela com a explicação. Tocar de novo fecha. */
export function Linha(props: {
  nome: string
  detalhe?: string
  direita?: string
  /** O triângulo de "fora das regras", só na visão do mestre. */
  marca?: boolean
  /** O lápis de "ajuste manual", só na visão do mestre. */
  lapis?: boolean
  apagada?: boolean
  aberta: boolean
  aoTocar: () => void
  children: ReactNode
}) {
  return (
    <div className="linha-ficha">
      <button type="button" aria-expanded={props.aberta} onClick={props.aoTocar}>
        <span>
          <strong className={props.apagada ? 'suave' : undefined}>
            {props.nome} {props.marca && <Triangulo />} {props.lapis && <Lapis />}
          </strong>
          {props.detalhe && <span className="suave">{props.detalhe}</span>}
        </span>
        {props.direita && <strong className="direita">{props.direita}</strong>}
      </button>
      {props.aberta && <div className="caixa">{props.children}</div>}
    </div>
  )
}

export function Grupo(props: { titulo: string; nota?: string; children: ReactNode }) {
  return (
    <section className="grupo">
      <div className="grupo-topo">
        <h2>{props.titulo}</h2>
        {props.nota && <span className="suave">{props.nota}</span>}
      </div>
      {props.children}
    </section>
  )
}
