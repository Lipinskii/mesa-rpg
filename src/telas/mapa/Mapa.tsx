import { useQuery_experimental as useQuery } from 'convex/react'
import { Link, useParams } from 'react-router'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { mensagemDeErro } from '../../erros'
import AvisoDeDocumento from '../documentos/AvisoDeDocumento'
import DoMestre from './DoMestre'
import MapaDaMesa from './MapaDaMesa'
import '../combate/combate.css'
import './mapa.css'

function DoJogador({ campanhaId }: { campanhaId: Id<'campanhas'> }) {
  const mapa = useQuery({ query: api.mapas.daMesa, args: { campanhaId } })
  if (mapa.status !== 'success') return <p>Carregando…</p>
  if (!mapa.data) {
    return (
      <>
        <h1>Mapa</h1>
        <p>O mestre ainda não mostrou um mapa. Quando ele mostrar, o mapa aparece aqui sozinho.</p>
      </>
    )
  }
  return (
    <>
      <h1>{mapa.data.nome}</h1>
      <MapaDaMesa key={mapa.data._id} campanhaId={campanhaId} mapa={mapa.data} />
    </>
  )
}

function Mapa() {
  const { id = '' } = useParams()
  const campanha = useQuery({ query: api.campanhas.ver, args: { campanhaId: id } })
  if (campanha.status === 'pending') return <p>Carregando…</p>
  if (campanha.status === 'error') {
    return (
      <>
        <p className="aviso" role="alert">{mensagemDeErro(campanha.error)}</p>
        <Link to="/">Voltar para o início</Link>
      </>
    )
  }
  const campanhaId = id as Id<'campanhas'>
  return (
    <div className="tela-do-mapa">
      <div className="topo-do-combate">
        <Link to={`/campanha/${id}`}>{campanha.data.nome}</Link>
        <Link to={`/campanha/${id}/combate`} className="botao">Combate</Link>
      </div>
      {campanha.data.papel !== 'mestre' && <AvisoDeDocumento campanhaId={campanhaId} />}
      {campanha.data.papel === 'mestre' ? <DoMestre campanhaId={campanhaId} /> : <DoJogador campanhaId={campanhaId} />}
    </div>
  )
}

export default Mapa
