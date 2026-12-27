import { useState } from 'react'
import { mensagemDeErro } from '../../erros'
import type { useRemovidos } from './useRemovidos'

function AvisoDeRemovido({ removidos }: { removidos: ReturnType<typeof useRemovidos> }) {
  const [erro, setErro] = useState('')
  const { ultimo, esquecer } = removidos
  if (!ultimo) return null

  async function aoDevolver() {
    setErro('')
    try {
      await ultimo!.devolver()
      esquecer()
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
    }
  }

  return (
    <div className="recado" role="status">
      <span>{erro || `${ultimo.nome} saiu da ficha.`}</span>
      <button type="button" onClick={erro ? esquecer : aoDevolver}>
        {erro ? 'Fechar' : 'Devolver'}
      </button>
    </div>
  )
}

export default AvisoDeRemovido
