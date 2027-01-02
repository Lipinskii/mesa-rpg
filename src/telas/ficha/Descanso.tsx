import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import { calcularDescanso } from '../../../convex/regras/descanso'
import type { TipoDeDescanso } from '../../../convex/regras/descanso'
import type { Catalogo } from '../../../convex/regras/ficha'
import { lerInteiro } from '../../../convex/regras/textos'
import { mensagemDeErro } from '../../erros'
import type { Dados } from './Ficha'

/** Mostra o que o descanso recupera. Nada muda até confirmar. */
function Descanso(props: {
  dados: Dados
  catalogo: Catalogo
  tipo: TipoDeDescanso
  aoFechar: () => void
}) {
  const { personagem, habilidades } = props.dados
  const descansar = useMutation(api.descansos.descansar)
  const [quantos, setQuantos] = useState(0)
  const [soma, setSoma] = useState('')
  const [alimentado, setAlimentado] = useState(true)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  const titulo = useRef<HTMLHeadingElement>(null)
  useEffect(() => titulo.current?.focus(), [])

  const curto = props.tipo === 'curto'
  const pedido = {
    tipo: props.tipo,
    dados: quantos,
    soma: quantos > 0 ? lerInteiro(soma) : 0,
    alimentado,
  }
  const companheiros = useQuery(api.companheiros.daFicha, { personagemId: personagem._id })
  const feridos = curto ? [] : (companheiros?.lista ?? []).filter(
    (c) => c.fonte !== 'convocado' && !c.fora && c.pv > 0 && c.pv < c.pvMaximo,
  )
  const previa = calcularDescanso(personagem, habilidades, props.catalogo, pedido)

  function mudarQuantos(diferenca: number) {
    setQuantos(quantos + diferenca)
    setSoma('')
    setErro('')
  }

  async function confirmar() {
    if (previa.problema) return setErro(previa.problema)
    setSalvando(true)
    setErro('')
    try {
      await descansar({ personagemId: personagem._id, ...pedido })
      props.aoFechar()
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
      setSalvando(false)
    }
  }

  return (
    <section className="painel">
      <div>
        <h2 ref={titulo} tabIndex={-1}>{curto ? 'Descanso curto' : 'Descanso longo'}</h2>
        <p className="suave">
          {curto
            ? '1 hora ou mais, só com atividades leves.'
            : '8 horas. Só um a cada 24 horas.'}
        </p>
      </div>

      {curto && (
        <>
          <div className="contador">
            <div>
              Dados de vida a gastar
              <p className="suave">Você tem {previa.restam} de {personagem.nivel}</p>
            </div>
            <span>
              <button
                type="button"
                aria-label="Gastar menos um dado"
                disabled={quantos === 0}
                onClick={() => mudarQuantos(-1)}
              >
                −
              </button>
              <output>{quantos}</output>
              <button
                type="button"
                aria-label="Gastar mais um dado"
                disabled={quantos >= previa.restam}
                onClick={() => mudarQuantos(1)}
              >
                +
              </button>
            </span>
          </div>
          {quantos > 0 && (
            <label className="campo">
              Role {quantos}d{previa.dado} na mesa e digite {quantos > 1 ? 'a soma' : 'o resultado'}
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                value={soma}
                onChange={(e) => {
                  setSoma(e.target.value)
                  setErro('')
                }}
              />
            </label>
          )}
        </>
      )}
      {!curto && (personagem.exaustao ?? 0) > 0 && (
        <label className="marcar">
          <input
            type="checkbox"
            checked={alimentado}
            onChange={(e) => setAlimentado(e.target.checked)}
          />
          <span>Comi e bebi. Tira 1 nível de exaustão.</span>
        </label>
      )}

      <div className="o-que-muda">
        <strong>O que muda</strong>
        {previa.problema && (
          previa.problema.startsWith('Digite')
            ? <p className="suave">Digite o resultado dos dados para ver.</p>
            : <p className="aviso">{previa.problema}</p>
        )}
        {!previa.problema && previa.mudancas.map(({ nome, de, para }) => (
          <div key={nome} className="par">
            <span>{nome}</span>
            <strong><span className="so-leitor">de </span>{de} <span aria-hidden="true">→</span><span className="so-leitor">para</span> {para}</strong>
          </div>
        ))}
        {!previa.problema && feridos.map((c) => (
          <div key={c._id} className="par">
            <span>Vida de {c.nome}</span>
            <strong><span className="so-leitor">de </span>{c.pv} <span aria-hidden="true">→</span><span className="so-leitor">para</span> {c.pvMaximo}</strong>
          </div>
        ))}
        {!previa.problema && previa.mudancas.length + feridos.length === 0 && <p className="suave">Nada para recuperar.</p>}
      </div>
      {previa.notas.map((nota) => <p key={nota} className="suave">{nota}</p>)}
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <div className="acoes">
        <button type="button" disabled={salvando} onClick={confirmar}>Confirmar</button>
        <button type="button" className="contorno" onClick={props.aoFechar}>Cancelar</button>
      </div>
    </section>
  )
}

export default Descanso
