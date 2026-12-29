import type { FunctionReturnType } from 'convex/server'
import type { api } from '../../../convex/_generated/api'

export type Miniatura = FunctionReturnType<typeof api.mapas.miniaturas>['lista'][number]

/** O inimigo que ainda não agiu aparece sem nome para os jogadores. */
export const nomeDa = (m: Miniatura) => m.nome ?? 'Inimigo'
