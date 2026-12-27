import { useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Doc } from '../../../convex/_generated/dataModel'
import { MAXIMO_DE_EXAUSTAO, efeitosDaExaustao } from '../../../convex/regras/exaustao'
import { mensagemDeErro } from '../../erros'

/** O − e o + da exaustão, com o que cada nível causa. */
export function ContadorDeExaustao({ personagem }: { personagem: Doc<'personagens'> }) {
  const mudar = useMutation(api.descansos.mudarExaustao)
  const [erro, setErro] = useState('')
  const nivel = personagem.exaustao ?? 0

  async function aoMudar(quantos: 1 | -1) {
    setErro('')
    try {
      await mudar({ personagemId: personagem._id, quantos })
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
    }
  }

  return (
    <>
      <div className="contador">
        Nível de exaustão
        <span>
          <button
            type="button"
            aria-label="Tirar 1 nível de exaustão"
            disabled={nivel === 0}
            onClick={() => aoMudar(-1)}
          >
            −
          </button>
          <output>{nivel} de {MAXIMO_DE_EXAUSTAO}</output>
          <button
            type="button"
            aria-label="Sofrer 1 nível de exaustão"
            disabled={nivel === MAXIMO_DE_EXAUSTAO}
            onClick={() => aoMudar(1)}
          >
            +
          </button>
        </span>
      </div>
      {nivel > 0 && (
        <ul className="efeitos">
          {efeitosDaExaustao(nivel).map((efeito) => <li key={efeito}>{efeito}</li>)}
        </ul>
      )}
      {erro && <strong role="alert">{erro}</strong>}
    </>
  )
}

/** A linha da exaustão, junto da vida. */
function Exaustao({ personagem }: { personagem: Doc<'personagens'> }) {
  const [aberta, setAberta] = useState(false)
  const nivel = personagem.exaustao ?? 0
  return (
    <>
      <button
        type="button"
        className={nivel > 0 ? 'discreto-texto aviso' : 'discreto-texto'}
        aria-expanded={aberta}
        onClick={() => setAberta(!aberta)}
      >
        Exaustão: {nivel === 0 ? 'nenhuma' : `nível ${nivel}${nivel === MAXIMO_DE_EXAUSTAO ? ', morte' : ''}`}
      </button>
      {aberta && (
        <div className="caixa">
          <p>
            Cansaço extremo, por fome, frio, marcha forçada ou magia. Cada nível soma o seu efeito
            aos anteriores.
          </p>
          <ContadorDeExaustao personagem={personagem} />
          <p>
            <strong>
              O descanso longo tira 1 nível de quem comeu e bebeu. O app já muda o deslocamento e o
              máximo de PV; as desvantagens ficam com você.
            </strong>
          </p>
        </div>
      )}
    </>
  )
}

export default Exaustao
