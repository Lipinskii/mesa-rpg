import { useEffect, useState } from 'react'
import { useMutation } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { useNavigate } from 'react-router'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { IMAGENS_POR_DOCUMENTO, TEXTO_MAXIMO, TITULO_MAXIMO } from '../../../convex/regras/documentos'
import { abrirArquivo, compactar } from '../mapa/preparar'
import { subir, useFazer } from '../mapa/useEnvio'

type Nova = { chave: string; nome: string; previa: string; pronta: Awaited<ReturnType<typeof compactar>> }

async function preparar(arquivo: File): Promise<Nova> {
  const aberto = await abrirArquivo(arquivo)
  const pronta = await compactar(await aberto.desenhar(1))
  aberto.fechar()
  return { chave: crypto.randomUUID(), nome: arquivo.name, previa: URL.createObjectURL(pronta.imagem), pronta }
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
  // Se o envio de uma imagem falhar, "Salvar" de novo continua no mesmo documento.
  const [documentoId, setDocumentoId] = useState(documento?._id)
  const chave = `documento-novo-${campanhaId}`
  const [inicial] = useState(() => documento ?? rascunho.ler(chave))
  const [titulo, setTitulo] = useState(inicial?.titulo ?? '')
  const [texto, setTexto] = useState(inicial?.texto ?? '')
  const [tiradas, setTiradas] = useState<Id<'anexos'>[]>([])
  const [novas, setNovas] = useState<Nova[]>([])
  const antigas = (documento?.imagens ?? []).filter((i) => !tiradas.includes(i._id))
  const cabem = IMAGENS_POR_DOCUMENTO - antigas.length - novas.length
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

  const escolher = (arquivos: File[]) => fazer('Preparando as imagens…', async () => {
    if (arquivos.some((a) => a.type === 'application/pdf')) throw new Error('Por enquanto, só imagens. Os PDFs vêm na próxima parte.')
    for (const arquivo of arquivos.slice(0, cabem)) {
      const nova = await preparar(arquivo)
      setNovas((v) => [...v, nova])
    }
    if (arquivos.length > cabem) {
      throw new Error(`Cada documento leva até ${IMAGENS_POR_DOCUMENTO} imagens. As que passaram disso ficaram de fora.`)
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
      const { imagem, largura, altura } = nova.pronta
      const arquivoId = await subir(await pedirEnvio({ documentoId: id }), imagem) as Id<'_storage'>
      if (!(await anexar({ documentoId: id, arquivoId, largura, altura }))) {
        throw new Error(`A imagem "${nova.nome}" não pôde ser guardada. Tire ou troque e salve de novo.`)
      }
      URL.revokeObjectURL(nova.previa)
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
              <img src={i.url ?? ''} alt={`Imagem ${n + 1}`} />
              <button type="button" className="discreto" disabled={!!fazendo} onClick={() => setTiradas([...tiradas, i._id])}>Tirar</button>
            </li>
          ))}
          {novas.map((n) => (
            <li key={n.chave}>
              <img src={n.previa} alt={n.nome} />
              <button type="button" className="discreto" disabled={!!fazendo} onClick={() => setNovas(novas.filter((o) => o !== n))}>Tirar</button>
            </li>
          ))}
        </ul>
        {cabem > 0 && (
          <label className={fazendo ? 'botao ocupado' : 'botao'}>
            Adicionar imagens
            <input
              type="file"
              className="so-leitor"
              accept="image/*"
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
