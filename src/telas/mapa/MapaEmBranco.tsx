import { useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { folhaComGrid } from './preparar'
import { useEnvio } from './useEnvio'

const MENOR = 5
const MAIOR = 60

/** Uma folha só com o grid, para riscar na hora. */
function MapaEmBranco({ campanhaId, aoCriar }: {
  campanhaId: Id<'campanhas'>
  aoCriar: (mapaId: Id<'mapas'>) => void
}) {
  const mudar = useMutation(api.mapas.mudar)
  const { fazendo, erro, setErro, fazer, enviar } = useEnvio(campanhaId)
  const [aberto, setAberto] = useState(false)
  const [nome, setNome] = useState('Mapa em branco')
  const [largura, setLargura] = useState('24')
  const [altura, setAltura] = useState('14')

  const criar = () => fazer('Criando o mapa…', async () => {
    const [colunas, linhas] = [largura, altura].map((t) => (/^\d+$/.test(t.trim()) ? Number(t) : 0))
    if ([colunas, linhas].some((n) => n < MENOR || n > MAIOR)) {
      throw new Error(`A largura e a altura vão de ${MENOR} a ${MAIOR} quadrados.`)
    }
    const { mapaId, ...medidas } = await enviar(folhaComGrid(colunas, linhas), nome)
    await mudar({ mapaId, nome, grade: { lado: medidas.largura / colunas, x: 0, y: 0 } })
    setAberto(false)
    aoCriar(mapaId)
  })

  if (!aberto) {
    return <button type="button" className="discreto" onClick={() => setAberto(true)}>Criar um mapa em branco</button>
  }
  return (
    <form className="cartao" onSubmit={(e) => { e.preventDefault(); void criar() }}>
      <h2>Mapa em branco</h2>
      <label className="campo">
        Nome do mapa
        <input value={nome} maxLength={60} onChange={(e) => setNome(e.target.value)} />
      </label>
      <div className="lado-a-lado">
        <label className="campo">
          Largura, em quadrados
          <input inputMode="numeric" value={largura} onChange={(e) => setLargura(e.target.value)} />
        </label>
        <label className="campo">
          Altura, em quadrados
          <input inputMode="numeric" value={altura} onChange={(e) => setAltura(e.target.value)} />
        </label>
      </div>
      <button type="submit" disabled={!!fazendo}>Criar e desenhar</button>
      <button type="button" className="discreto" disabled={!!fazendo} onClick={() => { setAberto(false); setErro('') }}>Cancelar</button>
      <span role="status">{fazendo}</span>
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </form>
  )
}

export default MapaEmBranco
