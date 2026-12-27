import { useState } from 'react'
import { useOauth, useSignInWithGoogle } from '@convex-dev/auth/methods/google/react'
import { api } from '../../convex/_generated/api'
import EntrarComSenha from './EntrarComSenha'

function Entrar() {
  const { signIn } = useSignInWithGoogle(api.auth)
  const { flowError } = useOauth()
  const [falhou, setFalhou] = useState(false)

  async function entrar() {
    setFalhou(false)
    try {
      await signIn()
    } catch {
      setFalhou(true)
    }
  }

  let aviso = ''
  if (flowError?.error === 'ACCESS_DENIED') {
    aviso = 'Você cancelou a entrada. Tente de novo quando quiser.'
  } else if (flowError || falhou) {
    aviso = 'Não foi possível entrar. Tente de novo.'
  }

  return (
    <main>
      <h1>Mesa de RPG</h1>
      <p>Entre para ver as suas campanhas e fichas.</p>
      {aviso && <p className="aviso" role="alert">{aviso}</p>}
      <button onClick={entrar}>Entrar com Google</button>
      <p className="ou"><span>ou</span></p>
      <EntrarComSenha />
    </main>
  )
}

export default Entrar
