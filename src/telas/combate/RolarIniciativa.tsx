import { useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { comSinal, lerInteiro } from '../../../convex/regras/textos'
import { useTentar } from './useTentar'

/** O jogador rola o dado de verdade e digita o que saiu. */
function RolarIniciativa(props: {
  combatenteId: Id<'combatentes'>
  nome: string
  bonus: number
  aoRolar?: () => void
}) {
  const rolar = useMutation(api.combate.rolar)
  const [d20, setD20] = useState('')
  const { erro, setErro, tentar } = useTentar()

  async function enviar() {
    const valor = lerInteiro(d20)
    if (!(valor >= 1 && valor <= 20)) {
      setErro('Digite o que saiu no d20, de 1 a 20.')
      return
    }
    if (await tentar(() => rolar({ combatenteId: props.combatenteId, d20: valor }))) props.aoRolar?.()
  }

  return (
    <form
      className="vez minha"
      onSubmit={(evento) => {
        evento.preventDefault()
        void enviar()
      }}
    >
      <strong>Role a iniciativa</strong>
      <label>
        O que saiu no d20 de {props.nome}
        <span className="linha-de-campo">
          <input inputMode="numeric" autoComplete="off" value={d20} onChange={(e) => setD20(e.target.value)} />
          <button type="submit">Confirmar</button>
        </span>
      </label>
      <span className="suave">
        {props.bonus === 0 ? 'Você não tem bônus na iniciativa.' : `O app soma o seu ${comSinal(props.bonus)}.`}
      </span>
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </form>
  )
}

export default RolarIniciativa
