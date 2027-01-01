import { useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { Link, useNavigate } from 'react-router'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'
import { mensagemDeErro } from '../erros'

/** Os personagens da pessoa nesta campanha, e os que ela pode trazer. */
function PersonagensNaCampanha({ campanhaId, encerrada }: {
  campanhaId: Id<'campanhas'>
  /** Só dá para tirar, não para trazer. */
  encerrada: boolean
}) {
  const personagens = useQuery(api.personagens.meus)
  const ligar = useMutation(api.personagens.ligar)
  const desligar = useMutation(api.personagens.desligar)
  const comecar = useMutation(api.personagens.comecar)
  const irPara = useNavigate()
  const [erro, setErro] = useState('')

  if (!personagens) return null
  const aqui = personagens.filter((p) => p.campanha?.id === campanhaId)
  const livres = encerrada
    ? []
    : personagens.filter((p) => !p.campanha || (p.campanha.encerrada && p.campanha.id !== campanhaId))
  const nomeDe = (p: { nome: string }) => p.nome.trim() || 'Personagem sem nome'

  async function tentar(acao: Promise<unknown>) {
    setErro('')
    try {
      await acao
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
    }
  }

  return (
    <>
      <h2>Meus personagens aqui</h2>
      {aqui.length === 0 && (
        <p className="suave">
          Nenhum ainda.
        </p>
      )}
      {aqui.map((p) => (
        <section key={p.id} className="cartao">
          <Link to={`/personagem/${p.id}`}><strong>{nomeDe(p)}</strong></Link>
          <span className="suave">O mestre também tem acesso a esta ficha.</span>
          {p.estado === 'rascunho' && <span className="aviso">Rascunho, ainda não concluído.</span>}
          <button className="discreto" onClick={() => {
            if (window.confirm(`Tirar ${nomeDe(p)} desta campanha? A ficha continua com você, e dá para trazer de volta.`)) {
              void tentar(desligar({ personagemId: p.id }))
            }
          }}>
            Tirar da campanha
          </button>
        </section>
      ))}
      {livres.map((p) => (
        <section key={p.id} className={p.estado === 'rascunho' ? 'cartao rascunho' : 'cartao'}>
          <strong>{nomeDe(p)}</strong>
          {p.estado === 'rascunho' && <span className="aviso">Rascunho, ainda não concluído.</span>}
          <button onClick={() => tentar(ligar({ personagemId: p.id, campanhaId }))}>
            Trazer para esta campanha
          </button>
        </section>
      ))}
      {!encerrada && <button
        className="discreto"
        onClick={() => tentar(comecar({ campanhaId }).then((id) => irPara(`/personagem/${id}`)))}
      >
        Criar personagem para esta campanha
      </button>}
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </>
  )
}

export default PersonagensNaCampanha
