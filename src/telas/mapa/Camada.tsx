import type { PointerEvent } from 'react'
import { centroDa, siglaDe } from '../../../convex/regras/mapa'
import type { Casa, Grade, Ponto } from '../../../convex/regras/mapa'
import type { Miniatura } from './miniatura'

export type Regua = { de: Ponto; ate: Ponto; texto: string; passou?: boolean; longe?: boolean; noMeio?: boolean }

/** As grandes ficam embaixo das pequenas; quem está na vez, por cima; os caídos, por baixo. */
const altura = (m: Miniatura) => (m.caido ? 0 : m.naVez ? 3 : m.inimigo ? 1 : 2) - m.casas * 4

/** Só desenha. Quem mexe é o MapaDaMesa; a TV usa sem nada para tocar. */
function Camada({ lista, grade, ponto = 0, escolhida, regua, levando, pegar }: {
  lista: Miniatura[]
  grade: Grade
  /** Quanto da imagem cabe em um ponto da tela, para o dedo acertar as pequenas. */
  ponto?: number
  escolhida?: string
  /** Uma linha com a distância escrita na ponta. */
  regua?: Regua | null
  /** A que está sendo arrastada, onde o dedo está e o quadrado em que vai cair. */
  levando?: { id: string; em: Ponto; casa: Casa } | null
  pegar?: (e: PointerEvent<SVGGElement>, m: Miniatura) => void
}) {
  const { lado } = grade
  const traco = lado * 0.06
  const canto = (casa: Casa, casas: number) => {
    const centro = centroDa(grade, casa, casas)
    const total = lado * casas
    return { x: centro.x - total / 2, y: centro.y - total / 2, width: total, height: total }
  }
  const noMapa = lista
    .flatMap((m) => (m.lugar ? [{ ...m, lugar: m.lugar }] : []))
    .sort((a, b) => altura(a) - altura(b))

  /** Quem divide o quadrado fica menor e lado a lado, para nenhuma sumir. */
  const juntas = (m: { id: string; lugar: Casa; casas: number }) => {
    if (m.casas > 1) return { x: 0, y: 0, tamanho: 1 }
    const nela = noMapa.filter((o) => o.casas === 1 && o.lugar.coluna === m.lugar.coluna && o.lugar.linha === m.lugar.linha)
    if (nela.length < 2) return { x: 0, y: 0, tamanho: 1 }
    const volta = Math.PI * (1 + (2 * nela.findIndex((o) => o.id === m.id)) / nela.length)
    return { x: Math.cos(volta) * lado * 0.24, y: Math.sin(volta) * lado * 0.24, tamanho: nela.length < 4 ? 0.58 : 0.45 }
  }
  const daMarca = noMapa.find((m) => m.id === (levando?.id ?? escolhida))
  const marcada = daMarca && canto(levando?.casa ?? daMarca.lugar, daMarca.casas)

  // Ao medir, o texto fica no meio da linha, para não cobrir quem está na ponta.
  const texto = regua?.noMeio
    ? { x: (regua.de.x + regua.ate.x) / 2, y: (regua.de.y + regua.ate.y) / 2 }
    : (regua?.ate ?? { x: 0, y: 0 })

  return (
    <>
      {noMapa.map((m) => m.naVez && <rect key={m.id} className="casa-da-vez" {...canto(m.lugar, m.casas)} strokeWidth={traco * 1.5} />)}
      {marcada && (
        <>
          <rect className="casa-marcada sombra" {...marcada} strokeWidth={traco * 2.5} />
          <rect className="casa-marcada" {...marcada} strokeWidth={traco * 1.3} />
        </>
      )}
      {noMapa.map((m) => m.caminho.length > 1 && (
        <polyline
          key={m.id}
          className="caminho"
          points={m.caminho.map((c) => { const p = centroDa(grade, c, m.casas); return `${p.x},${p.y}` }).join(' ')}
          strokeWidth={traco * 1.6}
          strokeDasharray={`${traco * 3} ${traco * 2.4}`}
        />
      ))}
      {noMapa.map((m) => {
        const centro = centroDa(grade, m.lugar, m.casas)
        const vizinhas = juntas(m)
        const levada = levando?.id === m.id
        const { x, y } = levada ? levando.em : { x: centro.x + vizinhas.x, y: centro.y + vizinhas.y }
        const raio = lado * (m.casas / 2 - 0.08) * (levada ? 1 : vizinhas.tamanho)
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
            {ponto > 0 && <circle className="alcance" r={Math.max((lado * m.casas) / 2, 13 * ponto)} />}
            <circle r={raio} strokeWidth={traco * (m.meu || m.id === escolhida ? 1.8 : 1)} />
            {m.caido && <path d={`M${-raio * 0.7} ${-raio * 0.7}L${raio * 0.7} ${raio * 0.7}M${raio * 0.7} ${-raio * 0.7}L${-raio * 0.7} ${raio * 0.7}`} strokeWidth={traco} />}
            <text fontSize={raio * (sigla.length > 2 ? 0.8 : 1)}>{sigla}</text>
          </g>
        )
      })}
      {regua && (
        <g className={regua.passou ? 'regua passou' : 'regua'}>
          <line x1={regua.de.x} y1={regua.de.y} x2={regua.ate.x} y2={regua.ate.y} strokeWidth={Math.max(traco, 2 * ponto)} />
          <circle cx={regua.de.x} cy={regua.de.y} r={Math.max(lado * 0.07, 2 * ponto)} />
          <circle cx={regua.ate.x} cy={regua.ate.y} r={Math.max(lado * 0.07, 2 * ponto)} />
          {/* Acima do dedo, e para baixo quando não cabe em cima. */}
          <text
            x={texto.x}
            y={texto.y + (texto.y > (regua.longe ? 64 : 34) * ponto ? -1 : 1) * (regua.longe ? 48 : 20) * ponto}
            fontSize={18 * ponto}
          >
            {regua.texto}
          </text>
        </g>
      )}
    </>
  )
}

export default Camada
