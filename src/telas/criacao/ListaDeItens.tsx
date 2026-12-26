import { useState } from 'react'
import type { Catalogo } from '../../../convex/regras/ficha'
import { descreverItem, nomeDaCategoria } from '../../../convex/regras/textos'

/** Uma lista com busca, que fecha depois da escolha. */
function ListaDeItens(props: {
  rotulo: string
  itens: Catalogo['itens']
  catalogo: Catalogo
  escolhido: string | undefined
  aoEscolher: (item: string) => void
}) {
  const [trocando, setTrocando] = useState(false)
  const [busca, setBusca] = useState('')
  const atual = props.itens.find((item) => item.chave === props.escolhido)

  if (atual && !trocando) {
    return (
      <div className="lista-escolhida">
        <div>
          <strong>{atual.nome}</strong>
          <span className="suave">{descreverItem(atual) || atual.resumo}</span>
        </div>
        <button type="button" className="contorno" onClick={() => setTrocando(true)}>
          Trocar
        </button>
      </div>
    )
  }

  const limpar = (texto: string) =>
    texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase()
  const achados = props.itens.filter((item) => limpar(item.nome).includes(limpar(busca)))
  const categorias = [...new Set(achados.map((item) => item.categoria))]

  return (
    <div className="lista">
      <label className="campo-texto">
        {props.rotulo}
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </label>
      {achados.length === 0 && <p className="suave">Nada encontrado com esse nome.</p>}
      {categorias.map((categoria) => (
        <div key={categoria} className="opcoes">
          {categorias.length > 1 && <h3>{nomeDaCategoria(categoria, props.catalogo)}</h3>}
          {achados
            .filter((item) => item.categoria === categoria)
            .map((item) => (
              <div key={item.chave} className="lista-item">
                <div>
                  <strong>{item.nome}</strong>
                  <span className="suave">{descreverItem(item) || item.resumo}</span>
                </div>
                <button
                  type="button"
                  aria-label={`Escolher ${item.nome}`}
                  onClick={() => {
                    props.aoEscolher(item.chave)
                    setTrocando(false)
                    setBusca('')
                  }}
                >
                  Escolher
                </button>
              </div>
            ))}
        </div>
      ))}
    </div>
  )
}

export default ListaDeItens
