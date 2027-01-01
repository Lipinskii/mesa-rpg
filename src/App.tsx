import { useAuthActions } from '@convex-dev/auth/react'
import { useConvexAuth, useQuery } from 'convex/react'
import { BrowserRouter, Link, Route, Routes } from 'react-router'
import { api } from '../convex/_generated/api'
import Barreira from './Barreira'
import Campanha from './telas/Campanha'
import Campanhas from './telas/Campanhas'
import Creditos from './telas/Creditos'
import Combate from './telas/combate/Combate'
import Personagem from './telas/criacao/Criacao'
import { CatalogoDaCampanha, CatalogoDosLivros } from './telas/catalogo/Catalogo'
import Documentos from './telas/documentos/Documentos'
import Entrar from './telas/Entrar'
import Mapa from './telas/mapa/Mapa'
import Tv from './telas/mapa/Tv'
import MeusPersonagens from './telas/MeusPersonagens'
import TrocarSenha from './telas/TrocarSenha'

function App() {
  const { isLoading, isAuthenticated } = useConvexAuth()
  const { signOut } = useAuthActions()
  const eu = useQuery(api.users.eu, isAuthenticated ? {} : 'skip')

  if (isLoading) return <main><p>Carregando…</p></main>
  if (!isAuthenticated) return <Entrar />

  if (eu === undefined) return <main><p>Carregando…</p></main>
  if (eu === null) {
    return (
      <main>
        <h1>Mesa de RPG</h1>
        <p>A sua sessão terminou. Se a senha foi trocada, entre com a nova.</p>
        <button onClick={() => signOut()}>Entrar de novo</button>
      </main>
    )
  }

  const comum = (
    <>
      <header>
        <span>{`Olá, ${eu.nome}!`}</span>
        <button className="discreto" onClick={() => signOut()}>Sair</button>
      </header>
      <main>
        {eu.senhaProvisoria ? <TrocarSenha provisoria /> : (
          <Routes>
            <Route path="/" element={<><MeusPersonagens /><Campanhas /></>} />
            <Route path="/personagem/:id" element={<Personagem />} />
            <Route path="/campanha/:id" element={<Campanha />} />
            <Route path="/campanha/:id/combate" element={<Combate />} />
            <Route path="/campanha/:id/catalogo/:tipo?" element={<CatalogoDaCampanha />} />
            <Route path="/catalogo/:tipo?" element={<CatalogoDosLivros />} />
            <Route path="/campanha/:id/mapa" element={<Mapa />} />
            <Route path="/campanha/:id/documentos/:documentoId?" element={<Documentos />} />
            {eu.entraComSenha && <Route path="/senha" element={<TrocarSenha />} />}
            <Route path="/creditos" element={<Creditos />} />
            <Route
              path="*"
              element={<p>Esta página não existe. <Link to="/">Voltar para o início</Link></p>}
            />
          </Routes>
        )}
      </main>
      {!eu.senhaProvisoria && (
        <footer>
          {eu.cuidaDoCatalogo && <Link to="/catalogo">Catálogo dos livros</Link>}
          {eu.entraComSenha && <Link to="/senha">Trocar senha</Link>}
          <Link to="/creditos">Créditos</Link>
        </footer>
      )}
    </>
  )

  // Na TV aparece só o mapa, sem o topo e o rodapé.
  return (
    <Barreira><BrowserRouter>
      {eu.senhaProvisoria ? comum : (
        <Routes>
          <Route path="/campanha/:id/tv" element={<Tv />} />
          <Route path="*" element={comum} />
        </Routes>
      )}
    </BrowserRouter></Barreira>
  )
}

export default App
