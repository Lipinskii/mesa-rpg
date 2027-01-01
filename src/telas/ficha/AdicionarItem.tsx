import { useRef, useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { categoriasDentroDe } from '../../../convex/regras/ficha'
import type { Catalogo } from '../../../convex/regras/ficha'
import {
  combina,
  descreverItem,
  escreverPreco,
  nomeDaCategoria,
  lerInteiro,
} from '../../../convex/regras/textos'
import { mensagemDeErro } from '../../erros'
import { naLista } from '../useCatalogo'

const FILTROS = [
  ['', 'Todas'],
  ['armas', 'Armas: todas'],
  ['armas/-corpo', 'Armas: corpo a corpo'],
  ['armas/-distancia', 'Armas: à distância'],
  ['armas-simples', 'Armas simples'],
  ['armas-marciais', 'Armas marciais'],
  ['protecao', 'Armaduras e escudos'],
  ['itens-magicos', 'Itens mágicos'],
  ['equipamento', 'Equipamento'],
]

function AdicionarItem(props: {
  personagemId: Id<'personagens'>
  catalogo: Catalogo
  ehMestre: boolean
  aoFechar: () => void
}) {
  const [modo, setModo] = useState<'lista' | 'personalizado'>('lista')
  const [recado, setRecado] = useState('')
  const trocar = (novo: typeof modo) => {
    setModo(novo)
    setRecado('')
  }

  return (
    <section className="adicionar">
      <div className="topo-fixo">
        <div>
          <h2>Adicionar item</h2>
          <button type="button" onClick={props.aoFechar}>Voltar</button>
        </div>
        {recado && <p role="status">{recado}</p>}
      </div>
      <div className="modos" role="group" aria-label="De onde vem o item">
        <button type="button" aria-pressed={modo === 'lista'} onClick={() => trocar('lista')}>
          Da lista
        </button>
        <button
          type="button"
          aria-pressed={modo === 'personalizado'}
          onClick={() => trocar('personalizado')}
        >
          Personalizado
        </button>
      </div>
      {modo === 'lista' ? (
        <DaLista {...props} aoEntrar={setRecado} />
      ) : (
        <Personalizado
          {...props}
          aoEntrar={(texto) => {
            setRecado(texto)
            setModo('lista')
          }}
        />
      )}
    </section>
  )
}

function DaLista(props: {
  personagemId: Id<'personagens'>
  catalogo: Catalogo
  ehMestre: boolean
  aoEntrar: (recado: string) => void
}) {
  const { catalogo } = props
  const adicionar = useMutation(api.mochila.adicionar)
  const ultimo = useRef({ chave: '', vezes: 0, momento: -Infinity })
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState('')
  const [erro, setErro] = useState('')

  // "armas/-corpo" são as armas cuja categoria termina em "-corpo".
  const [raiz, final = ''] = filtro.split('/')
  const aceitas = raiz ? categoriasDentroDe(raiz, catalogo) : null
  const achados = catalogo.itens.filter(
    (item) =>
      naLista(props.ehMestre)(item) && combina(item.nome, busca) && item.categoria.endsWith(final) &&
      (!aceitas || aceitas.includes(item.categoria)),
  )
  const grupos = catalogo.categorias.filter((c) => achados.some((i) => i.categoria === c.chave))

  async function aoAdicionar(item: Catalogo['itens'][number], momento: number) {
    if (momento - ultimo.current.momento < 500) return // toque duplo
    const vezes = ultimo.current.chave === item.chave ? ultimo.current.vezes + 1 : 1
    ultimo.current = { chave: item.chave, vezes, momento }
    setErro('')
    try {
      await adicionar({ personagemId: props.personagemId, item: item.chave, quantidade: 1 })
      props.aoEntrar(`${item.nome} entrou na mochila${vezes > 1 ? `, ${vezes} vezes` : ''}.`)
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
    }
  }

  return (
    <>
      <label>
        Buscar
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </label>
      <label>
        Categoria
        <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
          {FILTROS.map(([chave, nome]) => (
            <option key={chave} value={chave}>{nome}</option>
          ))}
        </select>
      </label>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <p className="suave">
        {achados.length === 0
          ? 'Nada encontrado. Você pode criar o item em "Personalizado".'
          : 'O preço é só para consulta: o dinheiro você gasta na mochila.'}
      </p>
      {grupos.map((grupo) => (
        <div key={grupo.chave} className="grupo">
          <h3>{nomeDaCategoria(grupo.chave, catalogo)}</h3>
          {achados
            .filter((item) => item.categoria === grupo.chave)
            .sort((a, b) => a.nome.localeCompare(b.nome))
            .map((item) => (
              <div key={item.chave} className="oferta">
                <div>
                  <span>
                    <strong>{item.nome}</strong>
                    <span className="suave">
                      {[item.raridade, descreverItem(item), item.preco > 0 && escreverPreco(item.preco)]
                        .filter(Boolean)
                        .join(', ')}
                    </span>
                  </span>
                  <button
                    type="button"
                    aria-label={`Adicionar ${item.nome}`}
                    onClick={(e) => aoAdicionar(item, e.timeStamp)}
                  >
                    Adicionar
                  </button>
                </div>
                {item.resumo && <p className="suave">{item.resumo}</p>}
                {item.soDoMestre && <p className="suave">Os jogadores não veem este na lista.</p>}
                {item.sintonia && <p className="suave">Precisa de sintonia.</p>}
              </div>
            ))}
        </div>
      ))}
    </>
  )
}

const CATEGORIAS = [
  ['geral', 'Equipamento'],
  ['itens-magicos', 'Item mágico'],
  ['armas-simples-corpo', 'Arma simples, corpo a corpo'],
  ['armas-simples-distancia', 'Arma simples, à distância'],
  ['armas-marciais-corpo', 'Arma marcial, corpo a corpo'],
  ['armas-marciais-distancia', 'Arma marcial, à distância'],
  ['armaduras-leves', 'Armadura leve'],
  ['armaduras-medias', 'Armadura média'],
  ['armaduras-pesadas', 'Armadura pesada'],
  ['escudos', 'Escudo'],
]
/** Quanto de Destreza cada tipo de armadura deixa somar. Na leve, tudo. */
const DESTREZA: Record<string, number> = { 'armaduras-medias': 2, 'armaduras-pesadas': 0 }

function Personalizado(props: {
  personagemId: Id<'personagens'>
  aoEntrar: (recado: string) => void
}) {
  const adicionar = useMutation(api.mochila.adicionarProprio)
  const [campos, setCampos] = useState({
    nome: '',
    categoria: 'geral',
    dano: '',
    tipoDeDano: 'corte',
    maos: '1',
    leve: false,
    acuidade: false,
    ca: '',
    bonus: '0',
    peso: '',
    resumo: '',
    alcance: '',
    alcanceLongo: '',
    vestivel: false,
    sintonia: false,
    somaNaCa: '0',
    somaNasResistencias: '0',
  })
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const mudar = (novos: Partial<typeof campos>) => {
    setCampos({ ...campos, ...novos })
    setErro('')
  }
  const ehArma = campos.categoria.startsWith('armas-')
  const ehMagico = campos.categoria === 'itens-magicos'
  const ehDistancia = campos.categoria.endsWith('-distancia')
  const ehEscudo = campos.categoria === 'escudos'
  const ehProtecao = ehEscudo || campos.categoria.startsWith('armaduras-')

  async function salvar(evento: React.SubmitEvent) {
    evento.preventDefault()
    const peso = campos.peso.trim().replace(',', '.')
    if (peso && !Number.isFinite(Number(peso))) {
      setErro('Escreva o peso só com números, como 1,5.')
      return
    }
    const alcance = [campos.alcance, campos.alcanceLongo].map((texto) =>
      Number(texto.trim().replace(',', '.')),
    )
    if (ehDistancia && campos.alcance.trim() && !alcance.every((n) => n > 0)) {
      setErro('Escreva os dois alcances em metros, como 24 e 96.')
      return
    }
    setSalvando(true)
    setErro('')
    try {
      const ca = lerInteiro(campos.ca)
      await adicionar({
        personagemId: props.personagemId,
        item: {
          nome: campos.nome,
          resumo: campos.resumo,
          categoria: campos.categoria,
          ...(peso && { peso: Number(peso) }),
          ...(ehArma &&
            campos.dano.trim() && {
              dano: {
                dados: campos.dano.replaceAll(' ', '').toLowerCase(),
                tipo: campos.tipoDeDano,
              },
              propriedades: [
                ...(campos.maos === '2' ? (['duas-maos'] as const) : []),
                ...(campos.leve ? (['leve'] as const) : []),
                ...(campos.acuidade ? (['acuidade'] as const) : []),
              ],
            }),
          ...(ehDistancia &&
            campos.alcance.trim() && { alcance: { normal: alcance[0], longo: alcance[1] } }),
          ...(ehMagico &&
            campos.vestivel && {
              vestivel: true,
              sintonia: campos.sintonia,
              bonus: {
                ca: Number(campos.somaNaCa),
                resistencias: Number(campos.somaNasResistencias),
              },
            }),
          ...(ehProtecao &&
            campos.ca.trim() && {
              ca: ehEscudo
                ? { bonus: ca }
                : {
                    base: ca,
                    ...(campos.categoria in DESTREZA && {
                      maximoDestreza: DESTREZA[campos.categoria],
                    }),
                  },
            }),
        },
        ...(ehArma || ehProtecao ? { bonus: Number(campos.bonus) } : {}),
      })
      props.aoEntrar(`${campos.nome.trim()} entrou na mochila.`)
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
      setSalvando(false)
    }
  }

  return (
    <form className="grupo" onSubmit={salvar} noValidate>
      <label>
        Nome do item
        <input
          type="text"
          maxLength={60}
          autoComplete="off"
          value={campos.nome}
          onChange={(e) => mudar({ nome: e.target.value })}
        />
      </label>
      <label>
        Categoria
        <select value={campos.categoria} onChange={(e) => mudar({ categoria: e.target.value })}>
          {CATEGORIAS.map(([chave, nome]) => (
            <option key={chave} value={chave}>{nome}</option>
          ))}
        </select>
      </label>
      {ehArma && (
        <>
          <div className="duas">
            <label>
              Dano
              <input
                type="text"
                placeholder="1d8"
                autoComplete="off"
                maxLength={6}
                value={campos.dano}
                onChange={(e) => mudar({ dano: e.target.value })}
              />
            </label>
            <label>
              Tipo
              <select
                value={campos.tipoDeDano}
                onChange={(e) => mudar({ tipoDeDano: e.target.value })}
              >
                <option value="corte">Corte</option>
                <option value="perfuracao">Perfuração</option>
                <option value="concussao">Concussão</option>
              </select>
            </label>
          </div>
          <label>
            Mãos
            <select
              value={campos.maos}
              onChange={(e) =>
                mudar({ maos: e.target.value, ...(e.target.value === '2' && { leve: false }) })
              }
            >
              <option value="1">Uma</option>
              <option value="2">Duas</option>
            </select>
          </label>
          <label className="marcar">
            <input
              type="checkbox"
              checked={campos.acuidade}
              onChange={(e) => mudar({ acuidade: e.target.checked })}
            />
            Acuidade: ataca com Força ou Destreza, a que for maior
          </label>
          {campos.maos === '1' && (
            <label className="marcar">
              <input
                type="checkbox"
                checked={campos.leve}
                onChange={(e) => mudar({ leve: e.target.checked })}
              />
              Leve: serve para lutar com duas armas
            </label>
          )}
        </>
      )}
      {ehDistancia && (
        <div className="duas">
          <label>
            Alcance (m)
            <input
              type="text"
              inputMode="decimal"
              placeholder="24"
              autoComplete="off"
              maxLength={5}
              value={campos.alcance}
              onChange={(e) => mudar({ alcance: e.target.value })}
            />
          </label>
          <label>
            Alcance longo
            <input
              type="text"
              inputMode="decimal"
              placeholder="96"
              autoComplete="off"
              maxLength={5}
              value={campos.alcanceLongo}
              onChange={(e) => mudar({ alcanceLongo: e.target.value })}
            />
          </label>
        </div>
      )}
      {ehMagico && (
        <label className="marcar">
          <input
            type="checkbox"
            checked={campos.vestivel}
            onChange={(e) => mudar({ vestivel: e.target.checked })}
          />
          É de vestir, como capa, anel ou botas
        </label>
      )}
      {ehMagico && campos.vestivel && (
        <>
          <label className="marcar">
            <input
              type="checkbox"
              checked={campos.sintonia}
              onChange={(e) => mudar({ sintonia: e.target.checked })}
            />
            Precisa de sintonia
          </label>
          <div className="duas">
            <label>
              Soma na CA
              <Bonus valor={campos.somaNaCa} aoMudar={(somaNaCa) => mudar({ somaNaCa })} />
            </label>
            <label>
              Resistências
              <Bonus
                valor={campos.somaNasResistencias}
                aoMudar={(somaNasResistencias) => mudar({ somaNasResistencias })}
              />
            </label>
          </div>
        </>
      )}
      {ehProtecao && (
        <label>
          {ehEscudo ? 'Quanto soma na CA' : 'CA da armadura, sem a Destreza'}
          <input
            type="text"
            inputMode="numeric"
            placeholder={ehEscudo ? '2' : '12'}
            autoComplete="off"
            maxLength={5}
            value={campos.ca}
            onChange={(e) => mudar({ ca: e.target.value })}
          />
        </label>
      )}
      {(ehArma || ehProtecao) && (
        <label>
          Bônus mágico
          <Bonus valor={campos.bonus} aoMudar={(bonus) => mudar({ bonus })} />
        </label>
      )}
      <label>
        Peso em kg, se souber
        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          maxLength={7}
          value={campos.peso}
          onChange={(e) => mudar({ peso: e.target.value })}
        />
      </label>
      <label>
        O que faz
        <textarea
          rows={3}
          maxLength={1000}
          value={campos.resumo}
          onChange={(e) => mudar({ resumo: e.target.value })}
        />
      </label>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <button disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar item'}</button>
    </form>
  )
}

function Bonus({ valor, aoMudar }: { valor: string; aoMudar: (valor: string) => void }) {
  return (
    <select value={valor} onChange={(e) => aoMudar(e.target.value)}>
      <option value="0">Nenhum</option>
      <option value="1">+1</option>
      <option value="2">+2</option>
      <option value="3">+3</option>
    </select>
  )
}

export default AdicionarItem
