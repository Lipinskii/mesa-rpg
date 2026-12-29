import { useEffect, useRef, useState } from 'react'
import { useMutation } from 'convex/react'
import { ConvexError } from 'convex/values'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { mensagemDeErro } from '../../erros'
import { abrirArquivo, compactar } from './preparar'
import type { Aberto } from './preparar'

type Escolhido = { arquivo: Aberto; pagina: number; tela: HTMLCanvasElement }

/** Os avisos que esta tela mesma escreve passam direto; o resto vira a mensagem comum. */
const explicar = (erro: unknown) =>
  erro instanceof ConvexError || !(erro instanceof Error) || erro.name !== 'Error' || erro instanceof TypeError
    ? mensagemDeErro(erro)
    : erro.message

function EnviarMapa({ campanhaId, aoEnviar }: {
  campanhaId: Id<'campanhas'>
  aoEnviar: (mapaId: Id<'mapas'>) => void
}) {
  const pedirEnvio = useMutation(api.mapas.pedirEnvio)
  const salvar = useMutation(api.mapas.salvar)
  const [escolhido, setEscolhido] = useState<Escolhido | null>(null)
  const [nome, setNome] = useState('')
  const [fazendo, setFazendo] = useState('')
  const [erro, setErro] = useState('')
  const previa = useRef<HTMLDivElement>(null)
  const tela = escolhido?.tela

  useEffect(() => {
    if (tela) previa.current?.replaceChildren(tela)
  }, [tela])

  async function fazer(oQue: string, trabalho: () => Promise<void>) {
    setErro('')
    setFazendo(oQue)
    try {
      await trabalho()
    } catch (motivo) {
      setErro(explicar(motivo))
    } finally {
      setFazendo('')
    }
  }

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
    if (nome.trim() === '') throw new Error('Dê um nome ao mapa.')
    const { imagem, ...resto } = await compactar(escolhido.tela)
    const resposta = await fetch(await pedirEnvio({ campanhaId }), {
      method: 'POST',
      headers: { 'Content-Type': imagem.type },
      body: imagem,
    })
    if (!resposta.ok) throw new Error('O envio falhou. Confira a internet e tente de novo.')
    const { storageId } = await resposta.json()
    const mapaId = await salvar({ campanhaId, arquivoId: storageId, nome, ...resto })
    if (!mapaId) throw new Error('Este mapa não pôde ser guardado. Tente outra imagem.')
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
