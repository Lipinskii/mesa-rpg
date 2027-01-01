import { useState } from 'react'
import { useMutation } from 'convex/react'
import { useNavigate } from 'react-router'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'
import { useTentar } from './combate/useTentar'

type Props = {
  campanhaId: Id<'campanhas'>
  nome: string
  encerrada: boolean
  jogadores: { id: Id<'participacoes'>; nome: string }[]
}

/** Passar o papel de mestre, encerrar, reabrir e apagar. Só o mestre vê. */
function CuidarDaCampanha({ campanhaId, nome, encerrada, jogadores }: Props) {
  const passar = useMutation(api.campanhas.passarMestre)
  const encerrar = useMutation(api.campanhas.encerrar)
  const reabrir = useMutation(api.campanhas.reabrir)
  const apagar = useMutation(api.campanhas.apagar)
  const irPara = useNavigate()
  const { erro, tentar } = useTentar()
  const [aberto, setAberto] = useState<'passar' | 'encerrar' | 'apagar' | null>(null)
  const [para, setPara] = useState('')
  const [digitado, setDigitado] = useState('')
  const escolhido = jogadores.find((j) => j.id === para)
  const abrir = (qual: typeof aberto) => setAberto(aberto === qual ? null : qual)
  const fazer = async (acao: () => Promise<unknown>) => {
    if (await tentar(acao)) setAberto(null)
  }
  const mesmoNome = digitado.trim().toLowerCase() === nome.trim().toLowerCase()

  return (
    <section className="cartao" aria-label="Cuidar da campanha">
      <h2>Cuidar da campanha</h2>
      {encerrada && (
        <button type="button" onClick={() => void fazer(() => reabrir({ campanhaId }))}>Reabrir a campanha</button>
      )}

      <button type="button" className="discreto" aria-expanded={aberto === 'passar'} onClick={() => abrir('passar')}>
        Passar o papel de mestre
      </button>
      {aberto === 'passar' && (jogadores.length === 0 ? (
        <p className="suave">Só dá para passar a alguém que já entrou na campanha.</p>
      ) : (
        <div className="confirmar">
          <label className="campo">
            Quem vai ser o mestre
            <select value={para} onChange={(e) => setPara(e.target.value)}>
              <option value="">Escolha a pessoa</option>
              {jogadores.map((j) => <option key={j.id} value={j.id}>{j.nome}</option>)}
            </select>
          </label>
          <span>
            {escolhido ? escolhido.nome : 'A pessoa'} passa a ver tudo: fichas, mapas, documentos e o que está
            escondido no catálogo. Você vira jogador, e só o novo mestre pode devolver o papel.
          </span>
          <button
            type="button"
            className="perigo"
            disabled={!escolhido}
            onClick={() => {
              if (window.confirm(`Passar o papel de mestre para ${escolhido!.nome}? Só essa pessoa pode devolver.`)) {
                void fazer(() => passar({ campanhaId, para: escolhido!.id }))
              }
            }}
          >
            Passar {escolhido && `para ${escolhido.nome}`}
          </button>
        </div>
      ))}

      {!encerrada && (
        <button type="button" className="discreto" aria-expanded={aberto === 'encerrar'} onClick={() => abrir('encerrar')}>
          Encerrar a campanha
        </button>
      )}
      {aberto === 'encerrar' && (
        <div className="confirmar">
          <span>
            Ela vai para "Encerradas" na tela inicial de todos. Ninguém mais entra com o código, e um combate em
            andamento acaba. Os documentos continuam para consulta, e cada um fica com a sua ficha, livre para outra
            campanha. Dá para reabrir quando quiser.
          </span>
          <button type="button" className="perigo" onClick={() => void fazer(() => encerrar({ campanhaId }))}>Encerrar</button>
        </div>
      )}

      {encerrada && (
        <button type="button" className="mais-opcoes" aria-expanded={aberto === 'apagar'} onClick={() => abrir('apagar')}>
          Apagar de vez
        </button>
      )}
      {aberto === 'apagar' && (
        <div className="confirmar">
          <strong>Apagar {nome}?</strong>
          <span>
            Mapas, desenhos e documentos somem para todos, e não dá para desfazer. As fichas ficam com os donos,
            com tudo o que já usam.
          </span>
          <label className="campo">
            Para confirmar, escreva o nome da campanha
            <input value={digitado} autoComplete="off" onChange={(e) => setDigitado(e.target.value)} />
          </label>
          <button
            type="button"
            className="perigo cheio"
            disabled={!mesmoNome}
            onClick={() => void tentar(async () => {
              await apagar({ campanhaId })
              irPara('/')
            })}
          >
            Apagar de vez
          </button>
        </div>
      )}
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </section>
  )
}

export default CuidarDaCampanha
