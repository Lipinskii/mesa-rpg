import { useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { Link, useNavigate } from 'react-router'
import { api } from '../../convex/_generated/api'
import { mensagemDeErro } from '../erros'

function MeusPersonagens() {
  const personagens = useQuery(api.personagens.meus)
  const comecar = useMutation(api.personagens.comecar)
  const irPara = useNavigate()
  const [criando, setCriando] = useState(false)
  const [erro, setErro] = useState('')

  async function criar() {
    setCriando(true)
    setErro('')
    try {
      const id = await comecar({})
      irPara(`/personagem/${id}`)
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
      setCriando(false)
    }
  }

  return (
    <>
      <h1>Meus personagens</h1>
      {personagens === undefined && <p>Carregando…</p>}
      {personagens?.length === 0 && <p className="suave">Você ainda não tem personagens.</p>}
      {personagens?.map((p) => (
        <Link
          key={p.id}
          to={`/personagem/${p.id}`}
          className={p.estado === 'rascunho' ? 'cartao rascunho' : 'cartao'}
        >
          <strong>{p.nome.trim() || 'Personagem sem nome'}</strong>
          <span className="suave">
            {[p.raca, p.classe, `nível ${p.nivel}`].filter(Boolean).join(', ')}
          </span>
          {p.vida && <BarraDeVida {...p.vida} />}
          {p.campanha && <span className="suave">Em {p.campanha.nome}</span>}
          {p.estado === 'rascunho' && (
            <span className="suave">
              Rascunho. {!p.raca ? 'Falta escolher a raça.' : !p.classe && 'Falta escolher a classe.'}
            </span>
          )}
          {p.estado === 'rascunho' && <span className="acao">Continuar criação</span>}
        </Link>
      ))}
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <button disabled={criando} onClick={criar}>Criar personagem</button>
    </>
  )
}

function BarraDeVida({ pv, maximo }: { pv: number; maximo: number }) {
  return (
    <span className="barra-de-vida">
      <span>
        Pontos de vida <strong>{pv} de {maximo}</strong>
      </span>
      <progress value={pv} max={maximo} aria-hidden="true" />
    </span>
  )
}

export default MeusPersonagens
