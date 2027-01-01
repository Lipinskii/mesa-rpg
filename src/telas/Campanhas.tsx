import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { Link, useNavigate } from 'react-router'
import { api } from '../../convex/_generated/api'
import { mensagemDeErro } from '../erros'

function Campanhas() {
  const campanhas = useQuery(api.campanhas.minhas)
  const criar = useMutation(api.campanhas.criar)
  const entrar = useMutation(api.campanhas.entrar)
  const irPara = useNavigate()

  const [nome, setNome] = useState('')
  const [codigo, setCodigo] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erroAoCriar, setErroAoCriar] = useState('')
  const [erroAoEntrar, setErroAoEntrar] = useState('')

  async function enviarNome(evento: FormEvent) {
    evento.preventDefault()
    setEnviando(true)
    setErroAoCriar('')
    try {
      const id = await criar({ nome })
      irPara(`/campanha/${id}`)
    } catch (erro) {
      setErroAoCriar(mensagemDeErro(erro))
      setEnviando(false)
    }
  }

  async function enviarCodigo(evento: FormEvent) {
    evento.preventDefault()
    setEnviando(true)
    setErroAoEntrar('')
    try {
      const id = await entrar({ codigo })
      irPara(`/campanha/${id}`)
    } catch (erro) {
      setErroAoEntrar(mensagemDeErro(erro))
      setEnviando(false)
    }
  }

  const encerradas = campanhas?.filter((c) => c.encerrada) ?? []
  const cartao = (campanha: NonNullable<typeof campanhas>[number]) => (
    <Link key={campanha.id} to={`/campanha/${campanha.id}`} className="cartao">
      <strong>{campanha.nome}</strong>
      <span className="suave">{campanha.papel === 'mestre' ? 'Mestre' : 'Jogador'}</span>
    </Link>
  )

  return (
    <>
      <h2>Minhas campanhas</h2>

      {campanhas === undefined && <p>Carregando…</p>}
      {campanhas?.length === 0 && (
        <p className="suave">
          Você ainda não participa de nenhuma campanha. Crie a sua ou peça o código ao mestre.
        </p>
      )}
      {campanhas?.filter((c) => !c.encerrada).map(cartao)}
      {encerradas.length > 0 && (
        <details className="encerradas">
          <summary>Encerradas ({encerradas.length})</summary>
          <div>{encerradas.map(cartao)}</div>
        </details>
      )}

      <form onSubmit={enviarCodigo}>
        <h3>Entrar com código</h3>
        <label htmlFor="codigo">Código</label>
        <input
          id="codigo"
          value={codigo}
          onChange={(evento) => setCodigo(evento.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          required
        />
        {erroAoEntrar && <p className="aviso" role="alert">{erroAoEntrar}</p>}
        <button disabled={enviando}>Entrar na campanha</button>
      </form>

      <form onSubmit={enviarNome}>
        <h3>Criar campanha</h3>
        <label htmlFor="nome">Nome</label>
        <input
          id="nome"
          value={nome}
          onChange={(evento) => setNome(evento.target.value)}
          autoComplete="off"
          maxLength={60}
          required
        />
        {erroAoCriar && <p className="aviso" role="alert">{erroAoCriar}</p>}
        <button disabled={enviando}>Criar campanha</button>
      </form>
    </>
  )
}

export default Campanhas
