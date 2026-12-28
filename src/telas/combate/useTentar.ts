import { useRef, useState } from 'react'
import { mensagemDeErro } from '../../erros'

/** O tempo em que um segundo toque ainda é engano, e não a vez seguinte. */
export const PAUSA_DA_VEZ = 800

/** Faz um pedido por vez e guarda o erro para mostrar. Devolve se deu certo. */
export function useTentar() {
  const [erro, setErro] = useState('')
  const ocupado = useRef(false)

  async function tentar(pedido: () => Promise<unknown>, pausa = 0) {
    if (ocupado.current) return false
    ocupado.current = true
    setErro('')
    try {
      await pedido()
      return true
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
      return false
    } finally {
      setTimeout(() => { ocupado.current = false }, pausa)
    }
  }

  return { erro, setErro, tentar }
}
