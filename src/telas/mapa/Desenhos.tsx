import { memo } from 'react'
import { corDe } from '../../../convex/regras/desenho'

export type Risco = { _id: string; cor: string; traco: string }

/** Fica entre a imagem e as miniaturas. Memorizado, para não redesenhar tudo a cada arrasto. */
const Desenhos = memo(function Desenhos({ lista, grossura }: { lista: Risco[]; grossura: number }) {
  return (
    <g className="desenhos" strokeWidth={grossura}>
      {lista.map((d) => <path key={d._id} d={`M${d.traco}`} stroke={corDe(d.cor)} />)}
    </g>
  )
})

export default Desenhos
