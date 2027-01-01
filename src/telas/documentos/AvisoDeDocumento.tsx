import { useQuery } from 'convex/react'
import { Link } from 'react-router'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import './documentos.css'

/** Aparece quando chega algo que a pessoa ainda não abriu. */
function AvisoDeDocumento({ campanhaId }: { campanhaId: Id<'campanhas'> }) {
  const novos = useQuery(api.documentos.novos, { campanhaId })
  if (!novos || novos.length === 0) return null
  const lista = `/campanha/${campanhaId}/documentos`
  return (
    <Link to={novos.length === 1 ? `${lista}/${novos[0]._id}` : lista} className="aviso-de-documento" aria-live="polite">
      {novos.length === 1 ? <>Você recebeu: <strong>{novos[0].titulo}</strong></> : <>Você recebeu <strong>{novos.length} documentos</strong></>}
    </Link>
  )
}

export default AvisoDeDocumento
