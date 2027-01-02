import { useQuery } from 'convex/react'
import { Link } from 'react-router'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import './combate.css'

/** Aparece na ficha e na campanha enquanto há combate, e leva para ele. */
function AvisoDeCombate(props: { campanhaId: Id<'campanhas'>; personagemId?: Id<'personagens'> }) {
  const combate = useQuery(api.combate.doJogador, { campanhaId: props.campanhaId })
  if (!combate) return null
  const meus = combate.meus.filter((m) => !props.personagemId || m.personagemId === props.personagemId)
  const aliados = combate.aliados.filter((a) => !props.personagemId || a.personagemId === props.personagemId)
  const todos = [...meus, ...aliados]
  const aliadoNaVez = meus.every((m) => m.vez === null) ? aliados.find((a) => a.vez !== null) : undefined
  const minhaVez = todos.some((m) => m.vez !== null)
  const falta = todos.some((m) => m.iniciativa === null)
  const proximo = todos.some((m) => m.proximo)

  const [titulo, detalhe] = falta
    ? ['Role a iniciativa', 'O combate está começando.']
    : combate.estado === 'preparando'
      ? ['Combate começando', 'Esperando o mestre.']
      : minhaVez
        ? [aliadoNaVez ? `Vez de ${aliadoNaVez.nome}` : 'Sua vez', `Rodada ${combate.rodada}`]
        : proximo
          ? ['Você é o próximo', `Agindo agora: ${combate.agindo ?? 'vez do mestre'}`]
          : ['Combate', `Agindo agora: ${combate.agindo ?? 'vez do mestre'}`]

  return (
    <Link
      to={`/campanha/${props.campanhaId}/combate`}
      className={minhaVez || falta ? 'vez minha' : 'vez'}
      aria-live="polite"
    >
      <strong>{titulo}</strong>
      <span>{detalhe}</span>
      {meus.some((m) => m.furia !== null) && (
        <span className="aviso">
          Em fúria: com Força, o dano é maior do que aparece na ficha. Veja os números no combate.
        </span>
      )}
      <span className="acao">Abrir o combate</span>
    </Link>
  )
}

export default AvisoDeCombate
