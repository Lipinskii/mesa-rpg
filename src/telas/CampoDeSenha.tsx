import { useState } from 'react'

type Props = {
  id: string
  rotulo: string
  valor: string
  mudar: (valor: string) => void
  nova?: boolean
  dica?: string
}

function CampoDeSenha({ id, rotulo, valor, mudar, nova, dica }: Props) {
  const [aVista, setAVista] = useState(false)

  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <div className="campo-de-senha">
        <input
          id={id}
          name={id}
          type={aVista ? 'text' : 'password'}
          value={valor}
          onChange={(e) => mudar(e.target.value)}
          autoComplete={nova ? 'new-password' : 'current-password'}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby={dica && `${id}-dica`}
          required
        />
        <button
          type="button"
          className="discreto"
          aria-label={`${aVista ? 'Esconder' : 'Mostrar'}: ${rotulo.toLowerCase()}`}
          onClick={() => setAVista(!aVista)}
        >
          {aVista ? 'Esconder' : 'Mostrar'}
        </button>
      </div>
      {dica && <p id={`${id}-dica`} className="suave dica">{dica}</p>}
    </div>
  )
}

export default CampoDeSenha
