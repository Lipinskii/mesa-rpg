import { useState } from 'react'
import { useQuery } from 'convex/react'
import { Link } from 'react-router'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { comQuem } from '../../../convex/regras/documentos'
import { juntar } from '../../../convex/regras/textos'
import Entregar from './Entregar'

function DoMestre({ campanhaId }: { campanhaId: Id<'campanhas'> }) {
  const documentos = useQuery(api.documentos.doMestre, { campanhaId })
  const pessoas = useQuery(api.documentos.pessoas, { campanhaId })
  const [aberto, setAberto] = useState<string | null>(null)
  if (!documentos || !pessoas) return <p>Carregando…</p>
  return (
    <>
      <h1>Documentos</h1>
      <Link to={`/campanha/${campanhaId}/documentos/novo`} className="botao">Novo documento</Link>
      {documentos.length === 0 && (
        <p>Cartas, pistas e imagens para os jogadores. O que você criar fica guardado, e ninguém vê até você entregar.</p>
      )}
      {documentos.map((d) => {
        const tem = [
          d.temTexto && 'Texto',
          d.imagens > 0 && (d.imagens === 1 ? '1 imagem' : `${d.imagens} imagens`),
          d.pdfs > 0 && (d.pdfs === 1 ? '1 PDF' : `${d.pdfs} PDFs`),
        ].filter((t) => t !== false)
        return (
          <section key={d._id} className="cartao documento">
            <div>
              <Link to={`/campanha/${campanhaId}/documentos/${d._id}`}><strong>{d.titulo}</strong></Link>
              <span className="suave">{[juntar(tem) || 'Vazio', comQuem(pessoas, d.com)].join('. ')}</span>
            </div>
            <button
              type="button"
              className="discreto"
              aria-expanded={aberto === d._id}
              onClick={() => setAberto(aberto === d._id ? null : d._id)}
            >
              {aberto === d._id ? 'Fechar' : 'Entregar'}
            </button>
            {aberto === d._id && <Entregar documentoId={d._id} pessoas={pessoas} com={d.com} mestre />}
          </section>
        )
      })}
    </>
  )
}

export default DoMestre
