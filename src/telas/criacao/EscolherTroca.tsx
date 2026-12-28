import { useState } from 'react'
import type { Catalogo, EscolhaPronta } from '../../../convex/regras/ficha'
import EscolherMagias from './EscolherMagias'
import { Bloco, Cartao, Chip } from './pecas'

/** Ao subir de nível, trocar uma magia ou invocação por outra. Não é obrigatório. */
function EscolherTroca(props: {
  escolha: EscolhaPronta
  resposta: string[]
  catalogo: Catalogo
  ritual?: boolean
  aoEscolher: (resposta: string[]) => void
}) {
  const { escolha, resposta, aoEscolher } = props
  const [aberta, setAberta] = useState(resposta.length > 0)
  const [sai, entra] = resposta
  const ehMagia = escolha.grupo === 'magias'
  const saem = escolha.saem ?? []
  const nomeDoQueSai = saem.find((o) => o.chave === sai)?.nome

  if (!aberta) {
    return (
      <Bloco titulo={escolha.titulo}>
        <p className="suave">
          {ehMagia
            ? 'Neste nível, você pode esquecer uma magia da classe e aprender outra no lugar.'
            : 'Neste nível, você pode trocar uma invocação que já tem por outra.'}
        </p>
        <button type="button" className="contorno" onClick={() => setAberta(true)}>
          {ehMagia ? 'Trocar uma magia' : 'Trocar uma invocação'}
        </button>
      </Bloco>
    )
  }
  return (
    <>
      <Bloco titulo={escolha.titulo}>
        <p>Qual sai?</p>
        <div className="chips">
          {saem.map((o) => (
            <Chip
              key={o.chave}
              nome={o.nome}
              ativo={o.chave === sai}
              aoTocar={() => aoEscolher(o.chave === sai ? [] : entra ? [o.chave, entra] : [o.chave])}
            />
          ))}
        </div>
        <button
          type="button"
          className="neutro"
          onClick={() => {
            aoEscolher([])
            setAberta(false)
          }}
        >
          Não trocar
        </button>
      </Bloco>
      {sai &&
        (ehMagia ? (
          <EscolherMagias
            ritual={props.ritual}
            titulo={`No lugar de ${nomeDoQueSai}`}
            quantas={1}
            marcadas={entra ? [entra] : []}
            opcoes={escolha.opcoes}
            catalogo={props.catalogo}
            aoMudar={([nova]) => aoEscolher(nova ? [sai, nova] : [sai])}
          />
        ) : (
          <Bloco titulo={`No lugar de ${nomeDoQueSai}`} nota={entra ? '1 de 1' : '0 de 1'} notaOk={!!entra}>
            <div className="opcoes">
              {escolha.opcoes.filter((o) => !o.jaTem).map((o) => (
                <Cartao
                  key={o.chave}
                  nome={o.nome}
                  detalhe={o.resumo}
                  ativo={o.chave === entra}
                  aoTocar={() => aoEscolher(o.chave === entra ? [sai] : [sai, o.chave])}
                />
              ))}
            </div>
          </Bloco>
        ))}
    </>
  )
}

export default EscolherTroca
