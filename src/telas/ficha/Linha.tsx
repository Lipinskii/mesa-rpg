import type { ReactNode } from 'react'

/** Uma linha que abre a caixa amarela com a explicação. Tocar de novo fecha. */
export function Linha(props: {
  nome: string
  detalhe?: string
  direita?: string
  aberta: boolean
  aoTocar: () => void
  children: ReactNode
}) {
  return (
    <div className="linha-ficha">
      <button type="button" aria-expanded={props.aberta} onClick={props.aoTocar}>
        <span>
          <strong>{props.nome}</strong>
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
