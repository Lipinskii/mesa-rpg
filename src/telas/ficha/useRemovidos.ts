import { useState } from 'react'

type Removido = { nome: string; devolver: () => Promise<unknown> }

/** Guarda as últimas remoções, para devolver uma a uma. */
export function useRemovidos() {
  const [removidos, setRemovidos] = useState<Removido[]>([])
  return {
    lembrar: (removido: Removido) => setRemovidos((atuais) => [...atuais, removido].slice(-10)),
    ultimo: removidos.at(-1),
    esquecer: () => setRemovidos((atuais) => atuais.slice(0, -1)),
  }
}
