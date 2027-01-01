import { useMutation, useQuery } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Doc } from '../../../convex/_generated/dataModel'
import { useTentar } from '../combate/useTentar'
import { Bloco } from './pecas'

/** Em qual campanha o personagem entra, para o conteúdo próprio dela aparecer nas etapas. */
function CampanhaDaFicha({ personagem }: { personagem: Doc<'personagens'> }) {
  const campanhas = (useQuery(api.campanhas.minhas) ?? [])
    .filter((c) => !c.encerrada || c.id === personagem.campanhaId)
  const ligar = useMutation(api.personagens.ligar)
  const desligar = useMutation(api.personagens.desligar)
  const { erro, tentar } = useTentar()
  const atual = campanhas.find((c) => c.id === personagem.campanhaId)
  // O mestre também abre o rascunho de um jogador, e não é ele quem decide.
  if (campanhas.length === 0 || atual?.papel === 'mestre') return null

  async function trocar(nova: string) {
    const personagemId = personagem._id
    await tentar(async () => {
      if (personagem.campanhaId) await desligar({ personagemId })
      const escolhida = campanhas.find((c) => c.id === nova)
      if (escolhida) await ligar({ personagemId, campanhaId: escolhida.id })
    })
  }
  return (
    <Bloco titulo="Campanha" explica="Se o mestre criou raças, classes ou itens só para ela, eles aparecem nas próximas etapas.">
      <label className="campo-texto">
        Para qual campanha é
        <select value={personagem.campanhaId ?? ''} onChange={(e) => void trocar(e.target.value)}>
          <option value="">Nenhuma por enquanto</option>
          {campanhas.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
      </label>
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </Bloco>
  )
}

export default CampanhaDaFicha
