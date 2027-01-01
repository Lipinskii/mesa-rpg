import { useEffect, useRef, useState } from 'react'
import type { Id } from '../../../convex/_generated/dataModel'
import { abrirArquivo } from './preparar'
import type { Aberto } from './preparar'
import { useEnvio } from './useEnvio'

type Escolhido = { arquivo: Aberto; pagina: number; tela: HTMLCanvasElement }

function EnviarMapa({ campanhaId, aoEnviar }: {
  campanhaId: Id<'campanhas'>
  aoEnviar: (mapaId: Id<'mapas'>) => void
}) {
  const { fazendo, erro, setErro, fazer, enviar: guardar } = useEnvio(campanhaId)
  const [escolhido, setEscolhido] = useState<Escolhido | null>(null)
  const [nome, setNome] = useState('')
  const previa = useRef<HTMLDivElement>(null)
  const tela = escolhido?.tela

  useEffect(() => {
    if (tela) previa.current?.replaceChildren(tela)
  }, [tela])

  const abrir = (arquivo: File) => fazer('Abrindo o arquivo…', async () => {
    const aberto = await abrirArquivo(arquivo)
    setEscolhido({ arquivo: aberto, pagina: 1, tela: await aberto.desenhar(1) })
    const limpo = arquivo.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim()
    setNome((limpo.charAt(0).toUpperCase() + limpo.slice(1)).slice(0, 60))
  })

  const irPara = (pagina: number) => fazer('Abrindo a página…', async () => {
    if (escolhido) setEscolhido({ ...escolhido, pagina, tela: await escolhido.arquivo.desenhar(pagina) })
  })

  function fechar() {
    escolhido?.arquivo.fechar()
    setEscolhido(null)
    setErro('')
  }

  const enviar = () => fazer('Enviando o mapa…', async () => {
    if (!escolhido) return
    const { mapaId } = await guardar(escolhido.tela, nome)
    fechar()
    aoEnviar(mapaId)
  })

  const paginas = escolhido?.arquivo.paginas ?? 1

  return (
    <section className="cartao enviar-mapa">
      <h2>Enviar um mapa</h2>
      {!escolhido && (
        <label className={fazendo ? 'botao ocupado' : 'botao'}>
          Escolher imagem ou PDF
          <input
            type="file"
            className="so-leitor"
            accept="image/*,application/pdf,.pdf"
            disabled={fazendo !== ''}
            onChange={(e) => {
              const arquivo = e.target.files?.[0]
              e.target.value = ''
              if (arquivo) void abrir(arquivo)
            }}
          />
        </label>
      )}
      {escolhido && (
        <>
          <div ref={previa} className="previa" />
          {paginas > 1 && (
            <div className="paginas">
              <button type="button" className="discreto" disabled={!!fazendo || escolhido.pagina === 1} onClick={() => irPara(escolhido.pagina - 1)}>Anterior</button>
              <span>Página {escolhido.pagina} de {paginas}</span>
              <button type="button" className="discreto" disabled={!!fazendo || escolhido.pagina === paginas} onClick={() => irPara(escolhido.pagina + 1)}>Próxima</button>
            </div>
          )}
          <label className="campo">
            Nome do mapa
            <input value={nome} maxLength={60} onChange={(e) => setNome(e.target.value)} />
          </label>
          <p className="suave dica">Os jogadores veem este nome quando o mapa vai para a mesa.</p>
          <button type="button" disabled={!!fazendo} onClick={enviar}>Enviar</button>
          <button type="button" className="discreto" disabled={!!fazendo} onClick={fechar}>Cancelar</button>
        </>
      )}
      <span role="status">{fazendo}</span>
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </section>
  )
}

export default EnviarMapa
