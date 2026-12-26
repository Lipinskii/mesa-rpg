import { useAuthActions } from '@convex-dev/auth/react'
import { useConvexAuth, useQuery } from 'convex/react'
import { BrowserRouter, Link, Route, Routes } from 'react-router'
import { api } from '../convex/_generated/api'
import Campanha from './telas/Campanha'
import Campanhas from './telas/Campanhas'
import Creditos from './telas/Creditos'
import Personagem from './telas/criacao/Criacao'
import Entrar from './telas/Entrar'
import MeusPersonagens from './telas/MeusPersonagens'

function App() {
  const { isLoading, isAuthenticated } = useConvexAuth()
  const { signOut } = useAuthActions()
  const eu = useQuery(api.users.eu)

  if (isLoading) return <main><p>Carregando…</p></main>
  if (!isAuthenticated) return <Entrar />

  return (
    <BrowserRouter>
      <header>
        <span>{eu ? `Olá, ${eu.nome}!` : ''}</span>
        <button className="discreto" onClick={() => signOut()}>Sair</button>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<><MeusPersonagens /><Campanhas /></>} />
          <Route path="/personagem/:id" element={<Personagem />} />
          <Route path="/campanha/:id" element={<Campanha />} />
          <Route path="/creditos" element={<Creditos />} />
          <Route
            path="*"
            element={<p>Esta página não existe. <Link to="/">Voltar para o início</Link></p>}
          />
        </Routes>
      </main>
      <footer>
        <Link to="/creditos">Créditos</Link>
      </footer>
    </BrowserRouter>
  )
}

export default App
