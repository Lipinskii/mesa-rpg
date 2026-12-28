import { useState } from 'react'
import type { Catalogo, EscolhaPronta } from '../../../convex/regras/ficha'
import {
  LIMITE_COMUM,
  atributosDaResposta,
  respostaDeTalento,
  talentoDaResposta,
} from '../../../convex/regras/melhorias'
import { ATRIBUTOS, combina } from '../../../convex/regras/textos'
import { Bloco, Cartao, Chip } from './pecas'

type Tipo = 'um' | 'dois' | 'talento'

function tipoDaResposta(resposta: string[]): Tipo | '' {
  if (talentoDaResposta(resposta)) return 'talento'
  if (resposta.length === 0) return ''
  return resposta[0] === resposta[1] ? 'um' : 'dois'
}

/** +2 em um atributo, +1 em dois ou um talento. */
function EscolherMelhoria(props: {
  escolha: EscolhaPronta
  resposta: string[]
  catalogo: Catalogo
  /** Na criação, há uma destas para cada nível que dá melhoria. */
  mostrarNivel?: boolean
  /** A ficha tem ajuste manual em atributo, que aqui não conta. */
  comAjuste?: boolean
  aoEscolher: (resposta: string[]) => void
}) {
  const { escolha, catalogo, aoEscolher } = props
  const { antes } = escolha
  const [tipo, setTipo] = useState<Tipo | ''>(() =>
    escolha.soTalento ? 'talento' : tipoDaResposta(props.resposta),
  )
  const [busca, setBusca] = useState('')
  const [verTodos, setVerTodos] = useState(false)
  const escolhidos = atributosDaResposta(props.resposta)
  const talento = catalogo.talentos.find((t) => t.chave === talentoDaResposta(props.resposta))
  const aviso = escolha.opcoes.find((t) => t.chave === talento?.chave)?.aviso
  const longa = escolha.opcoes.length > 8
  const recolhida = longa && !!talento && !verTodos
  const talentos = escolha.opcoes
    .filter((t) => (recolhida ? t.chave === talento.chave : combina(t.nome, busca)))
    .sort((a, b) => a.nome.localeCompare(b.nome))

  function trocarTipo(novo: Tipo) {
    if (novo === tipo) return
    setTipo(novo)
    aoEscolher([])
  }

  function tocar(chave: string) {
    if (tipo === 'um') return aoEscolher([chave, chave])
    const outros = escolhidos.filter((c) => c !== chave)
    if (outros.length < escolhidos.length) aoEscolher(outros)
    else if (escolhidos.length < 2) aoEscolher([...escolhidos, chave])
  }

  return (
    <Bloco
      titulo={props.mostrarNivel && escolha.nivel > 0 ? `${escolha.titulo} (nível ${escolha.nivel})` : escolha.titulo}
      nota={escolha.faltam === 0 ? 'Pronto' : 'Escolha'}
      notaOk={escolha.faltam === 0}
    >
      {!escolha.soTalento && <div className="chips">
        <Chip nome="+2 em um atributo" ativo={tipo === 'um'} aoTocar={() => trocarTipo('um')} />
        <Chip nome="+1 em dois" ativo={tipo === 'dois'} aoTocar={() => trocarTipo('dois')} />
        <Chip nome="Talento" ativo={tipo === 'talento'} aoTocar={() => trocarTipo('talento')} />
      </div>}
      {(tipo === 'um' || tipo === 'dois') && (
        <>
          <p>{tipo === 'um' ? 'Em qual atributo?' : 'Em quais dois?'}</p>
          <div className="chips">
            {ATRIBUTOS.map(({ chave, nome }) => {
              const ativo = escolhidos.includes(chave)
              const valor = antes?.[chave]
              const cheio = (valor ?? 0) + (tipo === 'um' ? 2 : 1) > LIMITE_COMUM
              return (
                <Chip
                  key={chave}
                  nome={valor ? `${nome} ${valor}` : nome}
                  ativo={ativo}
                  desativado={!ativo && (cheio || (tipo === 'dois' && escolhidos.length >= 2))}
                  aoTocar={() => tocar(chave)}
                />
              )
            })}
          </div>
          <p className="suave">
            O modificador sobe quando o valor fica par. Nenhum passa de {LIMITE_COMUM} deste jeito.
            {props.comAjuste && ' Aqui os ajustes manuais não contam.'}
          </p>
        </>
      )}
      {tipo === 'talento' && (
        <div className="opcoes">
          {longa && !recolhida && (
            <label className="campo-texto">
              Buscar talento
              <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />
            </label>
          )}
          {talentos.length === 0 && <p className="suave">Nenhum talento com esse nome.</p>}
          {talentos.map((t) => (
            <Cartao
              key={t.chave}
              nome={t.nome}
              detalhe={t.jaTem ? 'Você já tem este talento.' : t.resumo}
              desativado={!!t.jaTem}
              extra={t.jaTem ? undefined : t.aviso}
              ativo={talento?.chave === t.chave}
              aoTocar={() => {
                aoEscolher([respostaDeTalento(t.chave)])
                setBusca('')
                setVerTodos(false)
              }}
            />
          ))}
          {recolhida && (
            <button type="button" className="contorno" onClick={() => setVerTodos(true)}>
              Escolher outro talento
            </button>
          )}
          {escolha.opcoes.length === 1 && (
            <p className="suave">
              Por enquanto, a lista só tem o talento das regras gratuitas. Outros serão cadastrados
              depois.
            </p>
          )}
        </div>
      )}
      {aviso && (
        <p className="caixa-aviso" role="status">
          {aviso} Dá para escolher mesmo assim, e o mestre verá o aviso.
        </p>
      )}
      {escolha.problema && <p className="aviso" role="alert">{escolha.problema}</p>}
    </Bloco>
  )
}

export default EscolherMelhoria
