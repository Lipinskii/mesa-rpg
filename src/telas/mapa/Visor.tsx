import { useEffect, useRef, useState } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import type { Medidas, Ponto } from '../../../convex/regras/mapa'

const ZOOM_MAXIMO = 10

type Vista = { zoom: number; x: number; y: number }
const INTEIRO: Vista = { zoom: 1, x: 0, y: 0 }
/** Até aqui, em pontos da tela, um dedo que tremeu ainda é um toque. */
export const TREMIDA = 6

/** Quem risca recebe o ponto na imagem e quanto dela cabe em um ponto da tela. */
export type Riscar = {
  comecar: (em: Ponto, ponto: number) => void
  mover: (em: Ponto, ponto: number) => void
  terminar: (ponto: number) => void
  cancelar: () => void
}

/** O mapa que dá para arrastar e aproximar. Os filhos são desenhados por cima, nas medidas da imagem. */
function Visor({ url, nome, medidas, aoTocar, riscar, embaixo, botao, esperando, children }: {
  url: string | null
  nome: string
  medidas: Medidas
  /** Um toque no mapa, nas medidas da imagem. */
  aoTocar?: (ponto: Ponto) => void
  /** Com isto, um dedo risca em vez de andar pelo mapa. */
  riscar?: Riscar
  /** Fica junto dos botões, também com o mapa ampliado. */
  embaixo?: ReactNode
  botao?: ReactNode
  /** A imagem ainda está sendo preparada. */
  esperando?: boolean
  /** Quando é uma função, recebe quanto da imagem cabe em um ponto da tela. */
  children?: ReactNode | ((ponto: number) => ReactNode)
}) {
  const caixa = useRef<HTMLDivElement>(null)
  const dedos = useRef(new Map<number, Ponto>())
  const toque = useRef<Ponto | null>(null) // some quando vira arrasto
  const naMiniatura = useRef(false) // um dedo só, em cima de uma: o mapa fica parado
  const riscando = useRef(false)
  const [area, setArea] = useState({ largura: 0, altura: 0 })
  // Cada imagem tem a sua vista e a sua falha: ao trocar de página, a nova começa inteira.
  const [vistaDe, setVistaDe] = useState({ url, vista: INTEIRO })
  const [queFalhou, setQueFalhou] = useState<string | null>(null)
  const vista = vistaDe.url === url ? vistaDe.vista : INTEIRO
  const falhou = url !== null && queFalhou === url
  const setVista = (nova: (v: Vista) => Vista) =>
    setVistaDe((v) => ({ url, vista: nova(v.url === url ? v.vista : INTEIRO) }))
  const [cheio, setCheio] = useState(false)

  const risca = riscar !== undefined
  const inteiro = Math.min(area.largura / medidas.largura, area.altura / medidas.altura) || 0
  const base = { largura: medidas.largura * inteiro, altura: medidas.altura * inteiro }

  /** Não deixa o mapa sair da caixa; centraliza quando sobra espaço. */
  function dentro({ zoom, x, y }: Vista): Vista {
    const eixo = (posicao: number, total: number, tamanho: number) =>
      tamanho <= total ? (total - tamanho) / 2 : Math.min(0, Math.max(total - tamanho, posicao))
    return {
      zoom,
      x: eixo(x, area.largura, base.largura * zoom),
      y: eixo(y, area.altura, base.altura * zoom),
    }
  }

  function aproximar(vezes: number, em: Ponto = { x: area.largura / 2, y: area.altura / 2 }, andou: Ponto = { x: 0, y: 0 }) {
    setVista((v) => {
      const atual = dentro(v)
      const zoom = Math.min(ZOOM_MAXIMO, Math.max(1, atual.zoom * vezes))
      const r = zoom / atual.zoom
      return dentro({ zoom, x: em.x - (em.x - atual.x) * r + andou.x, y: em.y - (em.y - atual.y) * r + andou.y })
    })
  }

  useEffect(() => {
    const alvo = caixa.current
    if (!alvo) return
    const olho = new ResizeObserver(() => setArea({ largura: alvo.clientWidth, altura: alvo.clientHeight }))
    olho.observe(alvo)
    return () => olho.disconnect()
  }, [])

  // O React não deixa segurar a rolagem da página, por isso a roda é ouvida direto.
  useEffect(() => {
    const alvo = caixa.current
    if (!alvo) return
    const rodar = (e: WheelEvent) => {
      e.preventDefault()
      const canto = alvo.getBoundingClientRect()
      aproximar(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), { x: e.clientX - canto.left, y: e.clientY - canto.top })
    }
    alvo.addEventListener('wheel', rodar, { passive: false })
    return () => alvo.removeEventListener('wheel', rodar)
  })

  // Com o mapa inteiro à vista, um dedo rola a página. Dois dedos, ou um na miniatura, são do mapa.
  useEffect(() => {
    const alvo = caixa.current
    if (!alvo) return
    const doisDedos = (e: TouchEvent) => {
      // Riscando, nada do toque fica para o navegador. Sem isso, ele engole o toque seguinte em um botão.
      const pegou = e.target instanceof Element && e.target.closest('.movel')
      if ((e.touches.length > 1 || pegou || risca) && e.cancelable) e.preventDefault()
    }
    alvo.addEventListener('touchstart', doisDedos, { passive: false })
    alvo.addEventListener('touchmove', doisDedos, { passive: false })
    return () => {
      alvo.removeEventListener('touchstart', doisDedos)
      alvo.removeEventListener('touchmove', doisDedos)
    }
  }, [risca])

  useEffect(() => {
    if (!cheio) return
    const sair = (e: KeyboardEvent) => { if (e.key === 'Escape') setCheio(false) }
    document.addEventListener('keydown', sair)
    return () => document.removeEventListener('keydown', sair)
  }, [cheio])

  const local = (e: PointerEvent): Ponto => {
    const canto = caixa.current!.getBoundingClientRect()
    return { x: e.clientX - canto.left, y: e.clientY - canto.top }
  }

  function descer(e: PointerEvent) {
    caixa.current!.setPointerCapture(e.pointerId)
    dedos.current.set(e.pointerId, local(e))
    if (riscar) {
      toque.current = null
      const em = naImagem(local(e))
      if (dedos.current.size === 1 && e.button === 0 && estaNela(em)) {
        riscando.current = true
        riscar.comecar(em, 1 / (inteiro * zoom))
      } else if (riscando.current) {
        // Chegou o segundo dedo: era zoom, e não um risco.
        riscando.current = false
        riscar.cancelar()
      }
      return
    }
    naMiniatura.current = dedos.current.size === 1 && e.target instanceof Element && !!e.target.closest('.movel')
    toque.current = dedos.current.size === 1 && !naMiniatura.current ? local(e) : null
  }

  function mexer(e: PointerEvent) {
    const antes = dedos.current.get(e.pointerId)
    if (!antes) return
    const agora = local(e)
    const outro = [...dedos.current].find(([id]) => id !== e.pointerId)?.[1]
    dedos.current.set(e.pointerId, agora)
    if (toque.current && Math.hypot(agora.x - toque.current.x, agora.y - toque.current.y) > TREMIDA) toque.current = null
    if (riscando.current) return riscar?.mover(naImagem(agora), 1 / (inteiro * zoom))
    if (naMiniatura.current) return
    if (!outro) {
      aproximar(1, agora, { x: agora.x - antes.x, y: agora.y - antes.y })
      return
    }
    const distancia = (p: Ponto) => Math.max(1, Math.hypot(p.x - outro.x, p.y - outro.y))
    aproximar(
      distancia(agora) / distancia(antes),
      { x: (agora.x + outro.x) / 2, y: (agora.y + outro.y) / 2 },
      { x: (agora.x - antes.x) / 2, y: (agora.y - antes.y) / 2 },
    )
  }

  const { zoom, x, y } = dentro(vista)
  const naImagem = (p: Ponto): Ponto => ({ x: (p.x - x) / (inteiro * zoom), y: (p.y - y) / (inteiro * zoom) })
  const estaNela = (p: Ponto) => p.x >= 0 && p.y >= 0 && p.x <= medidas.largura && p.y <= medidas.altura

  function soltar(e: PointerEvent) {
    const em = toque.current
    dedos.current.delete(e.pointerId)
    toque.current = null
    if (riscando.current) {
      riscando.current = false
      if (e.type === 'pointerup') riscar?.terminar(1 / (inteiro * zoom))
      else riscar?.cancelar()
      return
    }
    if (!em || e.type !== 'pointerup' || !inteiro) return
    const ponto = naImagem(em)
    if (estaNela(ponto)) aoTocar?.(ponto)
  }

  return (
    <div className={cheio ? 'visor cheio' : 'visor'}>
      <div
        ref={caixa}
        className="visor-caixa"
        style={{
          aspectRatio: cheio ? undefined : `${medidas.largura} / ${medidas.altura}`,
          cursor: riscar ? 'crosshair' : undefined,
          touchAction: cheio || riscar || zoom > 1 ? 'none' : 'pan-y',
        }}
        onPointerDown={descer}
        onPointerMove={mexer}
        onPointerUp={soltar}
        onPointerCancel={soltar}
      >
        <div
          className="visor-mapa"
          style={{ width: base.largura * zoom, height: base.altura * zoom, transform: `translate(${x}px, ${y}px)` }}
        >
          {url && !falhou && <img src={url} alt={nome} draggable={false} onError={() => setQueFalhou(url)} />}
          <svg viewBox={`0 0 ${medidas.largura} ${medidas.altura}`} aria-hidden="true">
            {typeof children === 'function' ? inteiro > 0 && children(1 / (inteiro * zoom)) : children}
          </svg>
        </div>
        {esperando && <p className="visor-erro" role="status">Abrindo…</p>}
        {!esperando && (falhou || !url) && <p className="aviso visor-erro" role="alert">A imagem não abriu. Confira a internet e recarregue a página.</p>}
      </div>
      <div className="visor-lado">
      {embaixo}
      <div className="visor-botoes">
        <button type="button" className="discreto" aria-label="Afastar" onClick={() => aproximar(1 / 1.5)}>−</button>
        <button type="button" className="discreto" aria-label="Aproximar" onClick={() => aproximar(1.5)}>+</button>
        <button type="button" className="discreto" onClick={() => setVista(() => INTEIRO)}>Ver inteiro</button>
        <button type="button" className="discreto" onClick={() => setCheio(!cheio)}>
          {cheio ? 'Fechar' : 'Ampliar'}
        </button>
        {botao}
      </div>
      </div>
    </div>
  )
}

export default Visor
