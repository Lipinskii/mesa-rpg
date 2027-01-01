import { useState } from 'react'
import type { PointerEvent } from 'react'
import { useMutation, useQuery } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { nomeDoTurno } from '../../../convex/regras/combate'
import { MAXIMO_DE_CASAS, casaEm, centroDa, distancia, gradeDe } from '../../../convex/regras/mapa'
import type { Casa, Ponto } from '../../../convex/regras/mapa'
import { nomeDaMedida } from '../../../convex/regras/textos'
import { mensagemDeErro } from '../../erros'
import Camada from './Camada'
import type { Regua } from './Camada'
import { nomeDa } from './miniatura'
import type { Miniatura } from './miniatura'
import { useDesenho } from './useDesenho'
import { useDeslocamento } from './useDeslocamento'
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
  const desfazer = useMutation(api.mapas.desfazerMovimento)
  const mudarTamanho = useMutation(api.mapas.mudarTamanho)
  const [erro, setErro] = useState('')
  const [ultima, setUltima] = useState<string | null>(null) // a que moveu por último
  // As pontas da medida. Indefinido quando não está medindo.
  const [medida, setMedida] = useState<Casa[] | undefined>()
  const [desenhando, setDesenhando] = useState(false)
  const [tocada, setTocada] = useState<string | null>(null)
  const [levando, setLevando] = useState<Arrasto | null>(null)
  // Onde soltei, até o servidor confirmar. Sem isso ela pularia de volta por um instante.
  const [indo, setIndo] = useState<Record<string, { lugar: Casa | null } | undefined>>({})

  const grade = gradeDe(mapa)
  const lista = (dados?.lista ?? []).map((m) => ({ ...m, ...indo[m.id] }))
  const desenho = useDesenho({
    mapa, mestre: !!mestre, ativo: desenhando, miniaturas: lista, aoSair: () => setDesenhando(false),
  })
  const fora = lista.filter((m) => !m.lugar)
  const minhas = lista.filter((m) => m.meu)
  // O jogador com uma miniatura só, ainda fora do mapa, já pode tocar onde quer ficar.
  const sozinha = !mestre && minhas.length === 1 && !minhas[0].lugar ? minhas[0].id : null
  const escolhida = lista.find((m) => m.id === (tocada ?? sozinha))

  // De quem a tela mostra quanto andou: a que está na mão, a última que andou ou a única da vez.
  const podeAndar = lista.filter((m) => m.passo && m.lugar)
  const andando =
    podeAndar.find((m) => m.id === (levando?.id ?? escolhida?.id)) ??
    podeAndar.find((m) => m.id === ultima) ??
    (podeAndar.length === 1 ? podeAndar[0] : undefined)
  const limite = useDeslocamento(andando)
  const levada = levando && lista.find((m) => m.id === levando.id)
  const trecho = levada?.lugar ? distancia(levada.lugar, levando!.casa) : 0
  const andou = andando ? andando.andou + (levada?.id === andando.id ? trecho : 0) : 0
  const passou = limite !== null && andou > limite

  let regua: Regua | null = null
  if (levada?.lugar && trecho > 0) {
    regua = {
      de: centroDa(grade, levada.lugar, levada.casas),
      ate: centroDa(grade, levando!.casa, levada.casas),
      texto: nomeDaMedida(trecho),
      passou: passou && levada.id === andando?.id,
      longe: true,
    }
  } else if (medida && medida.length > 0) {
    const [de, ate = de] = medida
    regua = { de: centroDa(grade, de), ate: centroDa(grade, ate), texto: nomeDaMedida(distancia(de, ate)), noMeio: true }
  }

  async function pedir(pedido: () => Promise<unknown>) {
    setErro('')
    try {
      await pedido()
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
    }
  }

  async function levar(m: Miniatura, casa: Casa | null) {
    const destino = { lugar: casa }
    setUltima(m.id)
    setIndo((v) => ({ ...v, [m.id]: destino }))
    // O mestre costuma colocar o grupo todo: depois de uma, a próxima já fica escolhida.
    const seguinte = !m.lugar && casa ? fora.find((o) => o.id !== m.id && o.grupo !== null && o.grupo === m.grupo) : undefined
    setTocada(seguinte?.id ?? null)
    await pedir(() => mover({ combatenteId: m.id, mapaId: mapa._id, casa: casa ?? undefined }))
    // Se ela já andou de novo, vale o movimento mais novo.
    setIndo((v) => (v[m.id] === destino ? { ...v, [m.id]: undefined } : v))
  }

  function tocar(ponto: Ponto) {
    const casa = casaEm(mapa, grade, ponto)
    if (medida) return setMedida(medida.length === 1 ? [medida[0], casa] : [casa])
    // Com uma miniatura na mão, o toque leva até lá, mesmo com alguém no quadrado.
    if (escolhida?.movel) return void levar(escolhida, casaEm(mapa, grade, ponto, escolhida.casas))
    // A menor primeiro: ela pode estar em cima de uma grande.
    const nela = lista.filter((m) => ocupa(m, casa)).sort((a, b) => a.casas - b.casas)
    setTocada(nela[0]?.id ?? null)
    // A miniatura de outra pessoa não tem o que fazer com o toque: vale a área em volta dela.
    if (nela[0]?.movel) desenho.esquecerArea()
    else desenho.tocarArea(ponto)
  }

  const ocupa = (m: Miniatura, { coluna, linha }: Casa) =>
    !!m.lugar &&
    coluna >= m.lugar.coluna && coluna < m.lugar.coluna + m.casas &&
    linha >= m.lugar.linha && linha < m.lugar.linha + m.casas

  /** Um dedo leva a miniatura. Se chega o segundo, é zoom: ela volta e o mapa assume. */
  function pegar(e: PointerEvent<SVGGElement>, daArea: Miniatura) {
    if (!e.isPrimary) return
    const caixa = e.currentTarget.ownerSVGElement!.getBoundingClientRect()
    const porPonto = mapa.largura / caixa.width
    const ponto = { x: (e.clientX - caixa.left) * porPonto, y: (e.clientY - caixa.top) * porPonto }
    // Com o mapa pequeno, as áreas de toque se cruzam. Vale quem está mesmo no quadrado.
    const tocadas = lista.filter((o) => o.movel && ocupa(o, casaEm(mapa, grade, ponto))).sort((a, b) => a.casas - b.casas)
    const m = tocadas.find((o) => o.id === daArea.id) ?? tocadas[0] ?? daArea
    if (!m.lugar) return
    const dedo = e.pointerId
    const centro = centroDa(grade, m.lugar, m.casas)
    const inicio = { x: e.clientX, y: e.clientY }
    let agora: Arrasto | null = null

    const mexer = (ev: globalThis.PointerEvent) => {
      if (ev.pointerId !== dedo) return
      const x = ev.clientX - inicio.x
      const y = ev.clientY - inicio.y
      if (!agora && Math.hypot(x, y) <= TREMIDA) return
      const em = { x: centro.x + x * porPonto, y: centro.y + y * porPonto }
      agora = { id: m.id, em, casa: casaEm(mapa, grade, em, m.casas) }
      setLevando(agora)
    }
    const soltar = (ev: globalThis.PointerEvent) => {
      if (ev.pointerId !== dedo) return
      largar()
      if (ev.type !== 'pointerup') return
      if (agora) return void levar(m, agora.casa)
      // O dedo também pega a miniatura pelo quadrado vizinho, que pode ser o destino de outra.
      const vizinho = !ocupa(m, casaEm(mapa, grade, ponto))
      if (escolhida?.movel && vizinho) void levar(escolhida, casaEm(mapa, grade, ponto, escolhida.casas))
      else {
        desenho.esquecerArea()
        setTocada(escolhida?.id === m.id ? null : m.id)
      }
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

  const daVez = dados?.vezDe ?? []
  const temMiniaturas = dados?.combate && (mestre || minhas.length > 0 || escolhida)
  const vezAgora = dados?.rodando && (daVez.length > 0 ? <p>Vez de <strong>{nomeDoTurno(daVez)}</strong></p> : <p>Vez do mestre</p>)
  const painel = (
    <div className="painel-das-miniaturas">
      {vezAgora}
      {andando && (
        <div className="andou">
          <p className={passou ? 'aviso' : undefined} role="status">
            {daVez.length > 1 && `${nomeDa(andando)}: `}
            {passou && !andando.passo?.parado ? 'Passou do deslocamento: andou ' : 'Andou '}
            <strong>{nomeDaMedida(andou)}</strong>
            {andando.passo?.parado
              ? '. Uma condição deixa o deslocamento em zero.'
              : limite !== null && ` de ${nomeDaMedida(limite)}`}
          </p>
          {andando.caminho.length > 1 && (
            <button type="button" className="discreto" onClick={() => pedir(() => desfazer({ combatenteId: andando.id }))}>
              Desfazer
            </button>
          )}
        </div>
      )}
      {desenho.painelDaArea}
      {desenho.temAreas && dados?.combate && !desenho.painelDaArea && !medida && !escolhida && (
        <p className="suave dica">Toque em uma área para ver quem está dentro.</p>
      )}
      {medida ? (
        <p>{medida.length < 2 ? 'Toque em dois quadrados para medir.' : <>Distância: <strong>{nomeDaMedida(distancia(medida[0], medida[1]))}</strong></>}</p>
      ) : temMiniaturas && (escolhida ? (
        <div className="miniatura-escolhida">
          <p>
            <strong>{nomeDa(escolhida)}</strong>
            {escolhida.escondido && ', escondido'}
            {escolhida.caido && ', caído'}
            {escolhida.movel && (escolhida.lugar ? ': toque no quadrado para onde vai.' : ': toque no mapa para colocar.')}
          </p>
          {mestre && (
            <label className="tamanho-da-miniatura">
              Tamanho
              <select
                value={escolhida.casas}
                onChange={(e) => pedir(() => mudarTamanho({ combatenteId: escolhida.id, casas: Number(e.target.value) }))}
              >
                {Array.from({ length: MAXIMO_DE_CASAS }, (_, i) => <option key={i} value={i + 1}>{i + 1} por {i + 1}</option>)}
              </select>
            </label>
          )}
          {escolhida.movel && escolhida.lugar && (
            <button type="button" className="discreto" onClick={() => levar(escolhida, null)}>Tirar do mapa</button>
          )}
          {tocada && <button type="button" className="discreto" onClick={() => setTocada(null)}>Cancelar</button>}
        </div>
      ) : (
        <p className="suave dica">Arraste {mestre ? 'uma miniatura' : 'a sua miniatura'}, ou toque nela e depois no quadrado.</p>
      ))}
      {fora.length > 0 && !sozinha && !medida && (
        <div className="fora-do-mapa">
          <span className="suave">Fora do mapa:</span>
          {fora.map((m) => (
            <button
              key={m.id}
              type="button"
              className="discreto"
              aria-pressed={m.id === escolhida?.id}
              onClick={() => setTocada(m.id)}
            >
              {nomeDa(m)}
            </button>
          ))}
        </div>
      )}
      {!mapa.grade && (medida || dados?.combate) && (
        <p className="suave dica">O grid deste mapa não foi ajustado: as distâncias podem não bater com o desenho.</p>
      )}
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!mestre && !medida && (
        <p className="suave dica">Use dois dedos para aproximar e arraste para andar pelo mapa. “Ampliar” ocupa a tela toda.</p>
      )}
    </div>
  )

  return (
    <Visor
      url={mapa.url}
      nome={mapa.nome}
      medidas={mapa}
      aoTocar={tocar}
      riscar={desenho.riscar}
      embaixo={desenhando ? <>{desenho.ferramentas}{vezAgora}</> : painel}
      botao={(
        <>
        {!desenhando && <button
          type="button"
          className="discreto"
          aria-pressed={!!medida}
          onClick={() => { setMedida(medida ? undefined : []); setTocada(null); desenho.esquecerArea() }}
        >
          {medida ? 'Parar de medir' : 'Medir'}
        </button>}
        {!desenhando && <button
          type="button"
          className="discreto"
          onClick={() => { setDesenhando(true); setMedida(undefined); setTocada(null); desenho.esquecerArea() }}
        >
          Desenhar
        </button>}
        </>
      )}
    >
      {(ponto) => (
        <>
        {desenho.camada}
        <Camada
          lista={lista}
          grade={grade}
          ponto={ponto}
          escolhida={medida || desenhando ? undefined : escolhida?.id}
          regua={regua}
          levando={levando}
          pegar={medida || desenhando ? undefined : pegar}
        />
        </>
      )}
    </Visor>
  )
}

export default MapaDaMesa
