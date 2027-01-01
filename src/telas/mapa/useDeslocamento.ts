import { useQuery } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import { montarFicha } from '../../../convex/regras/ficha'
import { numerosDaMesa } from '../../../convex/regras/mesa'
import { useCatalogo } from '../useCatalogo'
import type { Miniatura } from './miniatura'

/** Quantos metros dá para andar neste turno. Nulo quando não dá para saber. */
export function useDeslocamento(miniatura: Miniatura | undefined) {
  const passo = miniatura?.passo
  const daFicha = passo && passo.metros === null ? passo.personagemId : null
  const dados = useQuery(api.fichas.ver, daFicha ? { personagemId: daFicha } : 'skip')
  const catalogo = useCatalogo(
    dados ? { campanhaId: dados.personagem.campanhaId, personagemId: dados.personagem._id } : 'skip',
  )
  if (!passo) return null
  if (passo.parado) return 0
  let metros = passo.metros
  if (daFicha && dados && catalogo) {
    const { personagem, itens } = dados
    metros = numerosDaMesa(personagem, montarFicha(personagem, catalogo), itens, catalogo).deslocamento.valor
  }
  return metros === null ? null : metros * (1 + passo.correu)
}
