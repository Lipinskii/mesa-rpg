import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation } from 'convex/react'
import { Link, useLocation, useNavigate } from 'react-router'
import { api } from '../../convex/_generated/api'
import { mensagemDeErro } from '../erros'
import { avisoDeEntrada, avisoDeSenhaNova } from './avisosDaConta'
import CampoDeSenha from './CampoDeSenha'

/** Na entrada com uma senha provisória, esta tela vem antes do resto do app. */
function TrocarSenha({ provisoria }: { provisoria?: boolean }) {
  const trocar = useMutation(api.contas.trocarSenha)
  const navegar = useNavigate()
  const visita = useLocation().key
  const [atual, setAtual] = useState('')
  const [nova, setNova] = useState('')
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [prontoNaVisita, setProntoNaVisita] = useState('')

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (ocupado) return
    setAviso('')
    setOcupado(true)
    try {
      const resultado = await trocar({ atual: atual.trim(), nova })
      if (resultado.success) {
        if (provisoria) navegar('/', { replace: true })
        setProntoNaVisita(visita)
        setAtual('')
        setNova('')
        return
      }
      const recusa = resultado.userError
      if (recusa.error === 'INVALID_CREDENTIALS') {
        setAviso(provisoria ? 'A senha provisória não confere.' : 'A senha atual não confere.')
      } else if (recusa.error === 'RATE_LIMITED') {
        setAviso(avisoDeEntrada(recusa))
      } else {
        setAviso(avisoDeSenhaNova(recusa))
      }
    } catch (erro) {
      setAviso(mensagemDeErro(erro))
    } finally {
      setOcupado(false)
    }
  }

  if (prontoNaVisita === visita) {
    return (
      <>
        <h1>Senha trocada</h1>
        <p role="status">Você continua aqui. Nos outros aparelhos, entre com a senha nova.</p>
        <Link to="/">Voltar para o início</Link>
      </>
    )
  }

  return (
    <>
      {!provisoria && <Link to="/">Voltar para o início</Link>}
      <h1>{provisoria ? 'Crie a sua senha' : 'Trocar senha'}</h1>
      {provisoria && (
        <p>Você entrou com uma senha provisória. Escolha uma só sua para continuar.</p>
      )}
      <form onSubmit={enviar} onChange={() => setAviso('')}>
        <CampoDeSenha
          id="senha-atual"
          rotulo={provisoria ? 'Senha provisória' : 'Senha atual'}
          valor={atual}
          mudar={setAtual}
        />
        <CampoDeSenha
          id="senha-nova"
          rotulo="Senha nova"
          valor={nova}
          mudar={setNova}
          nova
          dica="Pelo menos 10 caracteres. Não use uma senha que você já tem em outro site."
        />
        {aviso && <p className="aviso" role="alert">{aviso}</p>}
        <button disabled={ocupado}>{ocupado ? 'Trocando…' : 'Trocar senha'}</button>
      </form>
    </>
  )
}

export default TrocarSenha
