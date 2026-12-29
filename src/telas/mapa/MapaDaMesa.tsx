import { useState } from 'react'
import type { PointerEvent } from 'react'
import { useMutation, useQuery } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { nomeDoTurno } from '../../../convex/regras/combate'
import { casaEm, centroDa, gradeDe } from '../../../convex/regras/mapa'
import type { Casa, Ponto } from '../../../convex/regras/mapa'
import { mensagemDeErro } from '../../erros'
import Camada from './Camada'
import { nomeDa } from './miniatura'
import type { Miniatura } from './miniatura'
import Visor, { TREMIDA } from './Visor'

type Mapa = NonNullable<FunctionReturnType<typeof api.mapas.daMesa>>
type Arrasto = { id: string; em: Ponto; casa: Casa }

/** O mapa com as miniaturas. Dá para arrastar, ou tocar na miniatura e depois no quadrado. */
function MapaDaMesa({ campanhaId, mapa, mestre }: {
  campanhaId: Id<'campanhas'>
  mapa: Mapa
  mestre?: boolean
}) {
  const dados = useQuery(api.mapas.miniaturas, { campanhaId })
  const mover = useMutation(api.mapas.moverMiniatura)
  const [erro, setErro] = useState('')
  const [tocada, setTocada] = useState<string | null>(null)
  const [levando, setLevando] = useState<Arrasto | null>(null)
  // Onde soltei, até o servidor confirmar. Sem isso ela pularia de volta por um instante.
  const [indo, setIndo] = useState<Record<string, { lugar: Casa | null } | undefined>>({})

  const grade = gradeDe(mapa)
  const lista = (dados?.lista ?? []).map((m) => ({ ...m, ...indo[m.id] }))
  const fora = lista.filter((m) => !m.lugar)
  const minhas = lista.filter((m) => m.meu)
  // O jogador com uma miniatura só, ainda fora do mapa, já pode tocar onde quer ficar.
  const sozinha = !mestre && minhas.length === 1 && !minhas[0].lugar ? minhas[0].id : null
  const escolhida = lista.find((m) => m.id === (tocada ?? sozinha))

  async function levar(m: Miniatura, casa: Casa | null) {
    const destino = { lugar: casa }
    setErro('')
    setIndo((v) => ({ ...v, [m.id]: destino }))
    // O mestre costuma colocar o grupo todo: depois de uma, a próxima já fica escolhida.
    const seguinte = !m.lugar && casa ? fora.find((o) => o.id !== m.id && o.grupo !== null && o.grupo === m.grupo) : undefined
    setTocada(seguinte?.id ?? null)
    try {
      await mover({ combatenteId: m.id, mapaId: mapa._id, casa: casa ?? undefined })
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
    }
    // Se ela já andou de novo, vale o movimento mais novo.
    setIndo((v) => (v[m.id] === destino ? { ...v, [m.id]: undefined } : v))
  }

  function tocar(ponto: Ponto) {
    const casa = casaEm(mapa, grade, ponto)
    const nela = lista.filter((m) => m.lugar?.coluna === casa.coluna && m.lugar.linha === casa.linha)
    // Com uma miniatura na mão, o toque leva até lá, mesmo com alguém no quadrado.
    if (escolhida?.movel) return void levar(escolhida, casa)
    setTocada(nela.at(-1)?.id ?? null)
  }

  /** Um dedo leva a miniatura. Se chega o segundo, é zoom: ela volta e o mapa assume. */
  function pegar(e: PointerEvent<SVGGElement>, m: Miniatura) {
    if (!e.isPrimary || !m.lugar) return
    const lugar = m.lugar
    const caixa = e.currentTarget.ownerSVGElement!.getBoundingClientRect()
    const dedo = e.pointerId
    const centro = centroDa(grade, m.lugar)
    const inicio = { x: e.clientX, y: e.clientY }
    const porPonto = mapa.largura / caixa.width
    let agora: Arrasto | null = null

    const mexer = (ev: globalThis.PointerEvent) => {
      if (ev.pointerId !== dedo) return
      const x = ev.clientX - inicio.x
      const y = ev.clientY - inicio.y
      if (!agora && Math.hypot(x, y) <= TREMIDA) return
      const em = { x: centro.x + x * porPonto, y: centro.y + y * porPonto }
      agora = { id: m.id, em, casa: casaEm(mapa, grade, em) }
      setLevando(agora)
    }
    const soltar = (ev: globalThis.PointerEvent) => {
      if (ev.pointerId !== dedo) return
      largar()
      if (ev.type !== 'pointerup') return
      if (agora) return void levar(m, agora.casa)
      // Com o mapa pequeno, o dedo pega a miniatura mesmo tocando no quadrado vizinho.
      const casa = casaEm(mapa, grade, {
        x: (inicio.x - caixa.left) * porPonto,
        y: (inicio.y - caixa.top) * porPonto,
      })
      const vizinho = casa.coluna !== lugar.coluna || casa.linha !== lugar.linha
      if (escolhida?.movel && vizinho) void levar(escolhida, casa)
      else setTocada(escolhida?.id === m.id ? null : m.id)
    }
    const outroDedo = (ev: globalThis.PointerEvent) => { if (ev.pointerId !== dedo) largar() }
    const largar = () => {
      window.removeEventListener('pointermove', mexer)
      window.removeEventListener('pointerup', soltar)
      window.removeEventListener('pointercancel', soltar)
      window.removeEventListener('pointerdown', outroDedo, true)
      setLevando(null)
    }
    window.addEventListener('pointermove', mexer)
    window.addEventListener('pointerup', soltar)
    window.addEventListener('pointercancel', soltar)
    window.addEventListener('pointerdown', outroDedo, true)
  }

  const daVez = lista.filter((m) => m.naVez).map(nomeDa)
  const painel = dados?.combate && (mestre || minhas.length > 0 || escolhida || daVez.length > 0) && (
    <div className="painel-das-miniaturas">
      {daVez.length > 0 && <p>Vez de <strong>{nomeDoTurno(daVez)}</strong></p>}
      {escolhida ? (
        <div className="miniatura-escolhida">
          <p>
            <strong>{nomeDa(escolhida)}</strong>
            {escolhida.escondido && ', escondido'}
            {escolhida.caido && ', caído'}
            {escolhida.movel && (escolhida.lugar ? ': toque no quadrado para onde vai.' : ': toque no mapa para colocar.')}
          </p>
          {escolhida.movel && escolhida.lugar && (
            <button type="button" className="discreto" onClick={() => levar(escolhida, null)}>Tirar do mapa</button>
          )}
          {tocada && <button type="button" className="discreto" onClick={() => setTocada(null)}>Cancelar</button>}
        </div>
      ) : (mestre || minhas.length > 0) && (
        <p className="suave dica">Arraste {mestre ? 'uma miniatura' : 'a sua miniatura'}, ou toque nela e depois no quadrado.</p>
      )}
      {fora.length > 0 && !sozinha && (
        <div className="fora-do-mapa">
          <span className="suave">Fora do mapa:</span>
          {fora.map((m) => (
            <button
              key={m.id}
              type="button"
              className="discreto"
              aria-pressed={m.id === escolhida?.id}
              onClick={() => setTocada(m.id === tocada ? null : m.id)}
            >
              {nomeDa(m)}
            </button>
          ))}
        </div>
      )}
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </div>
  )

  return (
    <Visor url={mapa.url} nome={mapa.nome} medidas={mapa} aoTocar={tocar} embaixo={painel}>
      {(ponto) => (
        <Camada lista={lista} grade={grade} ponto={ponto} escolhida={escolhida?.id} levando={levando} pegar={pegar} />
      )}
    </Visor>
  )
}

export default MapaDaMesa
