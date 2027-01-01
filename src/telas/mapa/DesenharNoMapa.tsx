import { useQuery } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { useDesenho } from './useDesenho'
import Visor from './Visor'

type Dados = NonNullable<FunctionReturnType<typeof api.mapas.ver>>

/** O mestre risca um mapa guardado, antes de mostrar. */
function DesenharNoMapa({ mapaId, aoFechar }: { mapaId: Id<'mapas'>; aoFechar: () => void }) {
  const mapa = useQuery(api.mapas.ver, { mapaId })
  if (mapa === undefined) return <p>Carregando…</p>
  return (
    <>
      <h1>{mapa ? mapa.nome : 'Desenhar no mapa'}</h1>
      {mapa ? <Aberto mapa={mapa} /> : <p>Este mapa não existe mais.</p>}
      <button type="button" onClick={aoFechar}>Voltar para os mapas</button>
    </>
  )
}

function Aberto({ mapa }: { mapa: Dados }) {
  const { camada, ferramentas, riscar } = useDesenho({ mapa, mestre: true, ativo: true })
  return (
    <>
      <p>O que você desenhar fica salvo. Os jogadores só veem quando este mapa estiver na mesa.</p>
      <Visor url={mapa.url} nome={mapa.nome} medidas={mapa} riscar={riscar} embaixo={ferramentas}>{camada}</Visor>
    </>
  )
}

export default DesenharNoMapa
