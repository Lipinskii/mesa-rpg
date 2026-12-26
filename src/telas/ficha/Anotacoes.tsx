import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Doc, Id } from '../../../convex/_generated/dataModel'
import { mensagemDeErro } from '../../erros'

function Anotacoes({ personagemId }: { personagemId: Id<'personagens'> }) {
  const anotacoes = useQuery(api.anotacoes.listar, { personagemId })
  const criar = useMutation(api.anotacoes.criar)
  const devolver = useMutation(api.anotacoes.devolver)
  const [aberta, setAberta] = useState<string>('')
  const [removidas, setRemovidas] = useState<{ id: Id<'anotacoes'>; nome: string }[]>([])
  const [erro, setErro] = useState('')
  const [criando, setCriando] = useState(false)
  const removida = removidas.at(-1)

  async function tentar(acao: () => Promise<void>) {
    setErro('')
    try {
      await acao()
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
    }
  }

  return (
    <section className="grupo">
      <h2>Anotações</h2>
      <p className="suave">Só você vê o que escrever aqui. Nem o mestre tem acesso.</p>
      {removida && (
        <div className="recado" role="status">
          <span>{removida.nome} foi removido.</span>
          <button
            type="button"
            onClick={() =>
              tentar(async () => {
                await devolver({ anotacaoId: removida.id })
                setRemovidas(removidas.slice(0, -1))
              })
            }
          >
            Devolver
          </button>
        </div>
      )}
      {anotacoes === undefined && <p>Carregando…</p>}
      {anotacoes?.map((anotacao) => (
        <Bloco
          key={anotacao._id}
          anotacao={anotacao}
          aberto={aberta === anotacao._id}
          aoTocar={() => setAberta(aberta === anotacao._id ? '' : anotacao._id)}
          aoRemover={(nome) => setRemovidas([...removidas, { id: anotacao._id, nome }].slice(-10))}
        />
      ))}
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <button
        type="button"
        disabled={criando}
        onClick={() =>
          tentar(async () => {
            setCriando(true)
            try {
              setAberta(await criar({ personagemId }))
            } finally {
              setCriando(false)
            }
          })
        }
      >
        Novo bloco
      </button>
    </section>
  )
}

type Texto = { titulo: string; texto: string }

function Bloco(props: {
  anotacao: Doc<'anotacoes'>
  aberto: boolean
  aoTocar: () => void
  aoRemover: (nome: string) => void
}) {
  const { anotacao } = props
  const salvar = useMutation(api.anotacoes.salvar)
  const remover = useMutation(api.anotacoes.remover)
  // Depois da primeira letra, vale o que está na tela, para o banco não passar por cima.
  const [rascunho, setRascunho] = useState<Texto | null>(null)
  const [estado, setEstado] = useState<'salvo' | 'salvando' | 'erro'>('salvo')
  const [erro, setErro] = useState('')
  const pendente = useRef<Partial<Texto> | null>(null)
  const relogio = useRef<number | undefined>(undefined)
  const atual = rascunho ?? anotacao

  async function enviar() {
    window.clearTimeout(relogio.current)
    const mudancas = pendente.current
    if (!mudancas) return
    pendente.current = null
    try {
      await salvar({ anotacaoId: anotacao._id, ...mudancas })
      if (!pendente.current) {
        setEstado('salvo')
        setErro('')
      }
    } catch (motivo) {
      pendente.current = { ...mudancas, ...(pendente.current ?? {}) }
      setEstado('erro')
      setErro(mensagemDeErro(motivo))
    }
  }

  function mudar(mudancas: Partial<Texto>) {
    setRascunho({ titulo: atual.titulo, texto: atual.texto, ...mudancas })
    pendente.current = { ...pendente.current, ...mudancas }
    setEstado('salvando')
    window.clearTimeout(relogio.current)
    relogio.current = window.setTimeout(enviar, 600)
  }

  // Ao fechar a aba ou trocar de app, envia o que ainda não foi.
  const enviarAgora = useRef(enviar)
  useEffect(() => {
    enviarAgora.current = enviar
  })
  useEffect(() => {
    const aoEsconder = () => {
      if (document.visibilityState === 'hidden') void enviarAgora.current()
    }
    document.addEventListener('visibilitychange', aoEsconder)
    return () => {
      document.removeEventListener('visibilitychange', aoEsconder)
      void enviarAgora.current()
    }
  }, [])

  const nome = atual.titulo.trim() || 'Bloco sem título'

  async function aoRemover() {
    await enviar()
    try {
      await remover({ anotacaoId: anotacao._id })
      props.aoRemover(nome)
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
    }
  }

  return (
    <div className="linha-ficha">
      <button type="button" aria-expanded={props.aberto} onClick={props.aoTocar}>
        <span>
          <strong>{nome}</strong>
          {!props.aberto && (
            <span className="suave previa">{atual.texto.trim().split('\n')[0] || 'Vazio'}</span>
          )}
        </span>
      </button>
      {props.aberto && (
        <div className="anotacao">
          <label>
            Título
            <input
              type="text"
              maxLength={80}
              autoComplete="off"
              value={atual.titulo}
              onChange={(e) => mudar({ titulo: e.target.value })}
            />
          </label>
          <label>
            Texto
            <textarea
              rows={7}
              value={atual.texto}
              onChange={(e) => mudar({ texto: e.target.value })}
            />
          </label>
          {erro && <p className="aviso" role="alert">{erro}</p>}
          <div className="rodape-da-nota">
            <span className={estado === 'erro' ? 'aviso' : 'suave'} role="status">
              {estado === 'salvo' ? 'Salvo' : estado === 'salvando' ? 'Salvando…' : 'Não salvou'}
            </span>
            {estado === 'erro' && (
              <button type="button" className="discreto" onClick={() => void enviar()}>
                Tentar de novo
              </button>
            )}
            <button type="button" className="discreto-texto" onClick={aoRemover}>
              Remover bloco
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default Anotacoes
