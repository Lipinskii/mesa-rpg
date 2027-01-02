import { useState } from 'react'
import { useMutation } from 'convex/react'
import { Link } from 'react-router'
import { api } from '../../../convex/_generated/api'
import type { Doc } from '../../../convex/_generated/dataModel'
import { lerInteiro } from '../../../convex/regras/textos'
import { condicoesDe, estaEstavel, estaMorto, resumoDaMorte } from '../../../convex/regras/estados'
import type { Morte } from '../../../convex/regras/estados'
import { Condicoes } from '../ficha/Estado'
import FichaDaCriatura from '../criaturas/FichaDaCriatura'
import { lerComSinal } from './lerComSinal'
import { useTentar } from './useTentar'

export type Numeros = {
  nome: string
  pv: number
  maximo: number
  temporarios: number
  ca?: number
  percepcao?: number
  condicoes?: string[]
  concentracao?: string
  morte?: Morte
  /** O corpo em que o druida está. */
  animal?: Doc<'criaturas'>
}

/** Uma linha da ordem do mestre. Tocar abre dano, cura e o resto. */
function Membro(props: {
  combatente: Doc<'combatentes'> & { donoNome?: string }
  nome: string
  /** Todos os que agem no mesmo turno, com este. */
  grupo: Doc<'combatentes'>[]
  numeros: Numeros | undefined
  /** Quando veio do catálogo. */
  criatura?: Doc<'criaturas'>
  aberto: boolean
  aoTocar: () => void
  agindo: boolean
  aindaNaoVisto: boolean
}) {
  const { combatente: c, grupo, numeros } = props
  const vidaDoInimigo = useMutation(api.combate.mudarVida)
  const vidaDaFicha = useMutation(api.fichas.mudarVida)
  const vidaDoAliado = useMutation(api.companheiros.mudarVida)
  const condicaoDoAliado = useMutation(api.companheiros.mudarCondicao)
  const condicaoDoInimigo = useMutation(api.combate.mudarCondicao)
  const condicaoDaFicha = useMutation(api.estados.mudarCondicao)
  const marcarMorte = useMutation(api.estados.marcarMorte)
  const reviver = useMutation(api.estados.reviver)
  const definir = useMutation(api.combate.definirIniciativa)
  const esconder = useMutation(api.combate.esconder)
  const separar = useMutation(api.combate.separar)
  const remover = useMutation(api.combate.remover)
  const [quantidade, setQuantidade] = useState('')
  // No combate, é o que o mestre mais procura: já vem aberto.
  const [verFicha, setVerFicha] = useState(true)
  const [iniciativa, setIniciativa] = useState('')
  const { erro, setErro, tentar } = useTentar()
  const daIniciativa = useTentar()
  const inimigo = c.tipo === 'inimigo'
  const emGrupo = inimigo && grupo.length > 1

  async function mudarVida(acao: 'dano' | 'cura') {
    const quanto = lerInteiro(quantidade)
    if (!(quanto >= 1)) return setErro('Digite quanto, a partir de 1.')
    const deu = await tentar(() =>
      c.personagemId
        ? vidaDaFicha({ personagemId: c.personagemId, acao, quantidade: quanto })
        : c.companheiroId
          ? vidaDoAliado({ companheiroId: c.companheiroId, acao, quantidade: quanto })
          : vidaDoInimigo({ combatenteId: c._id, acao, quantidade: quanto }),
    )
    if (deu) setQuantidade('')
  }

  async function mudarIniciativa() {
    const total = lerComSinal(iniciativa)
    if (Number.isNaN(total)) return daIniciativa.setErro('Digite o total da iniciativa.')
    if (await daIniciativa.tentar(() => definir({ combatenteId: c._id, total }))) setIniciativa('')
  }

  const mudarEscondido = (escondido: boolean, grupoTodo: boolean) =>
    tentar(() => esconder({ combatenteId: c._id, escondido, grupoTodo }))

  const caido = !!c.personagemId && numeros?.pv === 0
  const condicoes = condicoesDe(numeros?.condicoes).map((x) => x.nome).join(', ')
  const detalhes = [
    caido && resumoDaMorte(numeros.morte),
    numeros?.concentracao && `Concentrando em ${numeros.concentracao}`,
    c.donoNome && `De ${c.donoNome}`,
    c.furia !== undefined && 'Em fúria',
    c.escondido && (props.agindo ? 'Escondido, se revela ao passar a vez' : 'Escondido'),
    props.aindaNaoVisto && 'Aparece quando agir',
    numeros?.ca !== undefined && `CA ${numeros.ca}`,
    numeros?.percepcao !== undefined && `Percepção ${numeros.percepcao}`,
  ].filter(Boolean)

  return (
    <>
      <button
        type="button"
        className={!props.agindo && (c.escondido || (!c.personagemId && numeros?.pv === 0)) ? 'membro apagado' : 'membro'}
        aria-expanded={props.aberto}
        onClick={props.aoTocar}
      >
        <span className="inic" aria-label={c.iniciativa === undefined ? 'Sem iniciativa' : `Iniciativa ${c.iniciativa}`}>
          {c.iniciativa ?? '?'}
        </span>
        <span className="quem">
          <strong>{props.nome}</strong>
          {condicoes && <span className="condicoes-do-membro">{condicoes}</span>}
          <span className="suave">{detalhes.join(', ')}</span>
        </span>
        <strong className="pv">
          {!numeros ? '…' : numeros.pv === 0 ? (caido && estaMorto(0, numeros.morte) ? 'Morto' : 'Caído') : `${numeros.pv} / ${numeros.maximo}`}
          {!!numeros?.temporarios && ` +${numeros.temporarios}`}
        </strong>
      </button>

      {props.aberto && (
        <div className="caixa">
          <label>
            Dano ou cura
            <input
              inputMode="numeric"
              autoComplete="off"
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)}
            />
          </label>
          <div className="duas">
            <button type="button" onClick={() => mudarVida('dano')}>Dano</button>
            <button type="button" onClick={() => mudarVida('cura')}>Cura</button>
          </div>
          {erro && <p role="alert"><strong>{erro}</strong></p>}

          {caido && !estaEstavel(numeros.morte) && !estaMorto(0, numeros.morte) && (
            <button
              type="button"
              className="vazado"
              onClick={() => tentar(() => marcarMorte({
                personagemId: c.personagemId!, sucessos: 3, falhas: numeros.morte?.falhas ?? 0,
              }))}
            >
              Estabilizar
            </button>
          )}
          {caido && estaMorto(0, numeros.morte) && (
            <button
              type="button"
              className="vazado"
              onClick={() => {
                if (window.confirm(`Trazer ${props.nome} de volta com 1 ponto de vida?`)) {
                  void tentar(() => reviver({ personagemId: c.personagemId! }))
                }
              }}
            >
              Voltou à vida
            </button>
          )}
          {props.criatura && (
            <>
              <button type="button" className="vazado" aria-expanded={verFicha} onClick={() => setVerFicha(!verFicha)}>
                {verFicha ? 'Fechar os ataques e poderes' : 'Ver os ataques e poderes'}
              </button>
              {verFicha && <FichaDaCriatura criatura={props.criatura} semVida />}
            </>
          )}
          <Condicoes
            ativas={numeros?.condicoes}
            aoMudar={(condicao, tem) => c.personagemId
              ? condicaoDaFicha({ personagemId: c.personagemId, condicao, tem })
              : c.companheiroId
                ? condicaoDoAliado({ companheiroId: c.companheiroId, condicao, tem })
                : condicaoDoInimigo({ combatenteId: c._id, condicao, tem })}
          />

          {inimigo && (
            <button type="button" className="vazado" onClick={() => mudarEscondido(!c.escondido, false)}>
              {c.escondido ? 'Revelar aos jogadores' : 'Esconder dos jogadores'}
            </button>
          )}
          {emGrupo && (
            <>
              <button type="button" className="vazado" onClick={() => mudarEscondido(!c.escondido, true)}>
                {c.escondido ? 'Revelar o grupo todo' : 'Esconder o grupo todo'}
              </button>
              <button
                type="button"
                className="vazado"
                onClick={() => tentar(() => separar({ combateId: c.combateId, grupo: c.grupo }))}
              >
                Separar o grupo, um turno para cada
              </button>
            </>
          )}

          <label>
            Iniciativa{grupo.length > 1 ? ' do grupo' : ''}, já com o bônus
            <span className="quantia">
              <input
                autoComplete="off"
                placeholder={c.iniciativa?.toString()}
                value={iniciativa}
                onChange={(e) => setIniciativa(e.target.value)}
              />
              <button type="button" onClick={mudarIniciativa}>Mudar</button>
            </span>
          </label>
          {daIniciativa.erro && <p role="alert"><strong>{daIniciativa.erro}</strong></p>}
          {c.personagemId && <Link to={`/personagem/${c.personagemId}`}>Abrir a ficha</Link>}
          <button
            type="button"
            className="remover"
            onClick={() => {
              if (window.confirm(`Tirar ${props.nome} do combate?`)) void tentar(() => remover({ combatenteId: c._id }))
            }}
          >
            Tirar do combate
          </button>
        </div>
      )}
    </>
  )
}

export default Membro
