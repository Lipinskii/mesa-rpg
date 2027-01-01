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

/** Um trabalho por vez, contando o que está fazendo e o que deu errado. */
export function useFazer() {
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

  return { fazendo, erro, setErro, fazer }
}

/** Manda o arquivo para o endereço que o servidor deu e devolve o nome dele lá. */
export async function subir(endereco: string, arquivo: Blob): Promise<string> {
  const resposta = await fetch(endereco, {
    method: 'POST',
    headers: { 'Content-Type': arquivo.type },
    body: arquivo,
  })
  if (!resposta.ok) throw new Error('O envio falhou. Confira a internet e tente de novo.')
  return (await resposta.json()).storageId
}

/** Guarda uma imagem como mapa da campanha. */
export function useEnvio(campanhaId: Id<'campanhas'>) {
  const pedirEnvio = useMutation(api.mapas.pedirEnvio)
  const salvar = useMutation(api.mapas.salvar)
  const { fazendo, erro, setErro, fazer } = useFazer()

  async function enviar(tela: HTMLCanvasElement, nome: string) {
    if (nome.trim() === '') throw new Error('Dê um nome ao mapa.')
    const { imagem, ...resto } = await compactar(tela)
    const arquivoId = await subir(await pedirEnvio({ campanhaId }), imagem) as Id<'_storage'>
    const mapaId = await salvar({ campanhaId, arquivoId, nome, ...resto })
    if (!mapaId) throw new Error('Este mapa não pôde ser guardado. Tente outra imagem.')
    return { mapaId, largura: resto.largura, altura: resto.altura }
  }

  return { fazendo, erro, setErro, fazer, enviar }
}
