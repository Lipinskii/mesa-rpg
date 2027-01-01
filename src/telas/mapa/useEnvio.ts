import { useState } from 'react'
import { useMutation } from 'convex/react'
import { ConvexError } from 'convex/values'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { mensagemDeErro } from '../../erros'
import { compactar } from './preparar'

/** Os avisos que estas telas mesmas escrevem passam direto; o resto vira a mensagem comum. */
const explicar = (erro: unknown) =>
  erro instanceof ConvexError || !(erro instanceof Error) || erro.name !== 'Error' || erro instanceof TypeError
    ? mensagemDeErro(erro)
    : erro.message

/** Guarda uma imagem como mapa da campanha, e conta o que está fazendo. */
export function useEnvio(campanhaId: Id<'campanhas'>) {
  const pedirEnvio = useMutation(api.mapas.pedirEnvio)
  const salvar = useMutation(api.mapas.salvar)
  const [fazendo, setFazendo] = useState('')
  const [erro, setErro] = useState('')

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

  async function enviar(tela: HTMLCanvasElement, nome: string) {
    if (nome.trim() === '') throw new Error('Dê um nome ao mapa.')
    const { imagem, ...resto } = await compactar(tela)
    const resposta = await fetch(await pedirEnvio({ campanhaId }), {
      method: 'POST',
      headers: { 'Content-Type': imagem.type },
      body: imagem,
    })
    if (!resposta.ok) throw new Error('O envio falhou. Confira a internet e tente de novo.')
    const { storageId } = await resposta.json()
    const mapaId = await salvar({ campanhaId, arquivoId: storageId, nome, ...resto })
    if (!mapaId) throw new Error('Este mapa não pôde ser guardado. Tente outra imagem.')
    return { mapaId, largura: resto.largura, altura: resto.altura }
  }

  return { fazendo, erro, setErro, fazer, enviar }
}
