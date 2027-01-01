import { useMemo, useRef, useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { CORES, ateOTraco, escreverTraco } from '../../../convex/regras/desenho'
import { gradeDe } from '../../../convex/regras/mapa'
import type { Grade, Medidas, Ponto } from '../../../convex/regras/mapa'
import { mensagemDeErro } from '../../erros'
import Desenhos from './Desenhos'
import type { Risco } from './Desenhos'
import type { Riscar } from './Visor'

const DEDO = 14 // o alcance da borracha, em pontos da tela
export const grossuraDo = (mapa: Medidas & { grade?: Grade }) => gradeDe(mapa).lado * 0.14

/** Riscar e apagar em um mapa. Quem usa decide onde pôr a camada e as ferramentas. */
export function useDesenho({ mapa, mestre, ativo, aoSair }: {
  mapa: Medidas & { _id: Id<'mapas'>; grade?: Grade }
  mestre: boolean
  ativo: boolean
  /** Com isto, as ferramentas ganham o botão de parar. */
  aoSair?: () => void
}) {
  const mapaId = mapa._id
  const salvos = useQuery(api.desenhos.doMapa, { mapaId })
  const guardar = useMutation(api.desenhos.riscar)
  const apagar = useMutation(api.desenhos.apagar)
  const desfazer = useMutation(api.desenhos.desfazer)
  const limpar = useMutation(api.desenhos.limpar)
  const [cor, setCor] = useState(CORES[0].chave)
  const [borracha, setBorracha] = useState(false)
  const [erro, setErro] = useState('')
  const [aoVivo, setAoVivo] = useState('')
  // O que já terminei ou apaguei, até o servidor confirmar.
  const [indo, setIndo] = useState<Risco[]>([])
  const [sumindo, setSumindo] = useState<string[]>([])
  const pontos = useRef<Ponto[]>([])
  const conta = useRef(0)
  const pedidos = useRef(new Set<string>())

  const lista = useMemo(
    () => [...(salvos ?? []).filter((d) => !sumindo.includes(d._id)), ...indo],
    [salvos, sumindo, indo],
  )
  const meus = (salvos ?? []).some((d) => d.meu)

  async function pedir(pedido: () => Promise<unknown>) {
    setErro('')
    try {
      await pedido()
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
    }
  }

  function passarBorracha(em: Ponto, ponto: number) {
    const alcance = Math.max(DEDO * ponto, grossuraDo(mapa))
    for (const d of salvos ?? []) {
      if (!(d.meu || mestre) || pedidos.current.has(d._id) || ateOTraco(em, d.traco) > alcance) continue
      pedidos.current.add(d._id)
      setSumindo((v) => [...v, d._id])
      void pedir(() => apagar({ desenhoId: d._id })).then(() => {
        pedidos.current.delete(d._id)
        setSumindo((v) => v.filter((id) => id !== d._id))
      })
    }
  }

  const mostrar = () => setAoVivo(pontos.current.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' '))

  async function terminar(ponto: number) {
    if (pontos.current.length === 0) return
    const novo = { _id: `novo-${conta.current++}`, cor, traco: escreverTraco(pontos.current, mapa, ponto * 0.7) }
    pontos.current = []
    setAoVivo('')
    setIndo((v) => [...v, novo])
    await pedir(() => guardar({ mapaId, cor, traco: novo.traco }))
    setIndo((v) => v.filter((d) => d !== novo))
  }

  const riscar: Riscar | undefined = ativo
    ? {
        comecar: (em, ponto) => {
          if (borracha) return passarBorracha(em, ponto)
          pontos.current = [em, em] // dois iguais, para um toque só já aparecer
          mostrar()
        },
        mover: (em, ponto) => {
          if (borracha) return passarBorracha(em, ponto)
          pontos.current.push(em)
          mostrar()
        },
        terminar: (ponto) => { if (!borracha) void terminar(ponto) },
        cancelar: () => { pontos.current = []; setAoVivo('') },
      }
    : undefined

  const grossura = grossuraDo(mapa)
  const camada = (
    <>
      <Desenhos lista={lista} grossura={grossura} />
      {aoVivo && <Desenhos lista={[{ _id: 'aoVivo', cor, traco: aoVivo }]} grossura={grossura} />}
    </>
  )

  const ferramentas = (
    <div className="ferramentas">
      <div className="cores" role="group" aria-label="Cor do risco">
        {CORES.map((c) => (
          <button
            key={c.chave}
            type="button"
            className="cor"
            style={{ background: c.cor }}
            aria-label={c.nome}
            aria-pressed={!borracha && c.chave === cor}
            onClick={() => { setCor(c.chave); setBorracha(false) }}
          />
        ))}
      </div>
      <div className="visor-botoes">
        {aoSair && <button type="button" className="discreto" onClick={aoSair}>Parar de desenhar</button>}
        <button type="button" className="discreto" aria-pressed={borracha} onClick={() => setBorracha(!borracha)}>Borracha</button>
        {meus && <button type="button" className="discreto" onClick={() => pedir(() => desfazer({ mapaId }))}>Desfazer</button>}
        {meus && !mestre && (
          <button type="button" className="discreto" onClick={() => {
            if (window.confirm('Apagar todos os seus desenhos deste mapa? Não dá para desfazer.')) void pedir(() => limpar({ mapaId }))
          }}>Limpar os meus</button>
        )}
        {mestre && lista.length > 0 && (
          <button
            type="button"
            className="discreto"
            onClick={() => {
              if (window.confirm('Apagar todos os desenhos deste mapa? Não dá para desfazer.')) {
                void pedir(() => limpar({ mapaId, deTodos: true }))
              }
            }}
          >
            Limpar tudo
          </button>
        )}
      </div>
      <p className="suave dica">
        {borracha
          ? `Passe o dedo ${mestre ? 'nos riscos' : 'nos seus riscos'} que quer apagar.`
          : 'Risque com um dedo. Com dois, você anda pelo mapa e aproxima.'}
      </p>
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </div>
  )

  return { camada, ferramentas, riscar }
}
