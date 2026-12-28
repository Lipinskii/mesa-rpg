import { useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { Link } from 'react-router'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { nomeDoTurno } from '../../../convex/regras/combate'
import { ESTADOS } from '../estados'
import RolarIniciativa from './RolarIniciativa'
import { useTentar } from './useTentar'

/** O combate para quem joga: a vez, a própria iniciativa e quem já apareceu. */
function DoJogador({ campanhaId }: { campanhaId: Id<'campanhas'> }) {
  const combate = useQuery(api.combate.doJogador, { campanhaId })
  const passar = useMutation(api.combate.passar)
  const { erro, tentar } = useTentar()
  const [corrigindo, setCorrigindo] = useState<string | null>(null)

  if (combate === undefined) return <p>Carregando…</p>
  if (combate === null) {
    return (
      <>
        <h1>Combate</h1>
        <p>Nenhum combate agora. Quando o mestre começar um, ele aparece aqui.</p>
      </>
    )
  }

  const { combateId, estado, rodada, meus, lista, agindo } = combate
  const rodando = estado === 'rodando'
  const naVez = meus.filter((m) => m.vez !== null)
  const proximos = meus.filter((m) => m.proximo)
  const semRolar = meus.filter((m) => m.iniciativa === null || m.combatenteId === corrigindo)

  return (
    <>
      <h1>{rodando ? `Combate, rodada ${rodada}` : 'Combate começando'}</h1>

      {semRolar.map((m) => (
        <RolarIniciativa
          key={m.combatenteId}
          combatenteId={m.combatenteId}
          nome={m.nome}
          bonus={m.bonus}
          aoRolar={() => setCorrigindo(null)}
        />
      ))}

      {!rodando && meus.filter((m) => !semRolar.includes(m)).map((m) => (
        <section key={m.combatenteId} className="vez">
          <span>A iniciativa de {m.nome} é</span>
          <strong>{m.iniciativa}</strong>
          <span className="suave">Agora é só esperar o mestre começar.</span>
          <button type="button" className="mais-opcoes" onClick={() => setCorrigindo(m.combatenteId)}>
            Digitei errado
          </button>
        </section>
      ))}
      {!rodando && meus.length === 0 && <p>Nenhum personagem seu está neste combate.</p>}

      {rodando && (
        <section className={naVez.length > 0 ? 'vez minha' : 'vez'} aria-live="polite">
          {naVez.length > 0 ? (
            <>
              <strong>Sua vez</strong>
              <span>{nomeDoTurno(naVez.map((m) => m.nome))} age agora.</span>
              <button
                type="button"
                onClick={() => tentar(() => passar({ combateId, vez: naVez[0].vez ?? undefined, rodada }))}
              >
                Terminar minha vez
              </button>
            </>
          ) : (
            <>
              <span className="suave">Agindo agora</span>
              <strong>{agindo ?? 'Vez do mestre'}</strong>
              {proximos.length > 0 && (
                <span className="acao">
                  {meus.length > 1
                    ? `Depois é a vez de ${nomeDoTurno(proximos.map((m) => m.nome))}. Já pense no que fazer.`
                    : 'Você é o próximo. Já pense no que fazer.'}
                </span>
              )}
            </>
          )}
        </section>
      )}
      {erro && <p className="aviso" role="alert">{erro}</p>}

      {rodando && (
        <section>
          <h2>{rodada === 1 ? 'Quem já agiu' : 'Ordem'}</h2>
          {rodada === 1 && <p className="suave">Os outros aparecem quando agirem.</p>}
          <ul className="ordem">
            {lista.map((c) => (
              <li key={c.id} className={c.agindo ? 'agindo' : undefined} aria-current={c.agindo || undefined}>
                <span>
                  <strong>{c.nome}</strong>
                  {c.meu && <span className="suave"> (você)</span>}
                </span>
                <span className={`estado ${c.estado}`}>{ESTADOS[c.estado]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {meus.map((m) => (
        <Link key={m.personagemId} to={`/personagem/${m.personagemId}`} className="botao">
          {meus.length > 1 ? `Abrir a ficha de ${m.nome}` : 'Abrir minha ficha'}
        </Link>
      ))}
    </>
  )
}

export default DoJogador
