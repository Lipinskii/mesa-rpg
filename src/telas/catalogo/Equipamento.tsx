import type { DadosDe } from '../../../convex/dados/conteudo'
import { nomeDaCategoria, nomeDoGrupo } from '../../../convex/regras/textos'
import { limpo, useCadastro } from './cadastro'
import { ListaDeItens } from './CamposDoItem'
import { Numero, Peca, Selecao, Texto } from './pecas'

type Grupo = DadosDe<'classes'>['equipamento'][number]
type Opcao = Grupo['opcoes'][number]

/** Os grupos em que o jogador escolhe uma das opções. Com uma opção só, todos recebem. */
function Equipamento({ grupos, aoMudar }: { grupos: Grupo[]; aoMudar: (grupos: Grupo[]) => void }) {
  const { catalogo } = useCadastro()
  const mudarGrupo = (i: number, novo: Grupo) => aoMudar(grupos.map((g, n) => (n === i ? novo : g)))
  const categorias = catalogo.categorias.map((c) => [c.chave, nomeDaCategoria(c.chave, catalogo)] as const)

  function adicionar() {
    let n = grupos.length + 1
    while (grupos.some((g) => g.chave === `grupo-${n}`)) n++
    aoMudar([...grupos, { chave: `grupo-${n}`, nome: '', opcoes: [{ itens: [] }, { itens: [] }] }])
  }
  return (
    <>
      {grupos.map((g, i) => {
        const titulo = g.nome ?? nomeDoGrupo(g.chave)
        const mudarOpcao = (k: number, nova: Opcao) =>
          mudarGrupo(i, { ...g, opcoes: g.opcoes.map((o, n) => (n === k ? limpo(nova) : o)) })
        return (
          <Peca key={g.chave} titulo={titulo || 'Grupo sem nome'} aoTirar={() => aoMudar(grupos.filter((_, n) => n !== i))}>
            <Texto nome="Nome do grupo" exemplo="Arma" valor={titulo} aoMudar={(nome) => mudarGrupo(i, { ...g, nome })} />
            {g.opcoes.map((o, k) => (
              <div key={`${k}-${g.opcoes.length}`} className="opcao-de-equipamento">
                <ListaDeItens
                  titulo={g.opcoes.length > 1 ? `Opção ${k + 1}` : 'Todos recebem'}
                  itens={o.itens}
                  aoMudar={(itens) => mudarOpcao(k, { ...o, itens })}
                />
                <Selecao
                  nome="Mais um item à escolha"
                  valor={o.escolher?.categoria ?? ''}
                  opcoes={[['', 'Nenhum'], ...categorias]}
                  aoMudar={(c: string) => mudarOpcao(k, { ...o, escolher: c ? { categoria: c, quantidade: o.escolher?.quantidade ?? 1 } : undefined })}
                />
                {o.escolher && (
                  <Numero nome="Quantos à escolha" valor={o.escolher.quantidade} aoMudar={(quantidade) => mudarOpcao(k, { ...o, escolher: { ...o.escolher!, quantidade } })} />
                )}
              </div>
            ))}
            <div className="acoes">
              <button type="button" className="discreto" onClick={() => mudarGrupo(i, { ...g, opcoes: [...g.opcoes, { itens: [] }] })}>Mais uma opção</button>
              {g.opcoes.length > 1 && (
                <button type="button" className="discreto" onClick={() => mudarGrupo(i, { ...g, opcoes: g.opcoes.slice(0, -1) })}>Tirar a última</button>
              )}
            </div>
          </Peca>
        )
      })}
      <button type="button" className="discreto" onClick={adicionar}>Adicionar grupo de equipamento à escolha</button>
    </>
  )
}

export default Equipamento
