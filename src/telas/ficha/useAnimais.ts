import { useQuery } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Doc } from '../../../convex/_generated/dataModel'

/** Os animais que o druida escolheu e, se houver, aquele em que ele está. */
export function useAnimais(personagem: Doc<'personagens'> | undefined) {
  const { forma, formas = [], campanhaId } = personagem ?? {}
  const chaves = forma ? [...formas, forma.criatura] : formas
  const achados = useQuery(api.criaturas.varias, chaves.length > 0 ? { campanhaId, chaves } : 'skip')
  return {
    carregando: chaves.length > 0 && achados === undefined,
    animais: (achados ?? []).filter((c) => formas.includes(c.chave)),
    noCorpoDe: forma && achados?.find((c) => c.chave === forma.criatura),
  }
}
