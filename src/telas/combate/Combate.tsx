import { useQuery_experimental as useQuery } from 'convex/react'
import { Link, useParams } from 'react-router'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { mensagemDeErro } from '../../erros'
import AvisoDeDocumento from '../documentos/AvisoDeDocumento'
import DoJogador from './DoJogador'
import DoMestre from './DoMestre'
import './combate.css'

function Combate() {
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
  const mestre = campanha.data.papel === 'mestre'
  return (
    <div className={mestre ? 'combate mestre' : 'combate'}>
      <div className="topo-do-combate">
        <Link to={`/campanha/${id}`}>{campanha.data.nome}</Link>
        <Link to={`/campanha/${id}/mapa`} className="botao">Mapa</Link>
      </div>
      {!mestre && <AvisoDeDocumento campanhaId={campanhaId} />}
      {mestre ? <DoMestre campanhaId={campanhaId} /> : <DoJogador campanhaId={campanhaId} />}
    </div>
  )
}

export default Combate
