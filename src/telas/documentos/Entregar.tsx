import { useMutation } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { nomeCompleto } from '../../../convex/regras/documentos'
import { juntar } from '../../../convex/regras/textos'
import { useTentar } from '../combate/useTentar'

type Pessoas = FunctionReturnType<typeof api.documentos.pessoas>

/** Um botão por pessoa. O mestre entrega e pega de volta; o jogador só mostra. */
function Entregar({ documentoId, pessoas, com, mestre }: {
  documentoId: Id<'documentos'>
  pessoas: Pessoas
  com: { usuarioId: string; visto: boolean | null }[]
  mestre?: boolean
}) {
  const entregar = useMutation(api.documentos.entregar)
  const recolher = useMutation(api.documentos.recolher)
  const { erro, tentar } = useTentar()
  const tem = (id: string) => com.some((c) => c.usuarioId === id)
  const todos = pessoas.every((p) => tem(p.id))
  const abriram = pessoas.filter((p) => com.some((c) => c.usuarioId === p.id && c.visto))

  function tocar(ids: Id<'users'>[], jaTem: boolean) {
    if (!jaTem) return void tentar(() => entregar({ documentoId, para: ids }))
    if (mestre) void tentar(() => recolher({ documentoId, de: ids }))
  }

  if (pessoas.length === 0) return <p>Ainda não há jogadores na campanha.</p>
  return (
    <div className="entregar">
      <div className="visor-botoes" role="group" aria-label="Quem recebe">
        {pessoas.length > 1 && (
          <button
            type="button"
            className="discreto"
            aria-pressed={todos}
            disabled={todos && !mestre}
            onClick={() => tocar(pessoas.map((p) => p.id), todos)}
          >
            Todos
          </button>
        )}
        {pessoas.filter((p) => mestre || !p.eu).map((p) => (
          <button
            key={p.id}
            type="button"
            className="discreto"
            aria-pressed={tem(p.id)}
            disabled={tem(p.id) && !mestre}
            onClick={() => tocar([p.id], tem(p.id))}
          >
            {nomeCompleto(p)}
          </button>
        ))}
      </div>
      {mestre && com.length > 0 && (
        <p className="suave">
          {abriram.length > 0
            ? `Já ${abriram.length === 1 ? 'abriu' : 'abriram'}: ${juntar(abriram.map((p) => p.nome))}.`
            : 'Ninguém abriu ainda.'}
          {' '}Toque de novo para pegar de volta.
        </p>
      )}
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </div>
  )
}

export default Entregar
