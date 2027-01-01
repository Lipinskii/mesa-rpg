import { useEffect, useState } from 'react'
import { useQuery as useQueryComum, useQuery_experimental as useQuery } from 'convex/react'
import { Link, useParams } from 'react-router'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { mensagemDeErro } from '../../erros'
import { gradeDe } from '../../../convex/regras/mapa'
import Camada from './Camada'
import Desenhos from './Desenhos'
import { grossuraDo } from './useDesenho'
import './mapa.css'

/** Pede para a tela não apagar enquanto o mapa está aberto. Nem todo aparelho deixa. */
function useTelaAcesa() {
  useEffect(() => {
    let trava: WakeLockSentinel | undefined
    let saiu = false
    const segurar = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const nova = await navigator.wakeLock?.request('screen')
        if (saiu) void nova?.release()
        else trava = nova
      } catch { /* sem isso, só a tela apaga no tempo de sempre */ }
    }
    void segurar()
    document.addEventListener('visibilitychange', segurar)
    return () => {
      saiu = true
      document.removeEventListener('visibilitychange', segurar)
      void trava?.release()
    }
  }, [])
}

function DoMapa({ mapaId, grossura }: { mapaId: Id<'mapas'>; grossura: number }) {
  const desenhos = useQueryComum(api.desenhos.doMapa, { mapaId })
  return <Desenhos lista={desenhos ?? []} grossura={grossura} />
}

/** Só o mapa que está na mesa, na tela toda. Nunca mostra o que é segredo do mestre. */
function Tv() {
  const { id = '' } = useParams()
  const mapa = useQuery({ query: api.mapas.daMesa, args: { campanhaId: id as Id<'campanhas'> } })
  const miniaturas = useQuery({ query: api.mapas.miniaturas, args: { campanhaId: id as Id<'campanhas'>, paraTv: true } })
  const [cheia, setCheia] = useState(false)
  useTelaAcesa()

  useEffect(() => {
    const mudou = () => setCheia(document.fullscreenElement !== null)
    document.addEventListener('fullscreenchange', mudou)
    return () => document.removeEventListener('fullscreenchange', mudou)
  }, [])

  return (
    <div className={cheia ? 'tv cheia' : 'tv'}>
      {mapa.status === 'error' && (
        <p className="aviso" role="alert">{mensagemDeErro(mapa.error)} <Link to="/">Voltar para o início</Link></p>
      )}
      {mapa.status === 'success' && (mapa.data?.url
        ? (
          <svg viewBox={`0 0 ${mapa.data.largura} ${mapa.data.altura}`} role="img" aria-label={`Mapa: ${mapa.data.nome}`}>
            <image href={mapa.data.url} width={mapa.data.largura} height={mapa.data.altura} />
            <DoMapa mapaId={mapa.data._id} grossura={grossuraDo(mapa.data)} />
            {miniaturas.status === 'success' && <Camada lista={miniaturas.data.lista} grade={gradeDe(mapa.data)} />}
          </svg>
        )
        : <p>Nenhum mapa na mesa.</p>)}
      {!cheia && mapa.status === 'success' && document.fullscreenEnabled && (
        <button type="button" onClick={() => void document.documentElement.requestFullscreen().catch(() => {})}>Tela cheia</button>
      )}
    </div>
  )
}

export default Tv
