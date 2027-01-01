import { useEffect, useState } from 'react'
import { useMutation } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { useNavigate } from 'react-router'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { ANEXOS_POR_DOCUMENTO, BYTES_DO_PDF, TEXTO_MAXIMO, TITULO_MAXIMO } from '../../../convex/regras/documentos'
import { nomeDoPdf } from './nomes'
import { abrirArquivo, compactar, ehPdf } from '../mapa/preparar'
import { subir, useFazer } from '../mapa/useEnvio'

type Nova = {
  chave: string
  nome: string
  previa: string // um desenho pequeno, para a lista
  arquivo: Blob
  largura: number
  altura: number
  paginas?: number // só nos PDFs
}

async function preparar(arquivo: File): Promise<Nova> {
  const pdf = ehPdf(arquivo)
  if (pdf && arquivo.size > BYTES_DO_PDF) {
    throw new Error(`O PDF "${arquivo.name}" passa de 5 MB. Diminua o arquivo ou envie as páginas como imagem.`)
  }
  const aberto = await abrirArquivo(arquivo)
  const { imagem, miniatura, largura, altura } = await compactar(await aberto.desenhar(1))
  const paginas = aberto.paginas
  aberto.fechar()
  const comum = { chave: crypto.randomUUID(), nome: arquivo.name, previa: miniatura, largura, altura }
  // O PDF vai como é, para o texto continuar nítido.
  return pdf
    ? { ...comum, arquivo: new Blob([arquivo], { type: 'application/pdf' }), paginas }
    : { ...comum, arquivo: imagem }
}

/** O texto de um documento novo sobrevive a uma saída sem querer, até fechar a aba. */
const rascunho = {
  ler: (chave: string): { titulo: string; texto: string } | null => {
    try { return JSON.parse(sessionStorage.getItem(chave) ?? 'null') } catch { return null }
  },
  guardar: (chave: string, valor: { titulo: string; texto: string } | null) => {
    try {
      if (valor && (valor.titulo || valor.texto)) sessionStorage.setItem(chave, JSON.stringify(valor))
      else sessionStorage.removeItem(chave)
    } catch { /* sem espaço para guardar, só perde o rascunho */ }
  },
}

/** Cria um documento ou muda um que já existe. Nada é enviado antes de "Salvar". */
function Editor({ campanhaId, documento, aoFechar }: {
  campanhaId: Id<'campanhas'>
  documento?: FunctionReturnType<typeof api.documentos.ver>
  aoFechar?: () => void
}) {
  const criar = useMutation(api.documentos.criar)
  const mudar = useMutation(api.documentos.mudar)
  const pedirEnvio = useMutation(api.documentos.pedirEnvio)
  const anexar = useMutation(api.documentos.anexar)
  const desanexar = useMutation(api.documentos.desanexar)
  const irPara = useNavigate()
  const { fazendo, erro, fazer } = useFazer()
  // Se um envio falhar, "Salvar" de novo continua no mesmo documento.
  const [documentoId, setDocumentoId] = useState(documento?._id)
  const chave = `documento-novo-${campanhaId}`
  const [inicial] = useState(() => documento ?? rascunho.ler(chave))
  const [titulo, setTitulo] = useState(inicial?.titulo ?? '')
  const [texto, setTexto] = useState(inicial?.texto ?? '')
  const [tiradas, setTiradas] = useState<Id<'anexos'>[]>([])
  const [novas, setNovas] = useState<Nova[]>([])
  const antigas = (documento?.anexos ?? []).filter((i) => !tiradas.includes(i._id))
  const cabem = ANEXOS_POR_DOCUMENTO - antigas.length - novas.length
  const mudou = titulo !== (documento?.titulo ?? '') || texto !== (documento?.texto ?? '') || tiradas.length > 0 || novas.length > 0

  const novo = !documentoId
  useEffect(() => {
    if (novo) rascunho.guardar(chave, { titulo, texto })
  }, [novo, chave, titulo, texto])

  useEffect(() => {
    if (!mudou) return
    const segurar = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', segurar)
    return () => window.removeEventListener('beforeunload', segurar)
  }, [mudou])

  const escolher = (arquivos: File[]) => fazer('Preparando os arquivos…', async () => {
    for (const arquivo of arquivos.slice(0, cabem)) {
      const nova = await preparar(arquivo)
      setNovas((v) => [...v, nova])
    }
    if (arquivos.length > cabem) {
      throw new Error(`Cada documento leva até ${ANEXOS_POR_DOCUMENTO} arquivos. Os que passaram disso ficaram de fora.`)
    }
  })

  const salvar = () => fazer('Salvando…', async () => {
    if (titulo.trim() === '') throw new Error('Dê um título ao documento.')
    let id = documentoId
    if (id) await mudar({ documentoId: id, titulo, texto })
    else {
      id = await criar({ campanhaId, titulo, texto })
      setDocumentoId(id)
      rascunho.guardar(chave, null)
    }
    for (const anexoId of tiradas) await desanexar({ anexoId })
    for (const nova of novas) {
      const { arquivo, nome, largura, altura, paginas } = nova
      const arquivoId = await subir(await pedirEnvio({ documentoId: id }), arquivo) as Id<'_storage'>
      if (!(await anexar({ documentoId: id, arquivoId, largura, altura, paginas, nome }))) {
        throw new Error(`O arquivo "${nome}" não pôde ser guardado. Tire ou troque e salve de novo.`)
      }
      setNovas((v) => v.filter((n) => n !== nova))
    }
    if (aoFechar) aoFechar()
    else irPara(`/campanha/${campanhaId}/documentos/${id}`, { replace: true })
  })

  function cancelar() {
    if (mudou && !window.confirm('Sair sem salvar as mudanças?')) return
    if (novo) rascunho.guardar(chave, null)
    if (aoFechar) aoFechar()
    else irPara(`/campanha/${campanhaId}/documentos`)
  }

  return (
    <>
      <h1>{documento ? 'Editar documento' : 'Novo documento'}</h1>
      <form className="editor-de-documento" onSubmit={(e) => { e.preventDefault(); void salvar() }}>
        <label className="campo">
          Título
          <input value={titulo} maxLength={TITULO_MAXIMO} onChange={(e) => setTitulo(e.target.value)} />
        </label>
        <p className="suave dica">Quem receber vê este título na lista.</p>
        <label className="campo">
          Texto
          <textarea rows={8} value={texto} maxLength={TEXTO_MAXIMO} onChange={(e) => setTexto(e.target.value)} />
        </label>
        <ul className="imagens-do-documento">
          {antigas.map((i, n) => (
            <li key={i._id}>
              {i.paginas === null
                ? <img src={i.url ?? ''} alt={`Imagem ${n + 1}`} />
                : <span className="pdf-guardado">{i.nome ?? 'PDF'}</span>}
              <button type="button" className="discreto" disabled={!!fazendo} onClick={() => setTiradas([...tiradas, i._id])}>Tirar</button>
            </li>
          ))}
          {novas.map((n) => (
            <li key={n.chave}>
              <img src={n.previa} alt={n.nome} />
              {n.paginas && <span className="suave">{nomeDoPdf(n.paginas)}</span>}
              <button type="button" className="discreto" disabled={!!fazendo} onClick={() => setNovas(novas.filter((o) => o !== n))}>Tirar</button>
            </li>
          ))}
        </ul>
        {cabem > 0 && (
          <label className={fazendo ? 'botao ocupado' : 'botao'}>
            Adicionar imagens ou PDFs
            <input
              type="file"
              className="so-leitor"
              accept="image/*,application/pdf,.pdf"
              multiple
              disabled={!!fazendo}
              onChange={(e) => {
                const arquivos = [...(e.target.files ?? [])]
                e.target.value = ''
                if (arquivos.length > 0) void escolher(arquivos)
              }}
            />
          </label>
        )}
        <span role="status">{fazendo}</span>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <button type="submit" disabled={!!fazendo}>Salvar</button>
        <button type="button" className="discreto" disabled={!!fazendo} onClick={cancelar}>Cancelar</button>
        {!documento && <p className="suave dica">Depois de salvar, você escolhe quem recebe.</p>}
      </form>
    </>
  )
}

export default Editor
