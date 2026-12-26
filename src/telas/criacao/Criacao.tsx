import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQuery_experimental } from 'convex/react'
import { ConvexError } from 'convex/values'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { api } from '../../../convex/_generated/api'
import type { Doc } from '../../../convex/_generated/dataModel'
import { ETAPAS, montarFicha } from '../../../convex/regras/ficha'
import type { Catalogo, Escolhas, Etapa } from '../../../convex/regras/ficha'
import { mensagemDeErro } from '../../erros'
import {
  EtapaAtributos,
  EtapaClasse,
  EtapaEquipamento,
  EtapaMagias,
  EtapaNome,
  EtapaPericias,
  EtapaRaca,
  EtapaRevisao,
  ResumoDaFicha,
} from './Etapas'
import { AJUDAS, NOMES } from './tipos'
import type { PropsDaEtapa } from './tipos'
import './criacao.css'

const TELAS: Record<Exclude<Etapa, 'revisao'>, (props: PropsDaEtapa) => React.ReactNode> = {
  nome: EtapaNome,
  raca: EtapaRaca,
  classe: EtapaClasse,
  atributos: EtapaAtributos,
  pericias: EtapaPericias,
  equipamento: EtapaEquipamento,
  magias: EtapaMagias,
}

/** Junta as mudanças ao que já existe, do mesmo jeito que o servidor faz. */
function aplicar<T extends Partial<Escolhas>>(atual: T, mudancas: Partial<Escolhas>): T {
  return {
    ...atual,
    ...mudancas,
    ...(mudancas.respostas && { respostas: { ...atual.respostas, ...mudancas.respostas } }),
    ...(mudancas.equipamento && {
      equipamento: { ...atual.equipamento, ...mudancas.equipamento },
    }),
  }
}

function Personagem() {
  const { id = '' } = useParams()
  const resposta = useQuery_experimental({
    query: api.personagens.verRascunho,
    args: { personagemId: id },
  })

  if (resposta.status === 'pending') return <p>Carregando…</p>
  if (resposta.status === 'error') {
    return (
      <>
        <p className="aviso" role="alert">{mensagemDeErro(resposta.error)}</p>
        <Link to="/">Voltar para o início</Link>
      </>
    )
  }
  const personagem = resposta.data
  if (personagem.estado === 'pronto') return <FichaPronta personagem={personagem} />
  return <Criacao key={personagem._id} personagem={personagem} />
}

function FichaPronta({ personagem }: { personagem: Doc<'personagens'> }) {
  const catalogo = useQuery(api.catalogo.paraCriacao, { campanhaId: personagem.campanhaId })
  return (
    <div className="criacao">
      <Link to="/">Meus personagens</Link>
      {!catalogo ? (
        <p>Carregando…</p>
      ) : (
        <>
          <div>
            <h1>Ficha pronta</h1>
            <p className="suave">Tudo salvo. A versão para usar na mesa ainda será criada.</p>
          </div>
          <ResumoDaFicha
            escolhas={personagem}
            ficha={montarFicha(personagem, catalogo)}
            catalogo={catalogo}
          />
        </>
      )}
    </div>
  )
}

function Criacao({ personagem }: { personagem: Doc<'personagens'> }) {
  const catalogo = useQuery(api.catalogo.paraCriacao, { campanhaId: personagem.campanhaId })
  if (!catalogo) return <p>Carregando…</p>
  return <Assistente personagem={personagem} catalogo={catalogo} />
}

function Assistente({
  personagem,
  catalogo,
}: {
  personagem: Doc<'personagens'>
  catalogo: Catalogo
}) {
  const salvarNoServidor = useMutation(api.personagens.salvar)
  const concluir = useMutation(api.personagens.concluir)
  const descartar = useMutation(api.personagens.descartar)
  const irParaPagina = useNavigate()

  const [parametros, setParametros] = useSearchParams()
  const pedida = ETAPAS.find((e) => e === parametros.get('etapa'))

  // Sem etapa no endereço, continua da primeira que faltava ao abrir.
  const [inicial] = useState<Etapa>(
    () => montarFicha(personagem, catalogo).pendencias[0]?.etapa ?? 'revisao',
  )

  // O que a tela mostra muda na hora; o servidor recebe logo depois, em um pedido só.
  const [escolhas, setEscolhas] = useState<Escolhas>(personagem)
  const [salvo, setSalvo] = useState<'salvo' | 'salvando' | 'erro'>('salvo')
  const [erro, setErro] = useState('')
  const [mapa, setMapa] = useState(false)
  const [concluindo, setConcluindo] = useState(false)
  const pendente = useRef<Partial<Escolhas>>({})
  const trocouEm = useRef(-Infinity)
  const mostrada = useRef<Etapa | null>(null)
  const destino = useRef<Etapa | null>(null)
  const relogio = useRef<number | undefined>(undefined)
  const emCurso = useRef<Promise<void>>(Promise.resolve())

  function enviar(): Promise<void> {
    window.clearTimeout(relogio.current)
    const mudancas = pendente.current
    if (Object.keys(mudancas).length === 0) return emCurso.current
    pendente.current = {}
    emCurso.current = emCurso.current.then(async () => {
      try {
        await salvarNoServidor({ personagemId: personagem._id, mudancas })
        setErro('')
        if (Object.keys(pendente.current).length === 0) setSalvo('salvo')
      } catch (motivo) {
        // Devolve para a fila, sem passar por cima do que foi mudado depois.
        pendente.current = aplicar(mudancas, pendente.current)
        setErro(
          motivo instanceof ConvexError
            ? mensagemDeErro(motivo)
            : 'Não deu para salvar. Confira a internet e tente de novo.',
        )
        setSalvo('erro')
      }
    })
    return emCurso.current
  }

  function salvar(mudancas: Partial<Escolhas>) {
    setEscolhas((atuais) => aplicar(atuais, mudancas))
    pendente.current = aplicar(pendente.current, mudancas)
    setSalvo('salvando')
    window.clearTimeout(relogio.current)
    relogio.current = window.setTimeout(enviar, 400)
  }

  // Ao sair da tela ou trocar de app, envia o que ainda não foi.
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

  const ficha = montarFicha(escolhas, catalogo)
  const pendenciaDe = (etapa: Etapa) => {
    const daEtapa = ficha.pendencias.filter((p) => p.etapa === etapa)
    return daEtapa.find((p) => p.situacao === 'rever') ?? daEtapa[0]
  }
  const etapa = pedida ?? inicial
  const posicao = ETAPAS.indexOf(etapa)
  // Antes de a tela nova aparecer, para o segundo toque já ser ignorado.
  useLayoutEffect(() => {
    if (mostrada.current && mostrada.current !== etapa) trocouEm.current = performance.now()
    mostrada.current = etapa
    destino.current = etapa
  }, [etapa])
  const pendencia = pendenciaDe(etapa)
  const Tela = etapa === 'revisao' ? null : TELAS[etapa]
  const propsDaEtapa: PropsDaEtapa = { escolhas, ficha, catalogo, salvar }

  function irPara(nova: Etapa) {
    setMapa(false)
    if (nova === destino.current) return
    destino.current = nova
    setParametros({ etapa: nova })
    window.scrollTo(0, 0)
  }

  async function aoConcluir() {
    setConcluindo(true)
    setErro('')
    await enviar()
    if (Object.keys(pendente.current).length > 0) {
      setConcluindo(false)
      return
    }
    try {
      await concluir({ personagemId: personagem._id })
      window.scrollTo(0, 0)
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
      setConcluindo(false)
    }
  }

  async function aoDescartar() {
    if (!window.confirm('Descartar este rascunho? Não dá para desfazer.')) return
    window.clearTimeout(relogio.current)
    pendente.current = {}
    try {
      await emCurso.current
      irParaPagina('/')
      await descartar({ personagemId: personagem._id })
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
    }
  }

  const estadoDa = (e: Etapa) => {
    if (e === 'revisao') return ficha.pendencias.length ? 'falta' : 'pronta'
    return pendenciaDe(e)?.situacao ?? 'pronta'
  }

  // Um toque duplo em "Continuar" não pode escolher algo na etapa seguinte.
  function ignorarToqueDuplo(evento: React.MouseEvent) {
    if (performance.now() - trocouEm.current < 500) {
      evento.preventDefault()
      evento.stopPropagation()
    }
  }

  return (
    <div className="criacao" onClickCapture={ignorarToqueDuplo}>
      <div className="linha">
        <Link to="/">Meus personagens</Link>
        <span className={salvo === 'erro' ? 'aviso' : 'suave'} role="status">
          {salvo === 'salvo' ? 'Rascunho salvo' : salvo === 'salvando' ? 'Salvando…' : 'Não salvou'}
        </span>
      </div>

      <div>
        <div className="linha">
          <span className="suave">
            Etapa {posicao + 1} de {ETAPAS.length}
          </span>
          <button type="button" className="texto" aria-expanded={mapa} onClick={() => setMapa(!mapa)}>
            {mapa ? 'Fechar etapas' : 'Ver etapas'}
          </button>
        </div>
        <div className="barras" aria-hidden="true">
          {ETAPAS.map((e) => (
            <div key={e} className={e === etapa ? 'atual' : estadoDa(e)} />
          ))}
        </div>
      </div>

      {mapa ? (
        <>
          <div className="opcoes">
            {ETAPAS.map((e) => (
              <button
                key={e}
                type="button"
                className="opcao etapa"
                aria-current={e === etapa ? 'step' : undefined}
                onClick={() => irPara(e)}
              >
                <strong>{NOMES[e]}</strong>
                {e !== 'revisao' && (
                  <span className={pendenciaDe(e) ? 'aviso' : 'suave'}>
                    {pendenciaDe(e)?.motivo ?? 'Pronta'}
                  </span>
                )}
              </button>
            ))}
          </div>
          <button type="button" className="texto" onClick={aoDescartar}>
            Descartar rascunho
          </button>
        </>
      ) : (
        <>
          <div>
            <h1>{NOMES[etapa]}</h1>
            <p className="suave">{AJUDAS[etapa]}</p>
          </div>
          {pendencia?.situacao === 'rever' && (
            <p className="caixa-aviso" role="status">{pendencia.motivo}</p>
          )}
          {Tela ? <Tela key={etapa} {...propsDaEtapa} /> : <EtapaRevisao {...propsDaEtapa} irPara={irPara} />}
        </>
      )}

      {erro && <p className="aviso" role="alert">{erro}</p>}
      {salvo === 'erro' && (
        <button type="button" className="contorno" onClick={() => void enviar()}>
          Tentar salvar de novo
        </button>
      )}

      {!mapa && (
        <div className="rodape">
          {pendencia?.situacao === 'falta' && <p className="aviso">{pendencia.motivo}</p>}
          <div>
            {posicao > 0 && (
              <button type="button" className="neutro" onClick={() => irPara(ETAPAS[posicao - 1])}>
                Voltar
              </button>
            )}
            {etapa === 'revisao' ? (
              <button
                type="button"
                disabled={concluindo || ficha.pendencias.length > 0}
                onClick={aoConcluir}
              >
                {concluindo ? 'Concluindo…' : 'Concluir ficha'}
              </button>
            ) : (
              <button type="button" onClick={() => irPara(ETAPAS[posicao + 1])}>
                Continuar
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default Personagem
