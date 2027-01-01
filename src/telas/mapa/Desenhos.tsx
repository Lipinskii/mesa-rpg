import { memo } from 'react'
import { cantosDa, corDe, raioDa } from '../../../convex/regras/desenho'
import type { Area } from '../../../convex/regras/desenho'
import type { Grade } from '../../../convex/regras/mapa'

export type Desenho = { _id: string; cor: string; traco?: string; area?: Area }

function AreaDesenhada({ area, cor, grade }: { area: Area; cor: string; grade: Grade }) {
  const comum = { fill: cor, fillOpacity: 0.32, stroke: cor, strokeWidth: grade.lado * 0.07 }
  return area.forma === 'circulo'
    ? <circle cx={area.x} cy={area.y} r={raioDa(area, grade)} {...comum} />
    : <polygon points={cantosDa(area, grade).map((p) => `${p.x},${p.y}`).join(' ')} {...comum} />
}

/** Fica entre a imagem e as miniaturas. Memorizado, para não redesenhar tudo a cada arrasto. */
const Desenhos = memo(function Desenhos({ lista, grade }: { lista: Desenho[]; grade: Grade }) {
  return (
    <g className="desenhos" strokeWidth={grade.lado * 0.14}>
      {lista.map(({ _id, cor, traco, area }) => (area
        ? <AreaDesenhada key={_id} area={area} cor={corDe(cor)} grade={grade} />
        : <path key={_id} d={`M${traco}`} stroke={corDe(cor)} />))}
    </g>
  )
})

export default Desenhos
