import { useQuery } from 'convex/react'
import { Link } from 'react-router'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'

/** Para o jogador, na campanha: só aparece quando há um mapa na mesa. */
function AvisoDeMapa({ campanhaId }: { campanhaId: Id<'campanhas'> }) {
  const mapa = useQuery(api.mapas.daMesa, { campanhaId })
  if (!mapa) return null
  return <Link to={`/campanha/${campanhaId}/mapa`} className="botao">Ver o mapa</Link>
}

export default AvisoDeMapa
