import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQuery_experimental as useQueryComErro } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { useNavigate } from 'react-router'
import { api } from '../../../convex/_generated/api'
import { mensagemDeErro } from '../../erros'
import { useTentar } from '../combate/useTentar'
import Visor from '../mapa/Visor'
import '../mapa/mapa.css'
import Editor from './Editor'
import Entregar from './Entregar'
import LeitorDePdf from './LeitorDePdf'

type Dados = FunctionReturnType<typeof api.documentos.ver>

function Leitura({ documentoId }: { documentoId: string }) {
  const documento = useQueryComErro({ query: api.documentos.ver, args: { documentoId } })
  const [editando, setEditando] = useState(false)
  if (documento.status === 'pending') return <p>Carregando…</p>
  if (documento.status === 'error') return <p className="aviso" role="alert">{mensagemDeErro(documento.error)}</p>
  if (editando && documento.data.mestre) {
    return <Editor campanhaId={documento.data.campanhaId} documento={documento.data} aoFechar={() => setEditando(false)} />
  }
  return <Aberto documento={documento.data} aoEditar={() => setEditando(true)} />
}

function Aberto({ documento, aoEditar }: { documento: Dados; aoEditar: () => void }) {
  const { _id, titulo, texto, anexos, mestre, visto, de, com, campanhaId } = documento
  const pessoas = useQuery(api.documentos.pessoas, { campanhaId })
  const abriu = useMutation(api.documentos.abriu)
  const apagar = useMutation(api.documentos.apagar)
  const mostrarNaTv = useMutation(api.documentos.mostrarNaTv)
  const irPara = useNavigate()
  const { erro, tentar } = useTentar()
  const [mostrando, setMostrando] = useState(false)

  useEffect(() => {
    // Sem internet, o aviso de novo só fica mais um tempo.
    if (!visto) abriu({ documentoId: _id }).catch(() => {})
  }, [visto, abriu, _id])

  async function apagarDeVez() {
    if (!window.confirm(`Apagar "${titulo}"? Ele some também para quem recebeu. Não dá para desfazer.`)) return
    if (await tentar(() => apagar({ documentoId: _id }))) irPara(`/campanha/${campanhaId}/documentos`)
  }

  const todos = pessoas?.every((p) => com.some((c) => c.usuarioId === p.id))
  return (
    <>
      <h1>{titulo}</h1>
      {de && <p className="suave">{`${de} mostrou a você.`}</p>}
      {texto && <div className="papel">{texto}</div>}
      {anexos.map((a, n) => (a.paginas !== null
        ? <LeitorDePdf key={a._id} url={a.url} nome={a.nome ?? titulo} paginas={a.paginas} medidas={a} />
        : (
          <Visor
            key={a._id}
            url={a.url}
            nome={anexos.length > 1 ? `${titulo}, arquivo ${n + 1}` : titulo}
            medidas={a}
            botao={mestre && (
              <button
                type="button"
                className="discreto"
                aria-pressed={a.naTv}
                onClick={() => tentar(() => mostrarNaTv({ campanhaId, anexoId: a.naTv ? undefined : a._id }))}
              >
                {a.naTv ? 'Tirar da TV' : 'Mostrar na TV'}
              </button>
            )}
          />
        )))}
      {mestre && anexos.some((a) => a.paginas !== null) && (
        <p className="suave dica">A TV mostra só imagens. Para mostrar uma página do PDF, envie a página como imagem.</p>
      )}
      {!texto && anexos.length === 0 && <p>Este documento está vazio.</p>}

      {pessoas && mestre && (
        <section className="cartao">
          <h2>Quem recebe</h2>
          <Entregar documentoId={_id} pessoas={pessoas} com={com} mestre />
        </section>
      )}
      {pessoas && !mestre && pessoas.length > 1 && (todos ? <p className="suave">Todo o grupo já pode ver.</p> : (
        <section className="cartao">
          <p>{com.length === 1 ? 'Só você e o mestre veem.' : 'Nem todo o grupo pode ver.'}</p>
          {mostrando
            ? <><p className="suave">Quem você escolher passa a ver. Só o mestre pode desfazer.</p><Entregar documentoId={_id} pessoas={pessoas} com={com} /></>
            : <button type="button" onClick={() => setMostrando(true)}>Mostrar a alguém</button>}
        </section>
      ))}

      {mestre && (
        <div className="visor-botoes">
          <button type="button" className="discreto" onClick={aoEditar}>Editar</button>
          <button type="button" className="perigo" onClick={apagarDeVez}>Apagar</button>
        </div>
      )}
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </>
  )
}

export default Leitura
