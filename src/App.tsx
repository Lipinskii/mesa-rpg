import { useAuthActions } from '@convex-dev/auth/react'
import { useConvexAuth, useQuery } from 'convex/react'
import { api } from '../convex/_generated/api'
import Entrar from './telas/Entrar'

function App() {
  const { isLoading, isAuthenticated } = useConvexAuth()
  const { signOut } = useAuthActions()
  const eu = useQuery(api.users.eu)

  if (isLoading) return <main><p>Carregando…</p></main>
  if (!isAuthenticated) return <Entrar />

  return (
    <main>
      <h1>Mesa de RPG</h1>
      <p>{eu ? `Olá, ${eu.nome}!` : 'Carregando…'}</p>
      <button onClick={() => signOut()}>Sair</button>
    </main>
  )
}

export default App