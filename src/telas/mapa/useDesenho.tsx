import { useMemo, useRef, useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import {
  CORES, FORMAS, METROS_MAXIMOS, anguloEntre, ateOTraco, encaixarNoGrid, escreverTraco, estaDentro, estaNaArea,
  metrosValem, nomeDaArea,
} from '../../../convex/regras/desenho'
import type { Area, Forma } from '../../../convex/regras/desenho'
import { centroDa, gradeDe } from '../../../convex/regras/mapa'
import type { Grade, Medidas, Ponto } from '../../../convex/regras/mapa'
import { juntar, nomeDaMedida } from '../../../convex/regras/textos'
import { mensagemDeErro } from '../../erros'
import Desenhos from './Desenhos'
import type { Desenho } from './Desenhos'
import type { Miniatura } from './miniatura'
import { TREMIDA } from './Visor'
import type { Riscar } from './Visor'

const DEDO = 14 // o alcance da borracha, em pontos da tela
const NINGUEM: Miniatura[] = []

type Ferramenta = 'risco' | 'borracha' | Forma
const aponta = (forma: Forma) => forma === 'cone' || forma === 'linha'
type Tamanho = { escolha: string; digitado: string } // escolha "outro" usa o digitado

/** Os inimigos que o jogador ainda não conhece contam, mas sem nome. */
function escreverQuem(dentro: Miniatura[]) {
  const semNome = dentro.filter((m) => m.nome === null).length
  return juntar([
    ...dentro.flatMap((m) => m.nome ?? []),
    ...(semNome > 0 ? [semNome === 1 ? '1 inimigo' : `${semNome} inimigos`] : []),
  ])
}

/** Riscar, marcar áreas e apagar em um mapa. Quem usa decide onde pôr a camada e as ferramentas. */
export function useDesenho({ mapa, mestre, ativo, miniaturas = NINGUEM, aoSair }: {
  mapa: Medidas & { _id: Id<'mapas'>; grade?: Grade }
  mestre: boolean
  ativo: boolean
  /** Para dizer quem está dentro das áreas. */
  miniaturas?: Miniatura[]
  /** Com isto, as ferramentas ganham o botão de parar. */
  aoSair?: () => void
}) {
  const mapaId = mapa._id
  const { largura, altura, grade: ajustada } = mapa
  const grade = useMemo(() => gradeDe({ largura, altura, grade: ajustada }), [largura, altura, ajustada])
  const salvos = useQuery(api.desenhos.doMapa, { mapaId })
  const guardar = useMutation(api.desenhos.guardar)
  const apagar = useMutation(api.desenhos.apagar)
  const desfazer = useMutation(api.desenhos.desfazer)
  const limpar = useMutation(api.desenhos.limpar)
  const [cor, setCor] = useState(CORES[0].chave)
  const [ferramenta, setFerramenta] = useState<Ferramenta>('risco')
  const [tamanhos, setTamanhos] = useState<Partial<Record<Forma, Tamanho>>>({})
  const [erro, setErro] = useState('')
  const [aoVivo, setAoVivo] = useState('')
  const [areaViva, setAreaViva] = useState<Area | null>(null)
  const [vista, setVista] = useState<string | null>(null) // a área de que a tela está falando
  // O que já terminei ou apaguei, até o servidor confirmar.
  const [indo, setIndo] = useState<Desenho[]>([])
  const [sumindo, setSumindo] = useState<string[]>([])
  const pontos = useRef<Ponto[]>([])
  const apontou = useRef(false)
  const conta = useRef(0)
  const pedidos = useRef(new Set<string>())

  const lista = useMemo<Desenho[]>(
    () => [...(salvos ?? []).filter((d) => !sumindo.includes(d._id)), ...indo],
    [salvos, sumindo, indo],
  )
  const meus = (salvos ?? []).some((d) => d.meu)
  const formaAtual = FORMAS.find((f) => f.chave === ferramenta)
  const daVista = lista.find((d) => d._id === vista)
  const area = areaViva ?? daVista?.area
  const dentro = area ? miniaturas.filter((m) => m.lugar && estaDentro(area, grade, m.lugar, m.casas)) : NINGUEM

  const tamanhoDe = (f: (typeof FORMAS)[number]): Tamanho =>
    tamanhos[f.chave] ?? { escolha: String(f.tamanhos[1]), digitado: '' }
  const metrosDe = (f: (typeof FORMAS)[number]) => {
    const { escolha, digitado } = tamanhoDe(f)
    return escolha === 'outro' ? Number(digitado.replace(/\s*m?\s*$/i, '').replace(',', '.').trim() || NaN) : Number(escolha)
  }

  async function pedir<T>(pedido: () => Promise<T>) {
    setErro('')
    try {
      return await pedido()
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
    }
  }

  async function sumir(d: { _id: Id<'desenhos'> }) {
    pedidos.current.add(d._id)
    setSumindo((v) => [...v, d._id])
    await pedir(() => apagar({ desenhoId: d._id }))
    pedidos.current.delete(d._id)
    setSumindo((v) => v.filter((id) => id !== d._id))
  }

  function passarBorracha(em: Ponto, ponto: number, comeco: boolean) {
    const alcance = Math.max(DEDO * ponto, grade.lado * 0.14)
    const posso = (salvos ?? []).filter((d) => (d.meu || mestre) && !pedidos.current.has(d._id))
    const riscos = posso.filter((d) => d.traco && ateOTraco(em, d.traco) <= alcance)
    // A área só sai com um toque nela, e uma por vez: a de cima. Senão sairia junto com os riscos.
    const deCima = comeco && riscos.length === 0 ? posso.filter((d) => d.area && estaNaArea(d.area, grade, em)).at(-1) : undefined
    for (const d of deCima ? [deCima] : riscos) void sumir(d)
  }

  const mostrar = () => setAoVivo(pontos.current.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' '))

  async function terminar(novo: Omit<Desenho, '_id'>) {
    const provisorio = { _id: `novo-${conta.current++}`, ...novo }
    pontos.current = []
    setAoVivo('')
    setAreaViva(null)
    setIndo((v) => [...v, provisorio])
    if (novo.area) setVista(provisorio._id)
    const id = await pedir(() => guardar({ mapaId, ...novo }))
    setIndo((v) => v.filter((d) => d !== provisorio))
    setVista((v) => (v === provisorio._id ? (id ?? null) : v))
  }

  /** O círculo e o quadrado seguem o dedo. O cone e a linha saem de onde ele encostou e apontam para ele. */
  function marcar(f: (typeof FORMAS)[number], em: Ponto, ponto: number) {
    const [inicio] = pontos.current
    apontou.current = aponta(f.chave) && Math.hypot(em.x - inicio.x, em.y - inicio.y) > TREMIDA * ponto
    setAreaViva({
      forma: f.chave,
      metros: metrosDe(f),
      ...encaixarNoGrid(aponta(f.chave) ? inicio : em, grade, mapa),
      angulo: apontou.current ? anguloEntre(encaixarNoGrid(inicio, grade, mapa), em) : 0,
    })
  }

  const riscar: Riscar | undefined = ativo
    ? {
        comecar: (em, ponto) => {
          setErro('')
          if (ferramenta === 'borracha') return passarBorracha(em, ponto, true)
          if (formaAtual && !metrosValem(metrosDe(formaAtual))) {
            return setErro(`Digite um tamanho de 0,5 a ${METROS_MAXIMOS} metros.`)
          }
          pontos.current = [em, em] // dois iguais, para um toque só já aparecer
          if (formaAtual) marcar(formaAtual, em, ponto)
          else mostrar()
        },
        mover: (em, ponto) => {
          if (ferramenta === 'borracha') return passarBorracha(em, ponto, false)
          if (pontos.current.length === 0) return
          if (formaAtual) return marcar(formaAtual, em, ponto)
          pontos.current.push(em)
          mostrar()
        },
        terminar: (ponto) => {
          if (ferramenta === 'borracha' || pontos.current.length === 0) return
          if (!formaAtual) void terminar({ cor, traco: escreverTraco(pontos.current, mapa, ponto * 0.7) })
          else if (areaViva && (!aponta(formaAtual.chave) || apontou.current)) void terminar({ cor, area: areaViva })
          else {
            pontos.current = []
            setAreaViva(null)
            setErro('Arraste o dedo para apontar.')
          }
        },
        cancelar: () => { pontos.current = []; setAoVivo(''); setAreaViva(null) },
      }
    : undefined

  const camada = (
    <>
      <Desenhos lista={lista} grade={grade} />
      {aoVivo && <Desenhos lista={[{ _id: 'aoVivo', cor, traco: aoVivo }]} grade={grade} />}
      {areaViva && <Desenhos lista={[{ _id: 'areaViva', cor, area: areaViva }]} grade={grade} />}
      {dentro.map((m) => {
        const { x, y } = centroDa(grade, m.lugar!, m.casas)
        return <circle key={m.id} className="na-area" cx={x} cy={y} r={grade.lado * (m.casas / 2 + 0.06)} />
      })}
    </>
  )

  const sobreArea = area && (
    <p role="status">
      <strong>{nomeDaArea(area)}</strong>
      {miniaturas.some((m) => m.lugar) && (dentro.length > 0 ? `. Dentro: ${escreverQuem(dentro)}.` : '. Ninguém dentro.')}
    </p>
  )

  /** Um toque no mapa fora do modo desenho. Tocar de novo passa para a área de baixo. */
  function tocarArea(em: Ponto) {
    const nela = lista.filter((d) => d.area && estaNaArea(d.area, grade, em))
    const onde = nela.findIndex((d) => d._id === vista)
    setVista((onde === -1 ? nela.at(-1) : nela[onde - 1])?._id ?? null)
  }

  const salvo = (salvos ?? []).find((d) => d._id === vista)
  const painelDaArea = sobreArea && (
    <div className="area-tocada">
      {sobreArea}
      {salvo && (salvo.meu || mestre) && (
        <button type="button" className="discreto" onClick={() => sumir(salvo)}>Apagar a área</button>
      )}
      <button type="button" className="discreto" onClick={() => setVista(null)}>Fechar</button>
    </div>
  )

  function escolher(nova: Ferramenta) {
    setFerramenta(nova)
    setVista(null)
    setErro('')
  }

  const botoes: { chave: Ferramenta; nome: string }[] = [
    { chave: 'risco', nome: 'Riscar' }, ...FORMAS, { chave: 'borracha', nome: 'Borracha' },
  ]
  const dica = {
    risco: 'Risque com um dedo. Com dois, você anda pelo mapa e aproxima.',
    borracha: `Passe o dedo ${mestre ? 'nos riscos' : 'nos seus riscos'}, ou toque em uma área ${mestre ? '' : 'sua '}para apagar.`,
    circulo: 'Toque onde fica o centro.',
    quadrado: 'Toque onde fica o centro.',
    cone: 'Toque de onde o cone sai e arraste para apontar.',
    linha: 'Toque de onde a linha sai e arraste para apontar.',
  }[ferramenta]

  const ferramentas = (
    <div className="ferramentas">
      {/* Logo abaixo do mapa, para dar para ler enquanto o dedo escolhe o lugar, e sair sem rolar. */}
      <div className="topo-das-ferramentas">
      {erro ? <p className="aviso" role="alert">{erro}</p> : sobreArea || <p className="suave dica">{dica}</p>}
      {aoSair && <button type="button" className="discreto" onClick={() => { setVista(null); aoSair() }}>Concluir</button>}
      </div>
      <div className="cores" role="group" aria-label="Cor">
        {CORES.map((c) => (
          <button
            key={c.chave}
            type="button"
            className="cor"
            style={{ background: c.cor }}
            aria-label={c.nome}
            aria-pressed={ferramenta !== 'borracha' && c.chave === cor}
            onClick={() => { setCor(c.chave); if (ferramenta === 'borracha') escolher('risco') }}
          />
        ))}
      </div>
      <div className="visor-botoes" role="group" aria-label="Ferramenta">
        {botoes.map((b) => (
          <button key={b.chave} type="button" className="discreto" aria-pressed={b.chave === ferramenta} onClick={() => escolher(b.chave)}>
            {b.nome}
          </button>
        ))}
      </div>
      {formaAtual && (
        <div className="tamanho-da-area">
          <label>
            Tamanho
            <select
              value={tamanhoDe(formaAtual).escolha}
              onChange={(e) => setTamanhos({ ...tamanhos, [formaAtual.chave]: { ...tamanhoDe(formaAtual), escolha: e.target.value } })}
            >
              {formaAtual.tamanhos.map((t) => <option key={t} value={t}>{nomeDaMedida(t)}{formaAtual.medida}</option>)}
              <option value="outro">Outro</option>
            </select>
          </label>
          {tamanhoDe(formaAtual).escolha === 'outro' && (
            <label>
              Metros
              <input
                inputMode="decimal"
                value={tamanhoDe(formaAtual).digitado}
                onChange={(e) => setTamanhos({ ...tamanhos, [formaAtual.chave]: { escolha: 'outro', digitado: e.target.value } })}
              />
            </label>
          )}
          {tamanhoDe(formaAtual).digitado !== '' && !metrosValem(metrosDe(formaAtual)) && <p className="aviso">De 0,5 a {METROS_MAXIMOS} metros.</p>}
        </div>
      )}
      <div className="visor-botoes">
        {meus && <button type="button" className="discreto" onClick={() => pedir(() => desfazer({ mapaId }))}>Desfazer</button>}
        {meus && !mestre && (
          <button
            type="button"
            className="discreto"
            onClick={() => {
              if (window.confirm('Apagar todos os seus desenhos deste mapa? Não dá para desfazer.')) void pedir(() => limpar({ mapaId }))
            }}
          >
            Limpar os meus
          </button>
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
    </div>
  )

  const temAreas = lista.some((d) => d.area)

  return { temAreas, camada, ferramentas, riscar, tocarArea, painelDaArea, esquecerArea: () => setVista(null) }
}
