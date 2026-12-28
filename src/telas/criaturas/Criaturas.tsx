import { useState } from 'react'
import { useMutation, useQuery, useQuery_experimental } from 'convex/react'
import { Link, useParams } from 'react-router'
import { api } from '../../../convex/_generated/api'
import type { Doc, Id } from '../../../convex/_generated/dataModel'
import { TIPOS_DE_CRIATURA } from '../../../convex/regras/criaturas'
import { mensagemDeErro } from '../../erros'
import { useTentar } from '../combate/useTentar'
import { Linha } from '../ficha/Linha'
import '../ficha/ficha.css'
import FichaDaCriatura from './FichaDaCriatura'
import FormDaCriatura from './FormDaCriatura'
import { buscar } from './buscar'
import './criaturas.css'

const POR_VEZ = 30

/** O catálogo de criaturas do mestre: as das regras e as que ele cria. */
function Criaturas() {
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
  return (
    <div className="criaturas">
      <Link to={`/campanha/${id}`} className="voltar">{campanha.data.nome}</Link>
      <h1>Criaturas</h1>
      {campanha.data.papel === 'mestre'
        ? <Lista campanhaId={id as Id<'campanhas'>} />
        : <p>Só o mestre vê esta lista. Os animais da forma selvagem ficam na sua ficha.</p>}
    </div>
  )
}

function Lista({ campanhaId }: { campanhaId: Id<'campanhas'> }) {
  const todas = useQuery(api.criaturas.listar, { campanhaId })
  const arquivar = useMutation(api.criaturas.arquivar)
  const { erro, tentar } = useTentar()
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState('')
  const [quantas, setQuantas] = useState(POR_VEZ)
  const [aberta, setAberta] = useState('')
  const [form, setForm] = useState<{ modelo?: Doc<'criaturas'>; editar?: boolean } | null>(null)

  if (!todas) return <p>Carregando…</p>
  if (form) {
    return (
      <FormDaCriatura
        campanhaId={campanhaId}
        modelo={form.modelo}
        editar={form.editar}
        aoFechar={() => {
          setForm(null)
          window.scrollTo(0, 0)
        }}
      />
    )
  }

  const minhas = todas.filter((c) => c.campanhaId)
  const filtradas = filtro === 'minhas' ? minhas : filtro ? todas.filter((c) => c.tipo === filtro) : todas
  const achadas = buscar(filtradas, busca)
  const tipos = Object.entries(TIPOS_DE_CRIATURA).filter(([t]) => todas.some((c) => c.tipo === t))

  return (
    <>
      <p className="suave">
        As das regras já vêm prontas. As que você criar valem só nesta campanha, e os animais que
        criar também aparecem para a forma selvagem dos jogadores.
      </p>
      <button type="button" onClick={() => setForm({})}>Criar criatura</button>
      <label>
        Procurar
        <input value={busca} autoComplete="off" onChange={(e) => { setBusca(e.target.value); setQuantas(POR_VEZ) }} />
      </label>
      <label>
        Mostrar
        <select value={filtro} onChange={(e) => { setFiltro(e.target.value); setQuantas(POR_VEZ) }}>
          <option value="">Todas</option>
          {minhas.length > 0 && <option value="minhas">As que eu criei</option>}
          {tipos.map(([chave, nome]) => <option key={chave} value={chave}>{nome}</option>)}
        </select>
      </label>
      {achadas.length === 0 && <p className="suave">Nada encontrado. Você pode criar.</p>}
      <div className="lista-de-criaturas">
        {achadas.slice(0, quantas).map((c) => (
          <Linha
            key={c._id}
            nome={c.nome}
            detalhe={c.campanhaId ? `${c.resumo} Criada por você` : c.resumo}
            aberta={aberta === c._id}
            aoTocar={() => setAberta(aberta === c._id ? '' : c._id)}
          >
            <FichaDaCriatura criatura={c} />
            <div className="acoes">
              {c.campanhaId && (
                <button type="button" onClick={() => setForm({ modelo: c, editar: true })}>Mudar</button>
              )}
              <button type="button" className="vazado" onClick={() => setForm({ modelo: c })}>
                Usar como modelo
              </button>
            </div>
            {c.campanhaId && (
              <button
                type="button"
                className="remover"
                onClick={() => {
                  if (window.confirm(`Tirar ${c.nome} da lista?`)) {
                    void tentar(() => arquivar({ criaturaId: c._id, arquivado: true }))
                  }
                }}
              >
                Tirar da lista
              </button>
            )}
            {erro && <p role="alert"><strong>{erro}</strong></p>}
          </Linha>
        ))}
      </div>
      {achadas.length > quantas && (
        <button type="button" className="discreto" onClick={() => setQuantas(quantas + POR_VEZ)}>
          Mostrar mais ({achadas.length - quantas})
        </button>
      )}
    </>
  )
}

export default Criaturas
