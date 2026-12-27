import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  useSignInWithUsernamePassword,
  useSignUpWithUsernamePassword,
} from '@convex-dev/auth/methods/username-password/react'
import { api } from '../../convex/_generated/api'
import { avisoDeEntrada, avisoDeSenhaNova } from './avisosDaConta'
import CampoDeSenha from './CampoDeSenha'

function EntrarComSenha() {
  const { signIn, pending: entrando } = useSignInWithUsernamePassword(api.auth)
  const { signUp, pending: criando } = useSignUpWithUsernamePassword({
    signUpWithUsernamePassword: api.contas.criarConta,
  })
  const [contaNova, setContaNova] = useState(false)
  const [usuario, setUsuario] = useState('')
  const [senha, setSenha] = useState('')
  const [aviso, setAviso] = useState('')
  const [esqueceu, setEsqueceu] = useState(false)
  const ocupado = entrando || criando

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (ocupado) return
    setAviso('')
    const dados = { username: usuario.trim().replace(/ +/g, ' '), password: senha }
    if (contaNova) {
      const resultado = await signUp(dados)
      if (resultado.status === 'error') setAviso(avisoDeSenhaNova(resultado.userError))
    } else {
      // Nenhuma senha tem espaço nas pontas: se veio um, foi ao copiar e colar.
      const resultado = await signIn({ ...dados, password: senha.trim() })
      if (resultado.status === 'error') setAviso(avisoDeEntrada(resultado.userError))
    }
  }

  function trocarDeModo() {
    setContaNova(!contaNova)
    setSenha('')
    setAviso('')
    setEsqueceu(false)
  }

  return (
    <form onSubmit={enviar} onChange={() => setAviso('')}>
      <h2>{contaNova ? 'Criar conta' : 'Usuário e senha'}</h2>
      <div className="campo">
        <label htmlFor="usuario">Usuário</label>
        <input
          id="usuario"
          name="usuario"
          value={usuario}
          onChange={(e) => setUsuario(e.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby={contaNova ? 'usuario-dica' : undefined}
          required
        />
        {contaNova && (
          <p id="usuario-dica" className="suave dica">
            É o nome que a sua mesa vai ver, de 3 a 30 letras ou números. Não precisa de e-mail.
          </p>
        )}
      </div>
      <CampoDeSenha
        key={contaNova ? 'nova' : 'atual'}
        id="senha"
        rotulo="Senha"
        valor={senha}
        mudar={setSenha}
        nova={contaNova}
        dica={
          contaNova
            ? 'Pelo menos 10 caracteres. Não use uma senha que você já tem em outro site.'
            : undefined
        }
      />
      {contaNova && (
        <p className="suave dica">
          Guarde bem a senha: sem e-mail, o app não consegue mandar outra para você.
        </p>
      )}
      {aviso && <p className="aviso" role="alert">{aviso}</p>}
      <button disabled={ocupado}>
        {contaNova
          ? criando ? 'Criando…' : 'Criar conta'
          : entrando ? 'Entrando…' : 'Entrar'}
      </button>
      <button type="button" className="discreto" disabled={ocupado} onClick={trocarDeModo}>
        {contaNova ? 'Já tenho conta' : 'Criar uma conta nova'}
      </button>
      {!contaNova && (
        <button
          type="button"
          className="so-texto"
          aria-expanded={esqueceu}
          onClick={() => setEsqueceu(!esqueceu)}
        >
          Esqueci a senha
        </button>
      )}
      {esqueceu && (
        <p role="status">
          Peça uma senha provisória a quem cuida do site e diga qual é o seu usuário. As suas
          fichas continuam guardadas.
        </p>
      )}
    </form>
  )
}

export default EntrarComSenha
