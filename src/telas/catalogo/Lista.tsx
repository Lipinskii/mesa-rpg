import { useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import type { TipoDeConteudo } from '../../../convex/dados/conteudo'
import { NOMES_DOS_TIPOS, chavesProprias } from '../../../convex/regras/conteudo'
import type { Catalogo } from '../../../convex/regras/ficha'
import { combina, nomeDaCategoria } from '../../../convex/regras/textos'
import { useTentar } from '../combate/useTentar'
import { Linha as LinhaQueAbre } from '../ficha/Linha'
import { rascunho } from './cadastro'
import type { Linha } from './cadastro'
import Detalhes from './Detalhes'
import Formulario from './Formulario'
import { Marcar, Selecao, Texto } from './pecas'

const POR_VEZ = 30

/** Em uma linha, o que separa um do outro na lista. */
function detalheDe(tipo: TipoDeConteudo, linha: Linha, catalogo: Catalogo): string {
  if (tipo === 'itens') return nomeDaCategoria((linha as Catalogo['itens'][number]).categoria, catalogo)
  if (tipo === 'magias') {
    const { circulo } = linha as Catalogo['magias'][number]
    return circulo === 0 ? 'Truque' : `${circulo}º círculo`
  }
  if (tipo === 'subclasses') {
    const { classe } = linha as Catalogo['subclasses'][number]
    return catalogo.classes.find((c) => c.chave === classe)?.nome ?? ''
  }
  if (tipo === 'racas') {
    const { racaMae } = linha as Catalogo['racas'][number]
    return racaMae ? `Sub-raça de ${catalogo.racas.find((r) => r.chave === racaMae)?.nome ?? 'outra'}` : ''
  }
  return ''
}

/** Os cadastros de um tipo, com a busca e o formulário. */
function Lista({ campanhaId, tipo, catalogo }: {
  /** Sem campanha, é o catálogo dos livros. */
  campanhaId?: Id<'campanhas'>
  tipo: TipoDeConteudo
  catalogo: Catalogo
}) {
  const mostrar = useMutation(api.conteudo.mostrar)
  const arquivar = useMutation(api.conteudo.arquivar)
  const tirados = useQuery(api.conteudo.tirados, { campanhaId, tipo }) ?? []
  const { erro, tentar } = useTentar()
  const todos: Linha[] = catalogo[tipo].filter((l) => !l.arquivado)
  /** Cadastrado por esta tela, e não um que veio com o app. */
  const meu = (l: Linha) => (campanhaId ? l.campanhaId === campanhaId : chavesProprias(l.chave)[0] === l.chave)
  const mudado = (l: Linha) => !campanhaId && !meu(l) && !!l.editado
  const meus = todos.filter((l) => meu(l) || mudado(l))
  const [filtro, setFiltro] = useState<'meus' | 'todos'>('meus')
  const [busca, setBusca] = useState('')
  const [quantos, setQuantos] = useState(POR_VEZ)
  const [aberto, setAberto] = useState('')
  const [recado, setRecado] = useState('')
  const [form, setForm] = useState<{ modelo?: Linha; editar?: boolean } | null>(null)
  const restaurar = useMutation(api.conteudo.restaurar)
  const nomes = NOMES_DOS_TIPOS[tipo]
  const comecados = form ? [] : rascunho.listar(`cadastro:${campanhaId ?? 'livros'}:${tipo}:`)
    .map((id) => ({ id, modelo: todos.find((l) => l._id === id) }))
    .filter((c) => c.id === 'novo' || c.modelo)

  const irPara = (novo: typeof form) => {
    setForm(novo)
    setRecado('')
    window.scrollTo(0, 0)
  }
  if (form) {
    return (
      <Formulario
        campanhaId={campanhaId}
        tipo={tipo}
        catalogo={catalogo}
        modelo={form.modelo}
        editar={form.editar}
        aoFechar={(salvo) => {
          irPara(null)
          if (salvo) {
            setFiltro(form.editar && !meu(form.modelo!) ? 'todos' : 'meus')
            setBusca('')
            setRecado(`Salvo: ${salvo}.`)
          }
        }}
      />
    )
  }

  const achados = (filtro === 'meus' ? meus : todos)
    .filter((l) => combina(l.nome, busca))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  return (
    <>
      {recado && <p role="status" className="recado-do-rascunho">{recado}</p>}
      {comecados.map(({ id, modelo }) => (
        <p key={id} className="recado-do-rascunho">
          {modelo ? `Você mudou ${modelo.nome} e não salvou.` : 'Você começou um cadastro e não salvou.'}{' '}
          <button type="button" className="mais-opcoes" onClick={() => irPara(modelo ? { modelo, editar: true } : {})}>Continuar</button>
        </p>
      ))}
      <button type="button" onClick={() => irPara({})}>{nomes.novo}</button>
      <p className="suave">
        Para começar de algo parecido, mostre também os do app, toque em um e use como modelo.
      </p>
      <Selecao
        nome="Mostrar"
        valor={filtro}
        opcoes={[['meus', campanhaId ? 'Só os desta campanha' : 'Só os cadastrados ou mudados aqui'], ['todos', 'Todos, com os que vieram no app']]}
        aoMudar={(f) => { setFiltro(f); setQuantos(POR_VEZ) }}
      />
      {(achados.length > 8 || busca) && (
        <Texto nome="Procurar" valor={busca} aoMudar={(b) => { setBusca(b); setQuantos(POR_VEZ) }} />
      )}
      {achados.length === 0 && (
        <p className="suave">{busca ? 'Nada encontrado com esse nome.' : tirados.length > 0 ? 'Nada nas listas agora.' : 'Nada cadastrado ainda.'}</p>
      )}
      <div className="lista-do-catalogo">
        {achados.slice(0, quantos).map((l) => {
          const deTodos = !l.campanhaId
          return (
            <LinhaQueAbre
              key={l._id}
              nome={l.nome}
              detalhe={[detalheDe(tipo, l, catalogo), l.soDoMestre && 'só você vê', !campanhaId && meu(l) && l.fonte, mudado(l) && 'mudado por você'].filter(Boolean).join(', ')}
              aberta={aberto === l._id}
              aoTocar={() => setAberto(aberto === l._id ? '' : l._id)}
            >
              {l.resumo && <p className="livre">{l.resumo}</p>}
              <Detalhes tipo={tipo} linha={l} catalogo={catalogo} />
              {!deTodos && (
                <Marcar
                  nome="Os jogadores podem ver"
                  valor={!l.soDoMestre}
                  aoMudar={(visivel) => void tentar(() => mostrar({ tipo, id: l._id, visivel }))}
                />
              )}
              <div className="acoes">
                {(!campanhaId || !deTodos) && (
                  <button type="button" onClick={() => irPara({ modelo: l, editar: true })}>Mudar</button>
                )}
                <button type="button" className="vazado" onClick={() => irPara({ modelo: l })}>Usar como modelo</button>
              </div>
              {mudado(l) && (
                <button
                  type="button"
                  className="remover"
                  onClick={() => {
                    if (window.confirm(`Voltar ${l.nome} para como veio no app?`)) void tentar(() => restaurar({ tipo, id: l._id }))
                  }}
                >
                  Voltar ao original
                </button>
              )}
              {meu(l) && (
                <button
                  type="button"
                  className="remover"
                  onClick={() => {
                    if (window.confirm(`Tirar ${l.nome} das listas? Quem já usa continua com ele.`)) {
                      void tentar(() => arquivar({ tipo, id: l._id, arquivado: true }))
                    }
                  }}
                >
                  Tirar das listas
                </button>
              )}
              {erro && <p role="alert"><strong>{erro}</strong></p>}
            </LinhaQueAbre>
          )
        })}
      </div>
      {achados.length > quantos && (
        <button type="button" className="discreto" onClick={() => setQuantos(quantos + POR_VEZ)}>
          Mostrar mais ({achados.length - quantos})
        </button>
      )}
      {tirados.length > 0 && (
        <details className="tirados">
          <summary>Tirados das listas ({tirados.length})</summary>
          <ul>
            {tirados.map((t) => (
              <li key={t.id}>
                <span>{t.nome}</span>
                <button type="button" className="discreto" aria-label={`Devolver ${t.nome}`} onClick={() => void tentar(() => arquivar({ tipo, id: t.id, arquivado: false }))}>Devolver</button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  )
}

export default Lista
