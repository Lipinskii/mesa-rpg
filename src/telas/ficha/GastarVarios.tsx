import { useState } from 'react'
import { lerInteiro } from '../../../convex/regras/textos'

/** Para reservas grandes, como a cura do paladino: gastar vários pontos de uma vez. */
function GastarVarios(props: { resta: number; aoGastar: (quantos: number) => Promise<boolean> }) {
  const [texto, setTexto] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const quantos = lerInteiro(texto)
  const vale = quantos >= 1 && quantos <= props.resta

  async function gastar(evento: React.SubmitEvent) {
    evento.preventDefault()
    if (!vale) return
    setOcupado(true)
    if (await props.aoGastar(quantos)) setTexto('')
    setOcupado(false)
  }

  return (
    <form className="gastar-varios" onSubmit={gastar} noValidate>
      <label>
        Gastar vários
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={3}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
      </label>
      <button disabled={!vale || ocupado}>Gastar</button>
      {texto.trim() !== '' && !vale && <p>Use um número de 1 a {props.resta}.</p>}
    </form>
  )
}

export default GastarVarios
