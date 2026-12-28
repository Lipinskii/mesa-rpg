import { Link, useParams } from 'react-router'

/** O lugar do mapa já existe, para o botão do combate ter para onde ir. */
function Mapa() {
  const { id = '' } = useParams()
  return (
    <>
      <Link to={`/campanha/${id}/combate`}>Voltar para o combate</Link>
      <h1>Mapa</h1>
      <p>O mapa ainda não está pronto. Ele vai aparecer aqui, com as miniaturas do combate.</p>
    </>
  )
}

export default Mapa
