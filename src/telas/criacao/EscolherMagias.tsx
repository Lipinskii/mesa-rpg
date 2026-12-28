import { useState } from 'react'
import type { Catalogo, OpcaoPronta } from '../../../convex/regras/ficha'
import { combina, juntar, nomeDaEscola } from '../../../convex/regras/textos'
import { Bloco, Cartao, VerTodas } from './pecas'
import { useRecolher } from './useRecolher'

/** Uma lista de magias com busca, separada por círculo. */
function EscolherMagias(props: {
  titulo: string
  explica?: string
  quantas: number
  marcadas: string[]
  opcoes: OpcaoPronta[]
  catalogo: Catalogo
  /** O que mostrar ao lado do círculo, como "4 espaços por dia". */
  notaDoCirculo?: (circulo: number) => string
  /** Dá para deixar vagas em branco, como nas preparadas. */
  opcional?: boolean
  /** Quantas podem vir de fora das escolas da subclasse, como no Cavaleiro Arcano. */
  livres?: { escolas: string[]; vagas: number }
  /** O que dizer quando não há nenhuma magia para marcar. */
  vazia?: string
  /** Só avisa que a magia é ritual para quem sabe conjurar rituais. */
  ritual?: boolean
  aoMudar: (marcadas: string[]) => void
}) {
  const { quantas, marcadas, catalogo } = props
  const [busca, setBusca] = useState('')
  const [abertos, setAbertos] = useState<number[]>([])
  // O que já veio de outro lugar não aparece: não daria para marcar.
  const disponiveis = props.opcoes.filter((o) => !o.jaTem || marcadas.includes(o.chave))
  const { bloco, recolhida, abrir, completou } = useRecolher(
    marcadas.length >= quantas,
    disponiveis.length,
  )
  const longa = disponiveis.length > 40
  const deFora = (chave: string) =>
    !!props.livres &&
    !props.livres.escolas.includes(catalogo.magias.find((m) => m.chave === chave)?.escola ?? '')
  const semVagaDeFora = marcadas.filter(deFora).length >= (props.livres?.vagas ?? 0)
  const achadas = disponiveis.filter((o) =>
    recolhida ? marcadas.includes(o.chave) : combina(o.nome, busca),
  )
  const circuloDe = (o: OpcaoPronta) =>
    o.circulo ?? catalogo.magias.find((m) => m.chave === o.chave)?.circulo ?? 0
  const circulos = [...new Set(achadas.map(circuloDe))].sort((a, b) => a - b)
  const nomes = marcadas.map((c) => disponiveis.find((o) => o.chave === c)?.nome).filter(Boolean)

  function tocar(chave: string) {
    if (marcadas.includes(chave)) return props.aoMudar(marcadas.filter((c) => c !== chave))
    const novas = quantas === 1 ? [chave] : [...marcadas, chave]
    props.aoMudar(novas)
    if (novas.length === quantas) {
      setBusca('')
      completou()
    }
  }

  return (
    <Bloco
      id={bloco}
      titulo={props.titulo}
      nota={`${marcadas.length} de ${quantas}`}
      notaOk={marcadas.length === quantas || (props.opcional && marcadas.length < quantas)}
    >
      {props.explica && <p className="suave">{props.explica}</p>}
      {props.livres && (
        <p className="suave">
          São de {juntar(props.livres.escolas.map(nomeDaEscola))}.
          {props.livres.vagas > 0 &&
            ` Até ${props.livres.vagas} ${props.livres.vagas === 1 ? 'pode ser de outra escola' : 'podem ser de outras escolas'}: ${marcadas.filter(deFora).length} de ${props.livres.vagas}.`}
        </p>
      )}
      {nomes.length > 0 && !recolhida && <p><strong>Marcadas:</strong> {nomes.join(', ')}.</p>}
      {!recolhida && (
        <label className="campo-texto">
          Buscar magia
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </label>
      )}
      {achadas.length === 0 && <p className="suave">{(!busca.trim() && props.vazia) || 'Nenhuma magia com esse nome.'}</p>}
      {circulos.map((circulo) => {
        const doCirculo = achadas.filter((o) => circuloDe(o) === circulo)
        const nome = circulo === 0 ? 'Truques' : `${circulo}º círculo`
        // Com muitas magias, cada círculo começa fechado, para a tela não ficar sem fim.
        const fechado = longa && !busca.trim() && !recolhida && !abertos.includes(circulo)
        return (
        <div key={circulo} className="opcoes">
          <h3>
            {nome}{' '}
            {props.notaDoCirculo && <span className="suave">{props.notaDoCirculo(circulo)}</span>}
          </h3>
          {longa && !busca.trim() && !recolhida && (
            <button
              type="button"
              className="neutro"
              aria-expanded={!fechado}
              aria-label={`${fechado ? 'Ver' : 'Esconder'} ${nome}`}
              onClick={() =>
                setAbertos(fechado ? [...abertos, circulo] : abertos.filter((c) => c !== circulo))
              }
            >
              {fechado ? `Ver as ${doCirculo.length}` : 'Esconder'}
            </button>
          )}
          {!fechado && doCirculo
            .sort((a, b) => a.nome.localeCompare(b.nome))
            .map((o) => {
              const m = catalogo.magias.find((x) => x.chave === o.chave)
              const ativo = marcadas.includes(o.chave)
              return (
                <Cartao
                  key={o.chave}
                  nome={o.nome}
                  detalhe={o.resumo}
                  extra={
                    m &&
                    [props.livres && nomeDaEscola(m.escola), m.tempo, m.alcance.toLowerCase(), m.concentracao && 'concentração', m.ritual && props.ritual && 'ritual']
                      .filter(Boolean)
                      .join(', ')
                  }
                  ativo={ativo}
                  desativado={
                    !ativo &&
                    ((quantas > 1 && marcadas.length >= quantas) ||
                      (deFora(o.chave) && semVagaDeFora))
                  }
                  aoTocar={() => tocar(o.chave)}
                />
              )
            })}
        </div>
        )
      })}
      {recolhida && <VerTodas quantas={quantas} aoAbrir={abrir} />}
    </Bloco>
  )
}

export default EscolherMagias
