import { useQuery } from 'convex/react'
import { Link } from 'react-router'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'

function DoJogador({ campanhaId }: { campanhaId: Id<'campanhas'> }) {
  const documentos = useQuery(api.documentos.meus, { campanhaId })
  if (!documentos) return <p>Carregando…</p>
  return (
    <>
      <h1>Documentos</h1>
      {documentos.length === 0 && <p>Nada por aqui ainda. O que o mestre entregar a você aparece nesta página.</p>}
      <ul className="lista-de-documentos">
        {documentos.map((d) => (
          <li key={d._id}>
            <Link to={`/campanha/${campanhaId}/documentos/${d._id}`}>{d.titulo}</Link>
            {!d.visto && <span className="novo">Novo</span>}
          </li>
        ))}
      </ul>
    </>
  )
}

export default DoJogador
