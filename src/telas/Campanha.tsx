import { useState } from 'react'
import { useMutation, useQuery_experimental as useQuery } from 'convex/react'
import { Link, useNavigate, useParams } from 'react-router'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'
import { mensagemDeErro } from '../erros'
import AvisoDeCombate from './combate/AvisoDeCombate'
import ModoCombate from './combate/ModoCombate'
import CuidarDaCampanha from './CuidarDaCampanha'
import AvisoDeDocumento from './documentos/AvisoDeDocumento'
import { FichasParaOMestre, Grupo } from './FichasDaCampanha'
import AvisoDeMapa from './mapa/AvisoDeMapa'
import PersonagensNaCampanha from './PersonagensNaCampanha'

function Campanha() {
  const { id = '' } = useParams()
  const resposta = useQuery({ query: api.campanhas.ver, args: { campanhaId: id } })
  const [aviso, setAviso] = useState('')
  const sair = useMutation(api.campanhas.sair)
  const irPara = useNavigate()
  const [erroAoSair, setErroAoSair] = useState('')

  if (resposta.status === 'pending') return <p>Carregando…</p>

  if (resposta.status === 'error') {
    return (
      <>
        <p className="aviso" role="alert">{mensagemDeErro(resposta.error)}</p>
        <Link to="/">Voltar para as minhas campanhas</Link>
      </>
    )
  }

  const { nome, papel, codigo, participantes, encerrada, jogadores } = resposta.data

  async function copiar(texto: string) {
    try {
      await navigator.clipboard.writeText(texto)
      setAviso('Código copiado.')
    } catch {
      setAviso('Não foi possível copiar. Anote o código.')
    }
  }

  async function sairDaCampanha() {
    if (!window.confirm(`Sair de "${nome}"? Para voltar, você vai precisar do código.`)) return
    setErroAoSair('')
    try {
      await sair({ campanhaId: id as Id<'campanhas'> })
      irPara('/')
    } catch (erro) {
      setErroAoSair(mensagemDeErro(erro))
    }
  }

  return (
    <>
      <Link to="/">Voltar para as minhas campanhas</Link>
      <h1>{nome}</h1>

      {encerrada && (
        <p className="aviso">
          Esta campanha está encerrada.{' '}
          {papel === 'mestre' ? 'Você pode reabrir mais abaixo.' : 'Os documentos que você recebeu continuam aqui.'}
        </p>
      )}
      {!encerrada && (papel === 'mestre'
        ? <ModoCombate campanhaId={id as Id<'campanhas'>} />
        : <AvisoDeCombate campanhaId={id as Id<'campanhas'>} />)}
      {papel === 'jogador' && <AvisoDeDocumento campanhaId={id as Id<'campanhas'>} />}

      {codigo && !encerrada && (
        <section className="cartao">
          <span>Código para os jogadores</span>
          <strong className="codigo">{codigo}</strong>
          <button onClick={() => copiar(codigo)}>Copiar código</button>
          <span role="status">{aviso}</span>
        </section>
      )}

      {papel === 'mestre' && (
        <Link to={`/campanha/${id}/catalogo`} className="botao">Catálogo</Link>
      )}
      {papel === 'mestre'
        ? <Link to={`/campanha/${id}/mapa`} className="botao">Mapas de combate</Link>
        : <AvisoDeMapa campanhaId={id as Id<'campanhas'>} />}
      <Link to={`/campanha/${id}/documentos`} className="botao">Documentos</Link>

      {papel === 'mestre' && <FichasParaOMestre campanhaId={id as Id<'campanhas'>} />}

      <h2>Participantes</h2>
      <ul>
        {participantes.map((pessoa, posicao) => (
          <li key={posicao}>
            <span className="participante">{pessoa.nome}</span>
            <span className="suave">{pessoa.papel === 'mestre' ? 'Mestre' : 'Jogador'}</span>
          </li>
        ))}
      </ul>

      <PersonagensNaCampanha campanhaId={id as Id<'campanhas'>} encerrada={encerrada} />
      {papel === 'jogador' && <Grupo campanhaId={id as Id<'campanhas'>} />}

      {papel === 'mestre' && (
        <CuidarDaCampanha
          campanhaId={id as Id<'campanhas'>}
          nome={nome}
          encerrada={encerrada}
          jogadores={jogadores}
        />
      )}
      {papel === 'jogador' && (
        <button className="discreto" onClick={sairDaCampanha}>Sair da campanha</button>
      )}
      {erroAoSair && <p className="aviso" role="alert">{erroAoSair}</p>}
    </>
  )
}

export default Campanha
