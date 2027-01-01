import { useQuery_experimental as useQuery } from 'convex/react'
import { Link, useParams } from 'react-router'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { mensagemDeErro } from '../../erros'
import DoJogador from './DoJogador'
import DoMestre from './DoMestre'
import Editor from './Editor'
import Leitura from './Leitura'
import '../combate/combate.css'
import './documentos.css'

/** A lista de documentos da campanha, um deles aberto, ou um novo. */
function Documentos() {
  const { id = '', documentoId } = useParams()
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
  const lista = `/campanha/${id}/documentos`
  return (
    <div className="tela-dos-documentos">
      {documentoId
        ? <Link to={lista}>Voltar para os documentos</Link>
        : <Link to={`/campanha/${id}`}>{campanha.data.nome}</Link>}
      {!documentoId && (mestre ? <DoMestre campanhaId={campanhaId} /> : <DoJogador campanhaId={campanhaId} />)}
      {documentoId === 'novo' && mestre && <Editor campanhaId={campanhaId} />}
      {documentoId && !(documentoId === 'novo' && mestre) && <Leitura key={documentoId} documentoId={documentoId} />}
    </div>
  )
}

export default Documentos
