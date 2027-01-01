import { useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import { useTentar } from '../combate/useTentar'
import { Texto } from './pecas'

/** Para quem esqueceu a senha e pediu ajuda. */
function NovaSenha() {
  const sortear = useMutation(api.contas.sortearNovaSenha)
  const { erro, tentar } = useTentar()
  const [usuario, setUsuario] = useState('')
  const [feita, setFeita] = useState<{ usuario: string; senhaProvisoria: string } | null>(null)
  const [copiada, setCopiada] = useState(false)

  async function aoEnviar(evento: React.SubmitEvent) {
    evento.preventDefault()
    const nome = usuario.trim()
    if (!nome || !window.confirm(`Criar uma senha nova para ${nome}? A atual para de funcionar na hora.`)) return
    setFeita(null)
    setCopiada(false)
    await tentar(async () => {
      setFeita(await sortear({ usuario: nome }))
      setUsuario('')
    })
  }
  return (
    <form className="cadastro" onSubmit={aoEnviar}>
      <h2>Alguém esqueceu a senha</h2>
      <p>O app sorteia uma senha provisória. A pessoa entra com ela e escolhe uma nova. Quem usa o Google não tem senha aqui.</p>
      <Texto nome="Usuário" maximo={30} valor={usuario} aoMudar={setUsuario} />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <button disabled={!usuario.trim()}>Criar senha provisória</button>
      {feita && (
        <div role="status" className="peca">
          <p>Senha provisória de {feita.usuario}:</p>
          <strong className="senha-sorteada">{feita.senhaProvisoria}</strong>
          <p className="suave">Anote ou copie agora: ela não aparece de novo.</p>
          <button
            type="button"
            className="discreto"
            onClick={() => void navigator.clipboard.writeText(feita.senhaProvisoria).then(() => setCopiada(true), () => {})}
          >
            {copiada ? 'Copiada' : 'Copiar'}
          </button>
        </div>
      )}
    </form>
  )
}

export default NovaSenha
