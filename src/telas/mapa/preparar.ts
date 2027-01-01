import { BYTES_MAXIMOS, LADO_MAXIMO } from '../../../convex/regras/mapa'

/** Uma imagem ou um PDF aberto, pronto para desenhar uma página por vez. */
export type Aberto = {
  paginas: number
  desenhar: (pagina: number) => Promise<HTMLCanvasElement>
  fechar: () => void
}

const NAO_ABRIU = 'Não foi possível abrir este arquivo. Envie uma imagem (JPG, PNG ou WebP) ou um PDF.'
const BOM_TAMANHO = 1_200_000

function novaTela(largura: number, altura: number) {
  const tela = document.createElement('canvas')
  tela.width = Math.max(1, Math.round(largura))
  tela.height = Math.max(1, Math.round(altura))
  const pincel = tela.getContext('2d')
  if (!pincel) throw new Error(NAO_ABRIU)
  // O fundo transparente ficaria preto em alguns celulares.
  pincel.fillStyle = '#fff'
  pincel.fillRect(0, 0, tela.width, tela.height)
  return { tela, pincel }
}

function reduzir(imagem: ImageBitmap | HTMLCanvasElement, lado: number) {
  const escala = Math.min(1, lado / Math.max(imagem.width, imagem.height))
  const { tela, pincel } = novaTela(imagem.width * escala, imagem.height * escala)
  pincel.imageSmoothingQuality = 'high'
  pincel.drawImage(imagem, 0, 0, tela.width, tela.height)
  return tela
}

export async function abrirPdf(dados: ArrayBuffer, lado = LADO_MAXIMO): Promise<Aberto> {
  // Só baixa o leitor de PDF quando alguém envia um.
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const { default: leitor } = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = leitor
  const pedido = pdfjs.getDocument({
    data: dados,
    // Alguns PDFs guardam a imagem em formatos que precisam destas peças.
    wasmUrl: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version}/wasm/`,
  })
  const pdf = await pedido.promise
  return {
    paginas: pdf.numPages,
    desenhar: async (pagina) => {
      const folha = await pdf.getPage(pagina)
      const { width, height } = folha.getViewport({ scale: 1 })
      const viewport = folha.getViewport({ scale: lado / Math.max(width, height) })
      const { tela } = novaTela(viewport.width, viewport.height)
      await folha.render({ canvas: tela, viewport }).promise
      return tela
    },
    fechar: () => void pedido.destroy(),
  }
}

export const ehPdf = (arquivo: File) => arquivo.type === 'application/pdf' || /\.pdf$/i.test(arquivo.name)

export async function abrirArquivo(arquivo: File): Promise<Aberto> {
  try {
    if (ehPdf(arquivo)) return await abrirPdf(await arquivo.arrayBuffer())
    const imagem = await createImageBitmap(arquivo)
    return { paginas: 1, desenhar: async () => reduzir(imagem, LADO_MAXIMO), fechar: () => imagem.close() }
  } catch (erro) {
    if (erro instanceof Error && erro.name === 'PasswordException') {
      throw new Error('Este PDF tem senha. Salve uma cópia sem senha e envie de novo.', { cause: erro })
    }
    throw new Error(ehPdf(arquivo) ? 'Este PDF parece estar com problema. Abra no computador, salve de novo e tente outra vez.' : NAO_ABRIU, { cause: erro })
  }
}

/** Em WebP, ou em JPG nos aparelhos que não gravam WebP. */
const gravar = async (tela: HTMLCanvasElement, qualidade: number) => {
  for (const tipo of ['image/webp', 'image/jpeg']) {
    const pronto = await new Promise<Blob | null>((ok) => tela.toBlob(ok, tipo, qualidade))
    if (pronto?.type === tipo) return pronto
  }
  throw new Error('Este navegador não conseguiu preparar a imagem. Tente em outro.')
}

/** Deixa a imagem leve: baixa a qualidade aos poucos e, por último, o tamanho. */
export async function compactar(original: HTMLCanvasElement) {
  let tela = original
  let imagem = await gravar(tela, 0.85)
  for (const qualidade of [0.75, 0.65]) {
    if (imagem.size > BOM_TAMANHO) imagem = await gravar(tela, qualidade)
  }
  while (imagem.size > BYTES_MAXIMOS) {
    tela = reduzir(tela, Math.max(tela.width, tela.height) * 0.75)
    imagem = await gravar(tela, 0.65)
  }
  const pequena = reduzir(original, 160)
  const miniatura = pequena.toDataURL('image/jpeg', 0.6)
  return { imagem, miniatura, largura: tela.width, altura: tela.height }
}

/** Uma folha clara com o grid desenhado, para o mapa em branco. */
export function folhaComGrid(colunas: number, linhas: number) {
  const lado = Math.min(80, Math.floor(LADO_MAXIMO / Math.max(colunas, linhas)))
  const { tela, pincel } = novaTela(colunas * lado, linhas * lado)
  pincel.fillStyle = '#E6DABC'
  pincel.fillRect(0, 0, tela.width, tela.height)
  pincel.fillStyle = '#A8976F'
  const traco = Math.max(1, Math.round(lado / 32))
  for (let c = 0; c <= colunas; c++) pincel.fillRect(c * lado - traco / 2, 0, traco, tela.height)
  for (let l = 0; l <= linhas; l++) pincel.fillRect(0, l * lado - traco / 2, tela.width, traco)
  return tela
}
