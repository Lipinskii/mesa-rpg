import { useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import type { FichaMontada } from '../../../convex/regras/ficha'
import { combina } from '../../../convex/regras/textos'
import { mensagemDeErro } from '../../erros'

/** Marcar as magias do dia. Nada muda até tocar em "Concluir". */
function Preparar(props: {
  personagemId: Id<'personagens'>
  conjuracao: NonNullable<FichaMontada['conjuracao']>
  /** O que dá para marcar: a lista da classe, ou só o grimório do mago. */
  lista: NonNullable<FichaMontada['conjuracao']>['lista']
  preparadas: string[]
  aoFechar: () => void
}) {
  const { limite, espacos, grimorio } = props.conjuracao
  const { lista } = props
  const preparar = useMutation(api.poderes.preparar)
  const [marcadas, setMarcadas] = useState(() =>
    props.preparadas.filter((chave) => lista.some((m) => m.chave === chave)),
  )
  const [busca, setBusca] = useState('')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const achadas = lista.filter((m) => combina(m.nome, busca))

  async function concluir() {
    setSalvando(true)
    setErro('')
    try {
      await preparar({ personagemId: props.personagemId, magias: marcadas })
      props.aoFechar()
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
      setSalvando(false)
    }
  }

  return (
    <section className="adicionar">
      <div className="topo-fixo">
        <div>
          <h2>{marcadas.length} de {limite}</h2>
          <span className="acoes">
            <button type="button" className="contorno" onClick={props.aoFechar}>Cancelar</button>
            <button
              type="button"
              disabled={salvando || marcadas.length > limite}
              onClick={concluir}
            >
              Concluir
            </button>
          </span>
        </div>
        {marcadas.length > limite && (
          <p>Acima do limite. Desmarque {marcadas.length - limite}.</p>
        )}
        {erro && <p role="alert">{erro}</p>}
      </div>
      <p className="suave">
        {grimorio
          ? 'Marque as magias de hoje. Só aparecem as do seu grimório.'
          : 'Marque as magias de hoje. As da subclasse não contam e não aparecem aqui.'}
      </p>
      <label>
        Buscar
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </label>
      {achadas.length === 0 && <p className="suave">{lista.length === 0 ? 'O grimório está vazio. Use "Adicionar magia".' : 'Nenhuma magia com esse nome.'}</p>}
      {espacos.map((_, i) => {
        const doCirculo = achadas
          .filter((m) => m.circulo === i + 1)
          .sort((a, b) => a.nome.localeCompare(b.nome))
        if (doCirculo.length === 0) return null
        return (
          <div key={i} className="grupo">
            <h3>{i + 1}º círculo</h3>
            {doCirculo.map((m) => {
              const marcada = marcadas.includes(m.chave)
              return (
                <label key={m.chave} className="oferta marcar">
                  <input
                    type="checkbox"
                    checked={marcada}
                    disabled={!marcada && marcadas.length >= limite}
                    onChange={() =>
                      setMarcadas(
                        marcada ? marcadas.filter((c) => c !== m.chave) : [...marcadas, m.chave],
                      )
                    }
                  />
                  <span>
                    <strong>{m.nome}</strong>
                    <span className="suave">{m.resumo}</span>
                  </span>
                </label>
              )
            })}
          </div>
        )
      })}
    </section>
  )
}

export default Preparar
