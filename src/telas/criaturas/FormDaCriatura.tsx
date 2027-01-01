import { useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Doc, Id } from '../../../convex/_generated/dataModel'
import type { DadosDaCriatura } from '../../../convex/dados/tipos'
import {
  DESAFIOS,
  TAMANHOS,
  TIPOS_DE_CRIATURA,
  nomeDoDesafio,
  problemaDaCriatura,
} from '../../../convex/regras/criaturas'
import { ATRIBUTOS } from '../../../convex/regras/textos'
import { lerComSinal } from '../combate/lerComSinal'
import { useTentar } from '../combate/useTentar'

const JEITOS = [
  ['andar', 'Andar'], ['escalar', 'Escalar'], ['nadar', 'Nadar'], ['voar', 'Voar'], ['cavar', 'Cavar'],
] as const

const ACAO = { nome: '', acerto: '', alcance: '1,5 m', dano: '', tipoDeDano: '', texto: '', reacao: false }
const texto = (n: number | undefined) => (n === undefined ? '' : String(n).replace('.', ','))
/** Vazio vira NaN, para o aviso dizer qual campo falta. */
const metros = (t: string) => (t.trim() === '' ? NaN : Number(t.trim().replace(',', '.')))

function FormDaCriatura(props: {
  /** Sem campanha, vale para todas. */
  campanhaId?: Id<'campanhas'>
  modelo?: Doc<'criaturas'>
  editar?: boolean
  aoFechar: () => void
}) {
  const { modelo: m, editar } = props
  const salvar = useMutation(api.criaturas.salvar)
  const { erro, setErro, tentar } = useTentar()
  const [campos, setCampos] = useState({
    nome: m ? (editar ? m.nome : `${m.nome} (cópia)`.slice(0, 40)) : '',
    tipo: m?.tipo ?? 'animal',
    tamanho: m?.tamanho ?? 'Médio',
    nd: String(m?.nd ?? 0.25),
    ca: texto(m?.ca),
    pv: texto(m?.pv),
    dadosDeVida: m?.dadosDeVida ?? '',
    percepcao: texto(m?.percepcaoPassiva ?? 10),
    sentidos: m?.sentidos ?? '',
    defesas: m?.defesas ?? '',
  })
  const [atributos, setAtributos] = useState(
    Object.fromEntries(ATRIBUTOS.map(({ chave }) => [chave, texto(m?.atributos[chave] ?? 10)])),
  )
  const [deslocamento, setDeslocamento] = useState<Record<string, string>>(
    Object.fromEntries(JEITOS.map(([j]) => [j, texto(m ? m.deslocamento[j] : j === 'andar' ? 9 : undefined)])),
  )
  const [acoes, setAcoes] = useState(
    m?.acoes.map((a) => ({
      nome: a.nome, acerto: texto(a.acerto), alcance: a.alcance ?? '', dano: a.dano ?? '',
      tipoDeDano: a.tipoDeDano ?? '', texto: a.texto ?? '', reacao: a.reacao ?? false,
    })) ?? [ACAO],
  )
  const [visivel, setVisivel] = useState(!m?.soDoMestre)
  const [tracos, setTracos] = useState(m?.tracos ?? [])

  const campo = (chave: keyof typeof campos, nome: string, numero = false) => (
    <label>
      {nome}
      <input
        value={campos[chave]}
        inputMode={numero ? 'numeric' : undefined}
        autoComplete="off"
        onChange={(e) => setCampos({ ...campos, [chave]: e.target.value })}
      />
    </label>
  )
  const mudarAcao = (i: number, mudanca: Partial<typeof ACAO>) =>
    setAcoes(acoes.map((a, n) => (n === i ? { ...a, ...mudanca } : a)))
  const mudarTraco = (i: number, mudanca: { nome?: string; texto?: string }) =>
    setTracos(tracos.map((t, n) => (n === i ? { ...t, ...mudanca } : t)))

  async function enviar() {
    const opcional = (t: string) => t.trim() || undefined
    const andar = Object.fromEntries(
      JEITOS.filter(([j]) => j === 'andar' || deslocamento[j].trim()).map(([j]) => [j, metros(deslocamento[j])]),
    ) as DadosDaCriatura['deslocamento']
    if (Object.values(andar).some(Number.isNaN)) return setErro('O deslocamento é um número, em metros.')
    const preenchidas = acoes.filter((a) => a.nome.trim() || a.dano.trim() || a.texto.trim())
    if (preenchidas.some((a) => a.acerto.trim() && Number.isNaN(lerComSinal(a.acerto)))) {
      return setErro('O bônus para acertar é um número, como 4.')
    }
    const dados: DadosDaCriatura = {
      tipo: campos.tipo,
      // Um enxame continua enxame ao virar modelo.
      enxame: campos.tipo === 'animal' ? m?.enxame : undefined,
      tamanho: campos.tamanho,
      nd: Number(campos.nd),
      ca: lerComSinal(campos.ca),
      pv: lerComSinal(campos.pv),
      dadosDeVida: opcional(campos.dadosDeVida),
      percepcaoPassiva: lerComSinal(campos.percepcao),
      deslocamento: andar,
      atributos: Object.fromEntries(
        ATRIBUTOS.map(({ chave }) => [chave, lerComSinal(atributos[chave])]),
      ) as DadosDaCriatura['atributos'],
      pericias: m?.pericias,
      resistencias: m?.resistencias,
      sentidos: opcional(campos.sentidos),
      defesas: opcional(campos.defesas),
      tracos: tracos.filter((t) => t.nome.trim() || t.texto.trim()),
      acoes: preenchidas.map((a) => ({
        nome: a.nome.trim(),
        acerto: a.acerto.trim() ? lerComSinal(a.acerto) : undefined,
        alcance: opcional(a.alcance),
        dano: opcional(a.dano),
        tipoDeDano: opcional(a.tipoDeDano),
        texto: opcional(a.texto),
        reacao: a.reacao || undefined,
      })),
    }
    const problema = problemaDaCriatura(campos.nome.trim(), dados)
    if (problema) return setErro(problema)
    const criaturaId = editar ? m?._id : undefined
    if (await tentar(() => salvar({ campanhaId: props.campanhaId, criaturaId, nome: campos.nome, soDoMestre: !visivel, dados }))) {
      props.aoFechar()
    }
  }

  return (
    <form
      className="form-da-criatura"
      onSubmit={(evento) => {
        evento.preventDefault()
        void enviar()
      }}
    >
      <h2>{editar ? 'Mudar criatura' : 'Criar criatura'}</h2>
      {campo('nome', 'Nome')}
      {props.campanhaId && (campos.tipo === 'animal' || campos.tipo === 'elemental') && (
        <label className="marcar">
          <input type="checkbox" checked={visivel} onChange={(e) => setVisivel(e.target.checked)} />
          Os jogadores podem ver, para a forma selvagem
        </label>
      )}
      <div className="duas">
        <label>
          Tipo
          <select value={campos.tipo} onChange={(e) => setCampos({ ...campos, tipo: e.target.value })}>
            {Object.entries(TIPOS_DE_CRIATURA).map(([chave, nome]) => <option key={chave} value={chave}>{nome}</option>)}
          </select>
        </label>
        <label>
          Tamanho
          <select value={campos.tamanho} onChange={(e) => setCampos({ ...campos, tamanho: e.target.value })}>
            {TAMANHOS.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label>
          Desafio
          <select value={campos.nd} onChange={(e) => setCampos({ ...campos, nd: e.target.value })}>
            {DESAFIOS.map((nd) => <option key={nd} value={nd}>{nomeDoDesafio(nd)}</option>)}
          </select>
        </label>
        {campo('percepcao', 'Percepção passiva', true)}
        {campo('ca', 'CA', true)}
        {campo('pv', 'Pontos de vida', true)}
      </div>

      <strong>Atributos</strong>
      <div className="seis">
        {ATRIBUTOS.map(({ chave, nome }) => (
          <label key={chave}>
            {nome}
            <input
              inputMode="numeric"
              autoComplete="off"
              value={atributos[chave]}
              onChange={(e) => setAtributos({ ...atributos, [chave]: e.target.value })}
            />
          </label>
        ))}
      </div>

      <strong>Deslocamento, em metros</strong>
      <div className="seis">
        {JEITOS.map(([jeito, nome]) => (
          <label key={jeito}>
            {nome}
            <input
              inputMode="decimal"
              autoComplete="off"
              value={deslocamento[jeito]}
              onChange={(e) => setDeslocamento({ ...deslocamento, [jeito]: e.target.value })}
            />
          </label>
        ))}
      </div>

      <h3>Ações</h3>
      {acoes.map((a, i) => (
        <div key={i} className="bloco-da-acao">
          <label>Nome da ação<input value={a.nome} onChange={(e) => mudarAcao(i, { nome: e.target.value })} /></label>
          <div className="duas">
            <label>Para acertar<input value={a.acerto} placeholder="+4" onChange={(e) => mudarAcao(i, { acerto: e.target.value })} /></label>
            <label>Alcance<input value={a.alcance} onChange={(e) => mudarAcao(i, { alcance: e.target.value })} /></label>
            <label>Dano<input value={a.dano} placeholder="1d6 + 2" onChange={(e) => mudarAcao(i, { dano: e.target.value })} /></label>
            <label>Tipo de dano<input value={a.tipoDeDano} placeholder="corte" onChange={(e) => mudarAcao(i, { tipoDeDano: e.target.value })} /></label>
          </div>
          <label>O que mais acontece<textarea rows={2} value={a.texto} onChange={(e) => mudarAcao(i, { texto: e.target.value })} /></label>
          <button type="button" className="mais-opcoes" onClick={() => setAcoes(acoes.filter((_, n) => n !== i))}>Tirar esta ação</button>
        </div>
      ))}
      <button type="button" className="discreto" onClick={() => setAcoes([...acoes, ACAO])}>Mais uma ação</button>

      <h3>Traços</h3>
      <p className="suave">O que vale sempre, como faro apurado ou andar nas paredes.</p>
      {tracos.map((t, i) => (
        <div key={i} className="bloco-da-acao">
          <label>Nome do traço<input value={t.nome} onChange={(e) => mudarTraco(i, { nome: e.target.value })} /></label>
          <label>Texto<textarea rows={2} value={t.texto} onChange={(e) => mudarTraco(i, { texto: e.target.value })} /></label>
          <button type="button" className="mais-opcoes" onClick={() => setTracos(tracos.filter((_, n) => n !== i))}>Tirar este traço</button>
        </div>
      ))}
      <button type="button" className="discreto" onClick={() => setTracos([...tracos, { nome: '', texto: '' }])}>Mais um traço</button>

      {campo('sentidos', 'Sentidos especiais')}
      {campo('defesas', 'Resistências e imunidades')}

      {erro && <p className="aviso" role="alert">{erro}</p>}
      <div className="duas">
        <button type="button" className="discreto" onClick={props.aoFechar}>Cancelar</button>
        <button type="submit">Salvar</button>
      </div>
    </form>
  )
}

export default FormDaCriatura
