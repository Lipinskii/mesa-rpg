import { useQuery, useQuery_experimental } from 'convex/react'
import { Link, useParams } from 'react-router'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { NOMES_DOS_TIPOS, chavesProprias } from '../../../convex/regras/conteudo'
import { mensagemDeErro } from '../../erros'
import { ListaDeCriaturas } from '../criaturas/Criaturas'
import { useCatalogo } from '../useCatalogo'
import { ROTA_DAS_CRIATURAS, TIPOS } from './cadastro'
import Lista from './Lista'
import NovaSenha from './NovaSenha'
import '../ficha/ficha.css'
import '../criacao/criacao.css'
import './catalogo.css'

/** O conteúdo próprio de uma campanha, para o mestre dela. */
export function CatalogoDaCampanha() {
  const { id = '' } = useParams()
  const campanha = useQuery_experimental({ query: api.campanhas.ver, args: { campanhaId: id } })
  if (campanha.status === 'pending') return <p>Carregando…</p>
  if (campanha.status === 'error') {
    return (
      <>
        <p className="aviso" role="alert">{mensagemDeErro(campanha.error)}</p>
        <Link to="/">Voltar para o início</Link>
      </>
    )
  }
  if (campanha.data.papel !== 'mestre') {
    return (
      <>
        <Link to={`/campanha/${id}`}>{campanha.data.nome}</Link>
        <p>Só o mestre mexe no catálogo da campanha. O que ele liberar aparece nas listas da sua ficha.</p>
      </>
    )
  }
  return (
    <Tela
      campanhaId={id as Id<'campanhas'>}
      base={`/campanha/${id}/catalogo`}
      acima={{ para: `/campanha/${id}`, nome: campanha.data.nome }}
      titulo="Catálogo"
      explica="O que você criar aqui vale só nesta campanha."
    />
  )
}

/** O conteúdo dos livros, que vale para todas as campanhas. */
export function CatalogoDosLivros() {
  const eu = useQuery(api.users.eu)
  if (!eu) return <p>Carregando…</p>
  if (!eu.cuidaDoCatalogo) return <p>Esta página não existe. <Link to="/">Voltar para o início</Link></p>
  return (
    <Tela
      base="/catalogo"
      acima={{ para: '/', nome: 'Início' }}
      titulo="Catálogo dos livros"
      explica="O que entra aqui aparece para todos, em todas as campanhas."
    />
  )
}

function Tela(props: {
  campanhaId?: Id<'campanhas'>
  base: string
  acima: { para: string; nome: string }
  titulo: string
  explica: string
}) {
  const { campanhaId, base } = props
  const { tipo: pedido } = useParams()
  const catalogo = useCatalogo({ campanhaId })
  const tipo = TIPOS.find((t) => t === pedido)
  const criaturas = pedido === ROTA_DAS_CRIATURAS

  if (!tipo && !criaturas) {
    const meus = (t: (typeof TIPOS)[number]) =>
      catalogo?.[t].filter((l) => !l.arquivado && (campanhaId ? l.campanhaId : chavesProprias(l.chave)[0] === l.chave)).length ?? 0
    return (
      <div className="catalogo">
        <Link to={props.acima.para} className="voltar">{props.acima.nome}</Link>
        <h1>{props.titulo}</h1>
        <p>{props.explica}</p>
        <nav className="tipos-do-catalogo" aria-label="Tipos de conteúdo">
          {TIPOS.map((t) => (
            <Link key={t} to={`${base}/${t}`}>
              <strong>{NOMES_DOS_TIPOS[t].varios}</strong>
              <span className="suave">{meus(t) === 0 ? 'Nada seu ainda' : `${meus(t)} ${campanhaId ? 'da campanha' : 'cadastrados aqui'}`}</span>
            </Link>
          ))}
          <Link to={`${base}/${ROTA_DAS_CRIATURAS}`}>
            <strong>Animais e monstros</strong>
            <span className="suave">Para os combates e a forma selvagem</span>
          </Link>
        </nav>
        {!campanhaId && <NovaSenha />}
      </div>
    )
  }
  return (
    <div className="catalogo">
      <Link to={base} className="voltar">{props.titulo}</Link>
      <h1>{tipo ? NOMES_DOS_TIPOS[tipo].varios : 'Animais e monstros'}</h1>
      {criaturas && <ListaDeCriaturas campanhaId={campanhaId} />}
      {tipo && (catalogo
        ? <Lista key={tipo} campanhaId={campanhaId} tipo={tipo} catalogo={catalogo} />
        : <p>Carregando…</p>)}
    </div>
  )
}
