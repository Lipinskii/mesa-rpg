import type { FunctionReturnType } from 'convex/server'
import type { api } from '../../../convex/_generated/api'
import { ageJunto } from '../../../convex/regras/companheiros'

export type Combate = NonNullable<FunctionReturnType<typeof api.combate.doJogador>>
export type Aliado = Combate['aliados'][number]

/** Quem age junto vira um: os lobos convocados, por exemplo. */
export function gruposDe(aliados: Aliado[]): Aliado[][] {
  const grupos = new Map<string, Aliado[]>()
  for (const a of aliados) {
    const chave = ageJunto(a.fonte) ? a.combatenteId : String(a.grupo)
    grupos.set(chave, [...(grupos.get(chave) ?? []), a])
  }
  return [...grupos.values()]
}
