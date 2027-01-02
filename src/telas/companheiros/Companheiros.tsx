import { useState } from 'react'
import { useQuery } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Doc, Id } from '../../../convex/_generated/dataModel'
import { CONVOCAM } from '../../../convex/regras/companheiros'
import { Grupo } from '../ficha/Linha'
import AdicionarCompanheiro from './AdicionarCompanheiro'
import UmCompanheiro from './UmCompanheiro'
import './companheiros.css'

/** Na ficha. Só aparece para quem tem ou pode ter algum. */
function Companheiros({ personagemId }: { personagemId: Id<'personagens'> }) {
  const dados = useQuery(api.companheiros.daFicha, { personagemId })
  const [aberto, setAberto] = useState('')
  const [adicionando, setAdicionando] = useState(false)
  if (!dados || (dados.lista.length === 0 && dados.ofertas.length === 0)) return null
  const { lista, ofertas, dono } = dados
  return (
    <Grupo titulo="Companheiros">
      {lista.map((c) => (
        <UmCompanheiro
          key={c._id}
          companheiro={c}
          aberto={aberto === c._id}
          aoTocar={() => setAberto(aberto === c._id ? '' : c._id)}
        />
      ))}
      {dono.compartilha && lista.some((c) => c.fonte === 'patrulha') && (
        <p className="suave">Uma magia que você conjura em si também vale para o companheiro de patrulha, a até 9 m.</p>
      )}
      {ofertas.length > 0 && (adicionando
        ? (
          <AdicionarCompanheiro
            personagemId={personagemId}
            ofertas={ofertas}
            atuais={lista}
            aoFechar={() => setAdicionando(false)}
          />
        )
        : <button type="button" className="discreto" onClick={() => setAdicionando(true)}>Adicionar companheiro</button>)}
    </Grupo>
  )
}

/** Logo depois de conjurar: quem veio? */
export function Convocar({ personagem }: { personagem: Doc<'personagens'> }) {
  const magia = personagem.concentracao?.magia ?? ''
  const convoca = CONVOCAM[magia]
  const dados = useQuery(api.companheiros.daFicha, convoca ? { personagemId: personagem._id } : 'skip')
  const [escolhendo, setEscolhendo] = useState(false)
  const oferta = dados?.ofertas.find((o) => o.magia === magia)
  if (!convoca || !dados || !oferta) return null
  if (escolhendo) {
    return (
      <AdicionarCompanheiro
        personagemId={personagem._id}
        ofertas={[oferta]}
        atuais={[]}
        aoFechar={() => setEscolhendo(false)}
      />
    )
  }
  const vieram = dados.lista.filter((c) => c.fonte === 'convocado').length
  if (vieram > 0) return null
  return <button type="button" onClick={() => setEscolhendo(true)}>Escolher {convoca.nome}</button>
}

export default Companheiros
