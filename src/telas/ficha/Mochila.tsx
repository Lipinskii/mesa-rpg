import { useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Doc } from '../../../convex/_generated/dataModel'
import type { Catalogo } from '../../../convex/regras/ficha'
import { emUsoDe, maosDoItem, tipoDoItem } from '../../../convex/regras/mesa'
import { descreverItem, emNumero, nomeDaCategoria } from '../../../convex/regras/textos'
import { mensagemDeErro } from '../../erros'
import { Grupo, Linha } from './Linha'

type ItemGuardado = Doc<'itensDoPersonagem'>

function Mochila({ itens, catalogo }: { itens: ItemGuardado[]; catalogo: Catalogo }) {
  const usarItem = useMutation(api.fichas.usarItem)
  const [aberto, setAberto] = useState('')
  const [bloqueio, setBloqueio] = useState<{ motivo: string; quantas: number } | null>(null)

  async function usar(item: ItemGuardado, quantas: number, guardarOResto = false) {
    setBloqueio(null)
    try {
      await usarItem({ itemId: item._id, quantas, guardarOResto })
    } catch (motivo) {
      setBloqueio({ motivo: mensagemDeErro(motivo), quantas })
    }
  }

  const linhas = itens
    .map((item) => ({ item, dados: catalogo.itens.find((i) => i.chave === item.item) }))
    .sort((a, b) => (a.dados?.nome ?? '').localeCompare(b.dados?.nome ?? ''))

  const mostrar = (usados: boolean) =>
    linhas
      .filter(({ item }) => item.emUso === usados)
      .map(({ item, dados }) => {
        const nome = dados?.nome ?? item.item
        const tipo = tipoDoItem(dados)
        const usadas = emUsoDe(item)
        const podeDuas = tipo === 'arma' && maosDoItem(dados) === 1 && item.quantidade > 1
        const descricao = dados ? descreverItem(dados) : ''
        return (
          <Linha
            key={item._id}
            nome={nome}
            detalhe={
              usadas > 1
                ? 'Uma em cada mão'
                : usadas === 1 && item.quantidade > 1
                  ? 'Só uma na mão'
                  : dados && nomeDaCategoria(dados.categoria, catalogo)
            }
            direita={item.quantidade > 1 ? `${item.quantidade}×` : undefined}
            aberta={aberto === item._id}
            aoTocar={() => {
              setAberto(aberto === item._id ? '' : item._id)
              setBloqueio(null)
            }}
          >
            {descricao && <p><strong>{descricao.charAt(0).toUpperCase() + descricao.slice(1)}.</strong></p>}
            {dados?.resumo && <p>{dados.resumo}</p>}
            {dados && dados.peso > 0 && (
              <p>Peso: {emNumero(dados.peso)} kg{item.quantidade > 1 ? ' cada' : ''}.</p>
            )}
            {tipo !== 'outro' && (
              <div className="acoes">
                {usadas === 0 && (
                  <button type="button" onClick={() => usar(item, 1)}>
                    {tipo === 'armadura' ? 'Vestir' : 'Usar'}
                  </button>
                )}
                {podeDuas && usadas === 1 && (
                  <button type="button" onClick={() => usar(item, 2)}>Usar outra na outra mão</button>
                )}
                {usadas === 2 && (
                  <button type="button" onClick={() => usar(item, 1)}>Guardar uma</button>
                )}
                {usadas > 0 && (
                  <button type="button" className="vazado" onClick={() => usar(item, 0)}>
                    {usadas === 2 ? 'Guardar as duas' : 'Guardar'}
                  </button>
                )}
              </div>
            )}
            {bloqueio && (
              <div className="bloqueio" role="alert">
                <strong>{bloqueio.motivo}</strong>
                {maosDoItem(dados) > 0 && usadas < bloqueio.quantas && (
                  <button type="button" onClick={() => usar(item, bloqueio.quantas, true)}>
                    Liberar as mãos e usar
                  </button>
                )}
              </div>
            )}
          </Linha>
        )
      })

  const emUso = mostrar(true)
  const guardados = mostrar(false)
  return (
    <>
      <Grupo titulo="Em uso">
        {emUso.length > 0 ? emUso : <p className="suave">Nada nas mãos nem no corpo.</p>}
      </Grupo>
      <Grupo titulo="Guardado">
        {guardados.length > 0 ? guardados : <p className="suave">Nada guardado.</p>}
      </Grupo>
    </>
  )
}

export default Mochila
