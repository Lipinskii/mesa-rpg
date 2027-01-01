import type { Conteudo } from '../../../convex/dados/conteudo'
import type { Efeito, Escolha } from '../../../convex/dados/tipos'
import type { Catalogo } from '../../../convex/regras/ficha'
import { descreverEfeitos, descreverItem, escreverPreco, juntar, nomeDaCategoria, nomeDaEscola, nomeDe, nomeDoAtributo, nomeDoGrupo } from '../../../convex/regras/textos'
import { soOsDados } from './cadastro'
import type { Linha } from './cadastro'

function QueDaEmTexto({ efeitos, escolhas, catalogo }: { efeitos: Efeito[]; escolhas: Escolha[]; catalogo: Catalogo }) {
  return (
    <>
      {descreverEfeitos(efeitos, catalogo).map((l, i) => (
        <p key={i} className="livre"><strong>{l.nome}.</strong> {l.texto}</p>
      ))}
      {escolhas.filter((e) => e.tipo !== 'troca').map((e) => (
        <p key={e.chave}><strong>Escolha:</strong> {e.titulo}{e.tipo !== 'melhoria' && e.quantas > 1 ? ` (${e.quantas})` : ''}.</p>
      ))}
    </>
  )
}

/** O cadastro em texto, para conferir sem abrir o formulário. */
function Detalhes({ tipo, linha, catalogo }: { tipo: Conteudo['tipo']; linha: Linha; catalogo: Catalogo }) {
  const c = { tipo, dados: soOsDados(linha) } as Conteudo
  const pedacos = (partes: (string | false | undefined)[]) => {
    const texto = partes.filter(Boolean).join(', ')
    return texto && <p>{texto}.</p>
  }
  switch (c.tipo) {
    case 'itens':
      return pedacos([
        nomeDaCategoria(c.dados.categoria, catalogo), c.dados.raridade,
        descreverItem({ chave: linha.chave, nome: linha.nome, resumo: linha.resumo, ...c.dados }),
        !!c.dados.magico && `+${c.dados.magico} mágico`, c.dados.sintonia && 'precisa de sintonia',
        c.dados.cargas && `${c.dados.cargas.total} cargas`, c.dados.preco > 0 && escreverPreco(c.dados.preco),
      ])
    case 'magias': {
      const classes = c.dados.classes.flatMap((x) => catalogo.classes.find((k) => k.chave === x)?.nome ?? [])
      return pedacos([
        c.dados.circulo === 0 ? 'Truque' : `${c.dados.circulo}º círculo`, nomeDaEscola(c.dados.escola), c.dados.tempo,
        c.dados.alcance, c.dados.duracao, c.dados.concentracao && 'concentração', c.dados.ritual && 'ritual',
        classes.length > 0 && `de ${juntar(classes)}`,
      ])
    }
    case 'antecedentes': {
      const nomes = c.dados.itens.map(({ item, quantidade }) =>
        `${quantidade > 1 ? `${quantidade}× ` : ''}${nomeDe(item, catalogo)}`)
      return (
        <>
          <QueDaEmTexto {...c.dados} catalogo={catalogo} />
          {nomes.length > 0 && <p><strong>Equipamento.</strong> {juntar(nomes)}.</p>}
          {(c.dados.equipamento ?? []).map((g) => <p key={g.chave}><strong>Escolha:</strong> {g.nome ?? nomeDoGrupo(g.chave)}.</p>)}
          {c.dados.ouro !== undefined && <p><strong>Ouro.</strong> {c.dados.ouro} PO.</p>}
        </>
      )
    }
    case 'racas':
    case 'talentos':
      return <QueDaEmTexto {...c.dados} catalogo={catalogo} />
    default:
      return (
        <>
          {c.tipo === 'classes' && pedacos([`Dado de vida d${c.dados.dadoDeVida}`, `resistências de ${juntar(c.dados.resistencias.map(nomeDoAtributo))}`])}
          {c.dados.niveis.filter((n) => n.efeitos.length + n.escolhas.length > 0).map((n) => (
            <details key={n.nivel}>
              <summary>Nível {n.nivel}</summary>
              <QueDaEmTexto {...n} catalogo={catalogo} />
            </details>
          ))}
        </>
      )
  }
}

export default Detalhes
