import { useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Doc } from '../../../convex/_generated/dataModel'
import {
  CONDICOES,
  SEM_TESTES,
  cdDaConcentracao,
  condicoesDe,
  estaEstavel,
  estaMorto,
} from '../../../convex/regras/estados'
import { comSinal, juntar, lerInteiro } from '../../../convex/regras/textos'
import { useTentar } from '../combate/useTentar'

/** A linha das condições. Aberta, explica as marcadas e deixa marcar outras. */
export function Condicoes(props: {
  ativas: string[] | undefined
  aoMudar: (condicao: string, tem: boolean) => Promise<unknown>
  /** Quando a explicação de cada uma já está na tela. */
  semTexto?: boolean
}) {
  const [aberta, setAberta] = useState(false)
  const { erro, tentar } = useTentar()
  const ativas = condicoesDe(props.ativas)
  return (
    <>
      <button
        type="button"
        className={ativas.length > 0 ? 'discreto-texto aviso' : 'discreto-texto'}
        aria-expanded={aberta}
        onClick={() => setAberta(!aberta)}
      >
        Condições: {ativas.length > 0 ? juntar(ativas.map((c) => c.nome.toLowerCase())) : 'nenhuma'}
      </button>
      {aberta && (
        <div className="caixa">
          {!props.semTexto && ativas.map((c) => <p key={c.chave}><strong>{c.nome}.</strong> {c.texto}</p>)}
          <strong>Toque para pôr ou tirar</strong>
          <div className="condicoes">
            {CONDICOES.map((c) => {
              const tem = ativas.includes(c)
              return (
                <button
                  key={c.chave}
                  type="button"
                  className={tem ? undefined : 'vazado'}
                  aria-pressed={tem}
                  onClick={() => tentar(() => props.aoMudar(c.chave, !tem))}
                >
                  {c.nome}
                </button>
              )
            })}
          </div>
          {erro && <strong role="alert">{erro}</strong>}
        </div>
      )}
    </>
  )
}

export function CondicoesDaFicha({ personagem, semTexto }: {
  personagem: Doc<'personagens'>
  semTexto?: boolean
}) {
  const mudar = useMutation(api.estados.mudarCondicao)
  return (
    <Condicoes
      semTexto={semTexto}
      ativas={personagem.condicoes}
      aoMudar={(condicao, tem) => mudar({ personagemId: personagem._id, condicao, tem })}
    />
  )
}

/** A magia mantida e, depois de um golpe, o teste para não perdê-la. */
export function Concentracao(props: {
  personagem: Doc<'personagens'>
  /** O bônus na resistência de Constituição. */
  bonus: number
}) {
  const { concentracao, _id: personagemId } = props.personagem
  const testar = useMutation(api.estados.testarConcentracao)
  const concentrar = useMutation(api.estados.concentrar)
  const { erro, tentar } = useTentar()
  if (!concentracao) return null
  const [golpe, ...outros] = concentracao.golpes
  return (
    <section className={golpe ? 'estado-atual urgente' : 'estado-atual'} aria-live="polite">
      <strong>Concentrando em {concentracao.nome}</strong>
      {golpe ? (
        <>
          <span>
            Você sofreu {golpe.dano} de dano. Role 1d20 {comSinal(props.bonus)} de Constituição: com{' '}
            <strong>{cdDaConcentracao(golpe.dano)}</strong> ou mais, mantém a magia.
            {outros.length > 0 && ` Depois deste, ${outros.length === 1 ? 'falta mais 1 teste' : `faltam mais ${outros.length} testes`}.`}
          </span>
          <div className="duas">
            <button type="button" onClick={() => tentar(() => testar({ personagemId, manteve: true }))}>
              Mantive
            </button>
            <button type="button" className="perigo" onClick={() => tentar(() => testar({ personagemId, manteve: false }))}>
              Perdi
            </button>
          </div>
        </>
      ) : (
        <>
          <span className="suave">Se sofrer dano, você testa para não perder a magia.</span>
          <button type="button" className="mais-opcoes" onClick={() => tentar(() => concentrar({ personagemId }))}>
            Encerrar a magia
          </button>
        </>
      )}
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </section>
  )
}

function Marcas({ nome, quantas }: { nome: string; quantas: number }) {
  return (
    <div className="marcas">
      <span>{nome}</span>
      <span role="img" aria-label={`${quantas} de 3`}>
        {[1, 2, 3].map((n) => <i key={n} className={n <= quantas ? 'cheia' : undefined} />)}
      </span>
    </div>
  )
}

/** Com 0 PV: os testes contra a morte, estável ou morto. */
export function ContraAMorte({ personagem, espera }: {
  personagem: Doc<'personagens'>
  /** No combate, por que ainda não é hora de rolar. */
  espera?: string
}) {
  const { _id: personagemId, nome } = personagem
  const rolar = useMutation(api.estados.rolarMorte)
  const marcar = useMutation(api.estados.marcarMorte)
  const reviver = useMutation(api.estados.reviver)
  const { erro, setErro, tentar } = useTentar()
  const [d20, setD20] = useState('')
  const [corrigindo, setCorrigindo] = useState(false)
  const morte = personagem.morte ?? SEM_TESTES
  const { sucessos, falhas } = morte

  async function enviar() {
    const valor = lerInteiro(d20)
    if (!(valor >= 1 && valor <= 20)) return setErro('Digite o que saiu no d20, de 1 a 20.')
    if (await tentar(() => rolar({ personagemId, d20: valor }), 800)) setD20('')
  }

  const corrigir = (
    <>
      <button type="button" className="mais-opcoes" aria-expanded={corrigindo} onClick={() => setCorrigindo(!corrigindo)}>
        Corrigir as marcas
      </button>
      {corrigindo && (['sucessos', 'falhas'] as const).map((qual) => (
        <div key={qual} className="contador">
          {qual === 'sucessos' ? 'Sucessos' : 'Falhas'}
          <span>
            <button
              type="button"
              className="redondo"
              aria-label={`Tirar 1: ${qual}`}
              disabled={morte[qual] === 0}
              onClick={() => tentar(() => marcar({ personagemId, ...morte, [qual]: morte[qual] - 1 }))}
            >
              −
            </button>
            <output>{morte[qual]}</output>
            <button
              type="button"
              className="redondo"
              aria-label={`Pôr 1: ${qual}`}
              disabled={morte[qual] === 3}
              onClick={() => tentar(() => marcar({ personagemId, ...morte, [qual]: morte[qual] + 1 }))}
            >
              +
            </button>
          </span>
        </div>
      ))}
    </>
  )

  if (estaMorto(0, morte)) {
    return (
      <section className="estado-atual urgente">
        <strong>{nome} morreu</strong>
        <span className="suave">A cura não funciona mais. Só uma magia forte traz de volta.</span>
        <button
          type="button"
          className="contorno"
          onClick={() => {
            if (window.confirm(`Trazer ${nome} de volta com 1 ponto de vida?`)) void tentar(() => reviver({ personagemId }))
          }}
        >
          Voltou à vida
        </button>
        {corrigir}
        {erro && <p className="aviso" role="alert">{erro}</p>}
      </section>
    )
  }

  if (estaEstavel(morte)) {
    return (
      <section className="estado-atual">
        <strong>{nome} está estável</strong>
        <span className="suave">
          Inconsciente, mas fora de perigo. Acorda com qualquer cura, ou com 1 PV depois de 1d4
          horas. Se sofrer dano, os testes recomeçam.
        </span>
        {corrigir}
        {erro && <p className="aviso" role="alert">{erro}</p>}
      </section>
    )
  }

  return (
    <form
      className="estado-atual urgente"
      onSubmit={(evento) => {
        evento.preventDefault()
        void enviar()
      }}
    >
      <strong>Teste contra a morte</strong>
      <Marcas nome="Sucessos" quantas={sucessos} />
      <Marcas nome="Falhas" quantas={falhas} />
      <span className="suave">
        No começo de cada vez sua, role um d20 sem somar nada. Com 10 ou mais, é sucesso. Com 20,
        você acorda com 1 PV. Com 1, são duas falhas.
      </span>
      {espera ? <strong>{espera}</strong> : <label>
        O que saiu no d20
        <span className="quantia">
          <input inputMode="numeric" autoComplete="off" value={d20} onChange={(e) => setD20(e.target.value)} />
          <button type="submit">Confirmar</button>
        </span>
      </label>}
      <button type="button" className="discreto" onClick={() => tentar(() => marcar({ personagemId, sucessos: 3, falhas }))}>
        Alguém me estabilizou
      </button>
      {corrigir}
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </form>
  )
}
