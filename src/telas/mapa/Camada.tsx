import type { PointerEvent } from 'react'
import { centroDa, siglaDe } from '../../../convex/regras/mapa'
import type { Casa, Grade, Ponto } from '../../../convex/regras/mapa'
import type { Miniatura } from './miniatura'

/** Quem está na vez fica por cima, e os caídos, por baixo. */
const altura = (m: Miniatura) => (m.caido ? 0 : m.naVez ? 3 : m.inimigo ? 1 : 2)

/** Só desenha. Quem mexe é o MapaDaMesa; a TV usa sem nada para tocar. */
function Camada({ lista, grade, ponto = 0, escolhida, levando, pegar }: {
  lista: Miniatura[]
  grade: Grade
  /** Quanto da imagem cabe em um ponto da tela, para o dedo acertar as pequenas. */
  ponto?: number
  escolhida?: string
  /** A que está sendo arrastada, onde o dedo está e o quadrado em que vai cair. */
  levando?: { id: string; em: Ponto; casa: Casa } | null
  pegar?: (e: PointerEvent<SVGGElement>, m: Miniatura) => void
}) {
  const { lado } = grade
  const traco = lado * 0.06
  const canto = (casa: Casa) => {
    const centro = centroDa(grade, casa)
    return { x: centro.x - lado / 2, y: centro.y - lado / 2, width: lado, height: lado }
  }
  const noMapa = lista
    .flatMap((m) => (m.lugar ? [{ ...m, lugar: m.lugar }] : []))
    .sort((a, b) => altura(a) - altura(b))

  /** Quem divide o quadrado fica menor e lado a lado, para nenhuma sumir. */
  const juntas = (m: { id: string; lugar: Casa }) => {
    const nela = noMapa.filter((o) => o.lugar.coluna === m.lugar.coluna && o.lugar.linha === m.lugar.linha)
    if (nela.length < 2) return { x: 0, y: 0, tamanho: 1 }
    const volta = Math.PI * (1 + (2 * nela.findIndex((o) => o.id === m.id)) / nela.length)
    return { x: Math.cos(volta) * lado * 0.24, y: Math.sin(volta) * lado * 0.24, tamanho: nela.length < 4 ? 0.58 : 0.45 }
  }
  const marcada = levando ? levando.casa : noMapa.find((m) => m.id === escolhida)?.lugar

  return (
    <>
      {noMapa.map((m) => m.naVez && <rect key={m.id} className="casa-da-vez" {...canto(m.lugar)} strokeWidth={traco * 1.5} />)}
      {marcada && (
        <>
          <rect className="casa-marcada sombra" {...canto(marcada)} strokeWidth={traco * 2.5} />
          <rect className="casa-marcada" {...canto(marcada)} strokeWidth={traco * 1.3} />
        </>
      )}
      {noMapa.map((m) => {
        const centro = centroDa(grade, m.lugar)
        const vizinhas = juntas(m)
        const levada = levando?.id === m.id
        const { x, y } = levada ? levando.em : { x: centro.x + vizinhas.x, y: centro.y + vizinhas.y }
        const raio = lado * 0.42 * (levada ? 1 : vizinhas.tamanho)
        const sigla = m.nome === null ? '?' : siglaDe(m.nome)
        const classes = [
          'miniatura',
          m.inimigo && 'inimigo',
          m.meu && 'minha',
          m.escondido && 'escondida',
          m.caido && 'caida',
          m.id === escolhida && 'escolhida',
          pegar && m.movel && 'movel',
        ]
        return (
          <g
            key={m.id}
            className={classes.filter(Boolean).join(' ')}
            transform={`translate(${x} ${y})`}
            onPointerDown={pegar && m.movel ? (e) => pegar(e, m) : undefined}
          >
            {ponto > 0 && <circle className="alcance" r={Math.max(lado / 2, 13 * ponto)} />}
            <circle r={raio} strokeWidth={traco * (m.meu || m.id === escolhida ? 1.8 : 1)} />
            {m.caido && <path d={`M${-raio * 0.7} ${-raio * 0.7}L${raio * 0.7} ${raio * 0.7}M${raio * 0.7} ${-raio * 0.7}L${-raio * 0.7} ${raio * 0.7}`} strokeWidth={traco} />}
            <text fontSize={raio * (sigla.length > 2 ? 0.8 : 1)}>{sigla}</text>
          </g>
        )
      })}
    </>
  )
}

export default Camada
