import { useEffect, useRef, useState } from 'react'
import { abrirPdf } from '../mapa/preparar'
import type { Aberto } from '../mapa/preparar'
import Visor from '../mapa/Visor'
import { nomeDoPdf } from './nomes'

const LADO = 2200 // nítido com zoom, sem pesar no celular

type Folha = { url: string; largura: number; altura: number }

/** Uma página por vez, com o mesmo zoom das imagens. */
function LeitorDePdf({ url, nome, paginas, medidas }: {
  url: string | null
  nome: string
  paginas: number
  medidas: { largura: number; altura: number }
}) {
  const [pdf, setPdf] = useState<Aberto | null>(null)
  const [pagina, setPagina] = useState(1)
  const [folhas, setFolhas] = useState<Record<number, Folha | undefined>>({})
  const enderecos = useRef<string[]>([])
  const [falhou, setFalhou] = useState(false)

  useEffect(() => {
    if (!url) return
    let saiu = false
    let aberto: Aberto | undefined
    async function abrir(endereco: string) {
      const resposta = await fetch(endereco)
      if (!resposta.ok) throw new Error('O PDF não chegou.')
      aberto = await abrirPdf(await resposta.arrayBuffer(), LADO)
      if (saiu) aberto.fechar()
      else setPdf(aberto)
    }
    abrir(url).catch(() => { if (!saiu) setFalhou(true) })
    return () => {
      saiu = true
      aberto?.fechar()
    }
  }, [url])

  // As páginas já vistas ficam prontas: ir e voltar rápido não desenha de novo.
  const falta = pdf !== null && folhas[pagina] === undefined
  useEffect(() => {
    if (!pdf || !falta) return
    let saiu = false
    async function desenhar(aberto: Aberto) {
      const tela = await aberto.desenhar(pagina)
      const imagem = await new Promise<Blob | null>((ok) => tela.toBlob(ok, 'image/jpeg', 0.9))
      if (saiu) return
      if (!imagem) throw new Error('A página não pôde ser desenhada.')
      const endereco = URL.createObjectURL(imagem)
      enderecos.current.push(endereco)
      setFolhas((v) => ({ ...v, [pagina]: { url: endereco, largura: tela.width, altura: tela.height } }))
    }
    desenhar(pdf).catch(() => { if (!saiu) setFalhou(true) })
    return () => { saiu = true }
  }, [pdf, pagina, falta])

  useEffect(() => {
    const todos = enderecos.current
    return () => { for (const endereco of todos.splice(0)) URL.revokeObjectURL(endereco) }
  }, [])

  const pronta = folhas[pagina]
  const link = url && <a href={url} target="_blank" rel="noreferrer">Abrir o PDF em outra aba</a>
  if (falhou || !url) {
    return <p className="aviso" role="alert">Não foi possível mostrar este PDF aqui. {link}</p>
  }
  const passar = (
    <>
      {paginas > 1 && (
        <div className="paginas paginas-do-pdf">
          <button type="button" className="discreto" disabled={pagina === 1} onClick={() => setPagina(pagina - 1)}>Anterior</button>
          <span aria-label={`Página ${pagina} de ${paginas}`}>{pagina} de {paginas}</span>
          <button type="button" className="discreto" disabled={pagina === paginas} onClick={() => setPagina(pagina + 1)}>Próxima</button>
        </div>
      )}
    </>
  )
  return (
    <section className="leitor-de-pdf" aria-label={nomeDoPdf(paginas)}>
      <Visor
        url={pronta?.url ?? null}
        esperando={!pronta}
        nome={`${nome}, página ${pagina}`}
        medidas={pronta ?? medidas}
        embaixo={passar}
      />
      {link}
    </section>
  )
}

export default LeitorDePdf
