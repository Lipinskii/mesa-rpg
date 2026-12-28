import { useMutation, useQuery } from 'convex/react'
import { useNavigate } from 'react-router'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { useTentar } from './useTentar'

/** O botão do mestre na campanha: começa um combate ou volta para o que está aberto. */
function ModoCombate({ campanhaId }: { campanhaId: Id<'campanhas'> }) {
  const dados = useQuery(api.combate.doMestre, { campanhaId })
  const comecar = useMutation(api.combate.comecar)
  const irPara = useNavigate()
  const { erro, tentar } = useTentar()

  return (
    <>
      <button
        type="button"
        className="perigo cheio"
        disabled={dados === undefined}
        onClick={async () => {
          if (dados || (await tentar(() => comecar({ campanhaId })))) irPara(`/campanha/${campanhaId}/combate`)
        }}
      >
        {dados ? 'Voltar para o combate' : 'Modo combate'}
      </button>
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </>
  )
}

export default ModoCombate
