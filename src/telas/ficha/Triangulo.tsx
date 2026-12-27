/** Marca, só para o mestre, o que foi adicionado fora das regras. */
function Triangulo() {
  return (
    <svg className="triangulo" viewBox="0 0 24 24" role="img" aria-label="Fora das regras">
      <path d="M12 3 22 20.5H2Z" />
      <path d="M12 9.5v5M12 17.4v.2" />
    </svg>
  )
}

export default Triangulo
