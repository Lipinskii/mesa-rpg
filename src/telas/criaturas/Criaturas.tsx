import { useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Doc, Id } from '../../../convex/_generated/dataModel'
import { chavesProprias } from '../../../convex/regras/conteudo'
import { TIPOS_DE_CRIATURA } from '../../../convex/regras/criaturas'
import { useTentar } from '../combate/useTentar'
import { Linha } from '../ficha/Linha'
import '../ficha/ficha.css'
import FichaDaCriatura from './FichaDaCriatura'
import FormDaCriatura from './FormDaCriatura'
import { buscar } from './buscar'
import './criaturas.css'

const POR_VEZ = 30

/** Animais e monstros: os das regras e os criados, dentro do catálogo. */
export function ListaDeCriaturas({ campanhaId }: { campanhaId?: Id<'campanhas'> }) {
  const todas = useQuery(api.criaturas.listar, { campanhaId })
  const arquivar = useMutation(api.criaturas.arquivar)
  const restaurar = useMutation(api.criaturas.restaurar)
  const { erro, tentar } = useTentar()
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState('')
  const [quantas, setQuantas] = useState(POR_VEZ)
  const [aberta, setAberta] = useState('')
  const [form, setForm] = useState<{ modelo?: Doc<'criaturas'>; editar?: boolean } | null>(null)

  if (!todas) return <p>Carregando…</p>
  if (form) {
    return (
      <div className="criaturas"><FormDaCriatura
        campanhaId={campanhaId}
        modelo={form.modelo}
        editar={form.editar}
        aoFechar={() => {
          setForm(null)
          window.scrollTo(0, 0)
        }}
      /></div>
    )
  }

  const minha = (c: Doc<'criaturas'>) => (campanhaId ? !!c.campanhaId : chavesProprias(c.chave)[0] === c.chave)
  const minhas = todas.filter(minha)
  const filtradas = filtro === 'minhas' ? minhas : filtro ? todas.filter((c) => c.tipo === filtro) : todas
  const achadas = buscar(filtradas, busca)
  const tipos = Object.entries(TIPOS_DE_CRIATURA).filter(([t]) => todas.some((c) => c.tipo === t))

  return (
    <div className="criaturas">
      <p className="suave">
        {campanhaId
          ? 'As das regras já vêm prontas. As que você criar valem só nesta campanha, e os animais à vista também servem para a forma selvagem dos jogadores.'
          : 'As que você criar aqui valem para todas as campanhas, e os animais também servem para a forma selvagem.'}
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
            detalhe={`${c.resumo}${minha(c) ? ' Criada aqui.' : ''}${c.soDoMestre ? ' Só você vê.' : ''}`}
            aberta={aberta === c._id}
            aoTocar={() => setAberta(aberta === c._id ? '' : c._id)}
          >
            <FichaDaCriatura criatura={c} />
            <div className="acoes">
              {(minha(c) || !campanhaId) && (
                <button type="button" onClick={() => setForm({ modelo: c, editar: true })}>Mudar</button>
              )}
              <button type="button" className="vazado" onClick={() => setForm({ modelo: c })}>
                Usar como modelo
              </button>
            </div>
            {!campanhaId && !minha(c) && c.editado && (
              <button
                type="button"
                className="remover"
                onClick={() => {
                  if (window.confirm(`Voltar ${c.nome} para como veio no app?`)) void tentar(() => restaurar({ criaturaId: c._id }))
                }}
              >
                Voltar ao original
              </button>
            )}
            {minha(c) && (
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
    </div>
  )
}
