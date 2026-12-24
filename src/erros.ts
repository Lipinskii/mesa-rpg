import { ConvexError } from 'convex/values'

export function mensagemDeErro(erro: unknown): string {
  if (erro instanceof ConvexError && typeof erro.data === 'string') {
    return erro.data
  }
  return 'Algo deu errado. Tente de novo.'
}