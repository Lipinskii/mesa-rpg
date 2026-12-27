import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Doc } from '../../../convex/_generated/dataModel'
import {
  PASSO_DO_DESLOCAMENTO,
  ajustesDe,
  escreverAjuste,
  escreverOnde,
  escreverValor,
  ondesDoAlvo,
} from '../../../convex/regras/ajustes'
import type { Onde } from '../../../convex/regras/ajustes'
import { mensagemDeErro } from '../../erros'

type Personagem = Doc<'personagens'>

/** Os ajustes manuais de um número, dentro da caixa amarela dele. */
export function Ajustes(props: {
  personagem: Personagem
  alvo: string
  texto?: string
  /** Para o leitor de tela, quando há mais de um "Ajustar" por perto. */
  rotulo?: string
}) {
  const { personagem, alvo } = props
  const personagemId = personagem._id
  const adicionar = useMutation(api.ajustes.adicionar)
  const remover = useMutation(api.ajustes.remover)
  const passo = alvo === 'deslocamento' ? PASSO_DO_DESLOCAMENTO : 1
  const ondes = ondesDoAlvo(alvo)
  const padrao = ondes.at(ondes.includes('ambos') ? -1 : 0)
  const [editando, setEditando] = useState(false)
  const [valor, setValor] = useState(passo)
  const [onde, setOnde] = useState<Onde | undefined>(padrao)
  const [motivo, setMotivo] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const formulario = useRef<HTMLFormElement>(null)
  const botao = useRef<HTMLButtonElement>(null)
  // Quem usa o teclado continua de onde estava quando o formulário abre ou fecha.
  const [jaAbriu, setJaAbriu] = useState(false)
  useEffect(() => {
    if (editando) formulario.current?.focus()
    else if (jaAbriu) botao.current?.focus()
  }, [editando, jaAbriu])
  const lista = ajustesDe(personagem.ajustes, alvo)

  function abrir() {
    setValor(passo)
    setOnde(padrao)
    setMotivo('')
    setErro('')
    setEditando(true)
    setJaAbriu(true)
  }

  async function salvar(evento: FormEvent) {
    evento.preventDefault()
    if (salvando) return
    setSalvando(true)
    setErro('')
    try {
      await adicionar({ personagemId, alvo, valor, motivo, onde })
      setEditando(false)
    } catch (recusa) {
      setErro(mensagemDeErro(recusa))
    } finally {
      setSalvando(false)
    }
  }

  async function aoRemover(id: string) {
    setErro('')
    try {
      await remover({ personagemId, id })
      botao.current?.focus()
    } catch (recusa) {
      setErro(mensagemDeErro(recusa))
    }
  }

  return (
    <div className="ajustes">
      {lista.length > 0 && <strong>{lista.length > 1 ? 'Ajustes manuais' : 'Ajuste manual'}</strong>}
      {lista.map((ajuste) => (
        <div key={ajuste.id} className="par">
          <span className="livre">{escreverAjuste(ajuste)}</span>
          <button
            type="button"
            className="vazado"
            aria-label={`Remover o ajuste: ${ajuste.motivo}`}
            onClick={() => aoRemover(ajuste.id)}
          >
            Remover
          </button>
        </div>
      ))}
      {!editando && (
        <button
          ref={botao}
          type="button"
          className="vazado"
          aria-label={props.rotulo}
          onClick={abrir}
        >
          {props.texto ?? 'Ajustar'}
        </button>
      )}
      {editando && (
        <form ref={formulario} tabIndex={-1} aria-label="Ajuste manual" onSubmit={salvar}>
          <div className="contador">
            Ajuste
            <span>
              <button
                type="button"
                aria-label="Diminuir o ajuste"
                onClick={() => setValor(valor - passo || -passo)}
              >
                −
              </button>
              <output>{escreverValor(valor, alvo)}</output>
              <button
                type="button"
                aria-label="Aumentar o ajuste"
                onClick={() => setValor(valor + passo || passo)}
              >
                +
              </button>
            </span>
          </div>
          {ondes.length > 0 && (
            <div className="bonus onde" role="group" aria-label="Onde somar">
              {ondes.map((opcao) => (
                <button
                  key={opcao}
                  type="button"
                  aria-pressed={onde === opcao}
                  onClick={() => setOnde(opcao)}
                >
                  {opcao === 'ambos' ? 'Nos dois' : maiuscula(escreverOnde(opcao, alvo))}
                </button>
              ))}
            </div>
          )}
          <label>
            Motivo
            <input
              type="text"
              autoComplete="off"
              maxLength={80}
              value={motivo}
              onChange={(e) => {
                setMotivo(e.target.value)
                setErro('')
              }}
            />
          </label>
          {erro && <strong role="alert">{erro}</strong>}
          <div className="duas">
            <button disabled={salvando}>Salvar ajuste</button>
            <button type="button" className="vazado" onClick={() => setEditando(false)}>
              Cancelar
            </button>
          </div>
        </form>
      )}
      {!editando && erro && <strong role="alert">{erro}</strong>}
    </div>
  )
}

const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

/** Para números que não têm caixa amarela, como a CD e os espaços de magia. */
export function AjusteAvulso(props: {
  personagem: Personagem
  titulo: string
  numeros: { nome: string; alvo: string }[]
}) {
  const [aberto, setAberto] = useState(false)
  const { personagem, numeros } = props
  const quantos = numeros.reduce((n, x) => n + ajustesDe(personagem.ajustes, x.alvo).length, 0)
  return (
    <>
      <button
        type="button"
        className="discreto-texto"
        aria-expanded={aberto}
        onClick={() => setAberto(!aberto)}
      >
        {props.titulo}
        {quantos > 0 && ` (${quantos} ${quantos === 1 ? 'ajuste' : 'ajustes'})`}
      </button>
      {aberto && (
        <div className="caixa">
          {numeros.map(({ nome, alvo }) => (
            <div key={alvo} className="grupo">
              <strong>{nome}</strong>
              <Ajustes personagem={personagem} alvo={alvo} rotulo={`Ajustar: ${nome}`} />
            </div>
          ))}
        </div>
      )}
    </>
  )
}
