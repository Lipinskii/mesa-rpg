import { useState } from 'react'
import { useQuery_experimental as useQuery } from 'convex/react'
import { Link, useParams } from 'react-router'
import { api } from '../../convex/_generated/api'
import { mensagemDeErro } from '../erros'

function Campanha() {
  const { id = '' } = useParams()
  const resposta = useQuery({ query: api.campanhas.ver, args: { campanhaId: id } })
  const [aviso, setAviso] = useState('')

  if (resposta.status === 'pending') return <p>Carregando…</p>

  if (resposta.status === 'error') {
    return (
      <>
        <p className="aviso" role="alert">{mensagemDeErro(resposta.error)}</p>
        <Link to="/">Voltar para as minhas campanhas</Link>
      </>
    )
  }

  const { nome, codigo, participantes } = resposta.data

  async function copiar(texto: string) {
    try {
      await navigator.clipboard.writeText(texto)
      setAviso('Código copiado.')
    } catch {
      setAviso('Não foi possível copiar. Anote o código.')
    }
  }

  return (
    <>
      <Link to="/">Voltar para as minhas campanhas</Link>
      <h1>{nome}</h1>

      {codigo && (
        <section className="cartao">
          <span>Código para os jogadores</span>
          <strong className="codigo">{codigo}</strong>
          <button onClick={() => copiar(codigo)}>Copiar código</button>
          <span role="status">{aviso}</span>
        </section>
      )}

      <h2>Participantes</h2>
      <ul>
        {participantes.map((pessoa, posicao) => (
          <li key={posicao}>
            {pessoa.nome}
            <span className="suave">{pessoa.papel === 'mestre' ? 'Mestre' : 'Jogador'}</span>
          </li>
        ))}
      </ul>
    </>
  )
}

export default Campanha