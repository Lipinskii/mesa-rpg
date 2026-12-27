import { useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Doc } from '../../../convex/_generated/dataModel'
import { mensagemDeErro } from '../../erros'

/** Aparece até a ficha mudar de novo. */
function DescansoFeito(props: { personagem: Doc<'personagens'>; prepara: boolean }) {
  const { personagem } = props
  const desfazer = useMutation(api.descansos.desfazer)
  const [erro, setErro] = useState('')
  const { tipo, quando } = personagem.descanso!
  const [fechado, setFechado] = useState(0)
  if (fechado === quando) return null

  async function aoDesfazer() {
    setErro('')
    try {
      await desfazer({ personagemId: personagem._id })
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
    }
  }

  return (
    <div className="recado parado" role="status">
      <span>
        {erro ||
          `Descanso ${tipo} feito.${
            tipo === 'longo' && props.prepara ? ' Se quiser, troque as magias na aba Magias.' : ''
          }`}
      </span>
      <span className="botoes">
        <button type="button" onClick={aoDesfazer}>Desfazer</button>
        <button type="button" onClick={() => setFechado(quando)}>Fechar</button>
      </span>
    </div>
  )
}

export default DescansoFeito
