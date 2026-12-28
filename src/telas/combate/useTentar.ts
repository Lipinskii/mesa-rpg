import { useRef, useState } from 'react'
import { mensagemDeErro } from '../../erros'

/** Faz um pedido por vez e guarda o erro para mostrar. Devolve se deu certo. */
export function useTentar() {
  const [erro, setErro] = useState('')
  const ocupado = useRef(false)

  async function tentar(pedido: () => Promise<unknown>) {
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
      ocupado.current = false
    }
  }

  return { erro, setErro, tentar }
}
