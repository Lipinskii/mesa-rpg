import { lerInteiro } from '../../../convex/regras/textos'

/** Como lerInteiro, mas aceita "-1" e "−1". */
export function lerComSinal(texto: string): number {
  const limpo = texto.trim()
  return /^[-−]/.test(limpo) ? -lerInteiro(limpo.slice(1)) : lerInteiro(limpo.replace(/^\+/, ''))
}
