import { useMemo } from 'react'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'
import type { Catalogo } from '../../convex/regras/ficha'
import { juntarCatalogo } from '../../convex/regras/conteudo'

type Alvo = {
  campanhaId?: Id<'campanhas'>
  /** Soma o que esta ficha usa, mesmo escondido ou tirado das listas. */
  personagemId?: Id<'personagens'>
  /** Soma o que todas as fichas da campanha usam. Só para o mestre. */
  grupo?: boolean
}

/** O catálogo pronto para a tela. Indefinido enquanto carrega. */
export function useCatalogo(alvo: Alvo | 'skip'): Catalogo | undefined {
  const { campanhaId, personagemId, grupo } = alvo === 'skip' ? {} as Alvo : alvo
  const listas = useQuery(api.catalogo.paraCriacao, alvo === 'skip' ? 'skip' : { campanhaId })
  const daFicha = useQuery(api.catalogo.daFicha, personagemId ? { personagemId } : 'skip')
  const doGrupo = useQuery(api.catalogo.doGrupo, grupo && campanhaId ? { campanhaId } : 'skip')
  const emUso = personagemId ? daFicha : grupo ? doGrupo : SEM_NADA
  return useMemo(
    () => (listas && emUso ? juntarCatalogo(listas, emUso) : undefined),
    [listas, emUso],
  )
}

const SEM_NADA = {}

/** O que se oferece para adicionar: fica de fora o que foi tirado ou é só do mestre. */
export const naLista = (ehMestre: boolean) => (linha: { arquivado: boolean; soDoMestre?: boolean }) =>
  !linha.arquivado && (ehMestre || !linha.soDoMestre)
