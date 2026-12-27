/** "3 de 4" com − para gastar e + para devolver. */
function Contador(props: {
  nome: string
  resta: number
  total: number
  aoGastar: () => void
  aoDevolver: () => void
}) {
  const { nome, resta, total } = props
  return (
    <div className="contador">
      {nome}
      <span>
        <button
          type="button"
          aria-label={`Gastar 1: ${nome}`}
          disabled={resta === 0}
          onClick={props.aoGastar}
        >
          −
        </button>
        <output>{resta} de {total}</output>
        <button
          type="button"
          aria-label={`Devolver 1: ${nome}`}
          disabled={resta === total}
          onClick={props.aoDevolver}
        >
          +
        </button>
      </span>
    </div>
  )
}

export default Contador
