import { useId, useState } from 'react'

const MUITAS = 6

/**
 * Uma lista longa mostra só o que foi marcado depois que a escolha se completa.
 * "completou" recolhe e volta ao começo do bloco, para a tela não dar um salto.
 */
export function useRecolher(cheia: boolean, total: number) {
  const [aberta, setAberta] = useState(false)
  const bloco = useId()
  return {
    bloco,
    recolhida: cheia && !aberta && total > MUITAS,
    abrir: () => setAberta(true),
    completou: () => {
      setAberta(false)
      if (total <= MUITAS) return
      requestAnimationFrame(() =>
        document.getElementById(bloco)?.scrollIntoView({ block: 'start' }),
      )
    },
  }
}
