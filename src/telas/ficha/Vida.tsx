import { useRef, useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Doc } from '../../../convex/_generated/dataModel'
import { lerInteiro } from '../../../convex/regras/textos'
import { DADOS_DE_VIDA, dadosDeVidaQueRestam } from '../../../convex/regras/descanso'
import { estaMorto } from '../../../convex/regras/estados'
import { mensagemDeErro } from '../../erros'
import { Ajustes } from './Ajustes'
import Contador from './Contador'
import Lapis from './Lapis'

type Acao = 'dano' | 'cura' | 'temporarios'

function Vida(props: {
  personagem: Doc<'personagens'>
  pv: number
  maximo: number
  temporarios: number
  /** O animal em que está transformado: o PV é dele. */
  forma?: string
  dado: number
  lapis: boolean
  /** Só o mestre troca o jeito de ganhar PV. */
  mudaMetodo: boolean
  origem: string
}) {
  const { personagem } = props
  const personagemId = personagem._id
  const mudarVida = useMutation(api.fichas.mudarVida)
  const mudarGasto = useMutation(api.poderes.mudarGasto)
  const mudarMetodo = useMutation(api.niveis.mudarMetodoPv)
  const [aberta, setAberta] = useState(false)
  const [quantidade, setQuantidade] = useState('')
  const [erro, setErro] = useState('')
  const enviadoEm = useRef(-Infinity)

  async function mudar(acao: Acao, quanto: number) {
    setErro('')
    try {
      await mudarVida({ personagemId, acao, quantidade: quanto })
      return true
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
      return false
    }
  }

  const restam = dadosDeVidaQueRestam(personagem)
  async function gastarDado(quantos: 1 | -1) {
    setErro('')
    try {
      await mudarGasto({ personagemId, recurso: DADOS_DE_VIDA, quantos })
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
    }
  }

  async function trocarMetodo(metodoPv: 'media' | 'rolagem') {
    setErro('')
    try {
      await mudarMetodo({ personagemId, metodoPv })
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
    }
  }

  async function aplicar(acao: Acao, momento: number) {
    // O segundo toque de um toque duplo encontra o campo já vazio.
    if (quantidade === '' && momento - enviadoEm.current < 800) return
    const quanto = lerInteiro(quantidade)
    const minimo = acao === 'temporarios' ? 0 : 1
    if (!Number.isInteger(quanto) || quanto < minimo || quanto > 999) {
      setErro('Digite um número inteiro, de 1 a 999.')
      return
    }
    enviadoEm.current = momento
    // Limpa antes, para um segundo toque não aplicar de novo.
    setQuantidade('')
    if (!(await mudar(acao, quanto))) setQuantidade(String(quanto))
  }

  return (
    <>
      <div className="vida">
        <button
          type="button"
          className="redondo"
          aria-label="Perder 1 ponto de vida"
          disabled={props.pv === 0 && props.temporarios === 0}
          onClick={() => mudar('dano', 1)}
        >
          −
        </button>
        <button
          type="button"
          className="vida-numero"
          aria-expanded={aberta}
          onClick={() => {
            setAberta(!aberta)
            setErro('')
          }}
        >
          <span className="grande">{props.pv}</span>
          <span className="suave">de {props.maximo} {props.maximo === 1 ? 'ponto' : 'pontos'} de vida{props.forma && `, na forma de ${props.forma}`} {props.lapis && <Lapis />}</span>
          {props.temporarios > 0 && <strong>+ {props.temporarios} temporários</strong>}
          {props.pv === 0 && <strong className="aviso">{estaMorto(0, personagem.morte) ? 'Morto' : 'Caído'}</strong>}
        </button>
        <button
          type="button"
          className="redondo"
          aria-label="Recuperar 1 ponto de vida"
          disabled={props.pv >= props.maximo}
          onClick={() => mudar('cura', 1)}
        >
          +
        </button>
      </div>
      <p className="centro">
        <span className="suave">Dados de vida:</span> <strong>{restam} de {personagem.nivel}, d{props.dado}</strong>
      </p>
      {aberta && (
        <div className="caixa">
          <label>
            Quantidade
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              value={quantidade}
              onChange={(evento) => {
                setQuantidade(evento.target.value)
                setErro('')
              }}
            />
          </label>
          <div className="tres">
            <button type="button" onClick={(e) => aplicar('dano', e.timeStamp)}>Dano</button>
            <button type="button" onClick={(e) => aplicar('cura', e.timeStamp)}>Cura</button>
            <button type="button" className="vazado" onClick={(e) => aplicar('temporarios', e.timeStamp)}>
              Temporários
            </button>
          </div>
          {erro && <strong role="alert">{erro}</strong>}
          <p>
            Os temporários somem primeiro quando você sofre dano. Eles não se somam: fica o maior
            valor. Para tirar todos, use 0.
          </p>
          <Contador
            nome="Dados de vida"
            resta={restam}
            total={personagem.nivel}
            aoGastar={() => gastarDado(1)}
            aoDevolver={() => gastarDado(-1)}
          />
          <p>Cada nível dá um dado. Gaste no descanso curto; metade volta no longo.</p>
          <p><strong>{props.origem}</strong></p>
          {props.mudaMetodo && (
            <div role="group" aria-label="PV dos próximos níveis">
              <strong>PV dos próximos níveis</strong>
              <div className="bonus onde">
                {(['media', 'rolagem'] as const).map((metodo) => (
                  <button
                    key={metodo}
                    type="button"
                    aria-pressed={personagem.metodoPv === metodo}
                    onClick={() => trocarMetodo(metodo)}
                  >
                    {metodo === 'media' ? 'Média fixa' : 'Rolar o dado'}
                  </button>
                ))}
              </div>
              <p>Só o mestre vê esta opção. Os níveis já ganhos não mudam.</p>
            </div>
          )}
          <Ajustes personagem={personagem} alvo="pv" />
        </div>
      )}
      {!aberta && erro && <p className="aviso" role="alert">{erro}</p>}
    </>
  )
}

export default Vida
