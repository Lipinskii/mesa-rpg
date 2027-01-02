import { useState } from 'react'
import { useMutation } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { api } from '../../../convex/_generated/api'
import { NOME_DA_FONTE } from '../../../convex/regras/companheiros'
import { textoDoDeslocamento } from '../../../convex/regras/criaturas'
import { comSinal, lerInteiro } from '../../../convex/regras/textos'
import FichaDaCriatura from '../criaturas/FichaDaCriatura'
import { useTentar } from '../combate/useTentar'
import { Condicoes } from '../ficha/Estado'
import { Linha } from '../ficha/Linha'

export type DadosDosCompanheiros = FunctionReturnType<typeof api.companheiros.daFicha>
export type Companheiro = DadosDosCompanheiros['lista'][number]

/** "CA 16, anda 12 m, ataca com +7" */
function resumo({ criatura, fonte }: Companheiro) {
  if (!criatura) return ''
  const acerto = criatura.acoes.find((a) => a.acerto !== undefined)?.acerto
  return [
    `CA ${criatura.ca}`,
    `anda ${textoDoDeslocamento(criatura.deslocamento)}`,
    acerto !== undefined && fonte !== 'familiar' && `ataca com ${comSinal(acerto)}`,
  ].filter(Boolean).join(', ')
}

/** Uma linha com a vida. Aberta, tem dano, cura e tudo o que ele faz. */
function UmCompanheiro({ companheiro: c, aberto, aoTocar }: {
  companheiro: Companheiro
  aberto: boolean
  aoTocar: () => void
}) {
  const mudarVida = useMutation(api.companheiros.mudarVida)
  const mudarCondicao = useMutation(api.companheiros.mudarCondicao)
  const renomear = useMutation(api.companheiros.renomear)
  const voltar = useMutation(api.companheiros.voltar)
  const tirar = useMutation(api.companheiros.tirar)
  const [quantidade, setQuantidade] = useState('')
  const [nome, setNome] = useState<string | null>(null)
  const { erro, setErro, tentar } = useTentar()
  const companheiroId = c._id

  async function aplicar(acao: 'dano' | 'cura') {
    const quanto = lerInteiro(quantidade)
    if (!(quanto >= 1)) return setErro('Digite quanto, a partir de 1.')
    if (await tentar(() => mudarVida({ companheiroId, acao, quantidade: quanto }), 400)) setQuantidade('')
  }

  const especie = c.criatura && c.criatura.nome !== c.nome ? `${c.criatura.nome}. ` : ''
  return (
    <Linha
      nome={c.nome}
      detalhe={c.fora ? `${especie}Sumiu. Conjure de novo para trazer de volta` : c.fonte === 'convocado' ? undefined : `${especie}${resumo(c)}`}
      direita={c.fora ? undefined : c.pv === 0 ? 'Caído' : `${c.pv} / ${c.pvMaximo}`}
      apagada={c.fora}
      aberta={aberto}
      aoTocar={aoTocar}
    >
      <p><strong>{NOME_DA_FONTE[c.fonte]}</strong></p>
      {c.fora ? (
        <>
          <p>{c.fonte === 'montaria' ? 'Conjure Convocar montaria' : 'Conjure Convocar familiar'}, e ele volta com a vida cheia.</p>
          <button type="button" onClick={() => tentar(() => voltar({ companheiroId }))}>Conjurei: trazer de volta</button>
        </>
      ) : (
        <>
          <label>
            Dano ou cura
            <input inputMode="numeric" autoComplete="off" value={quantidade} onChange={(e) => setQuantidade(e.target.value)} />
          </label>
          <div className="duas">
            <button type="button" onClick={() => aplicar('dano')}>Dano</button>
            <button type="button" onClick={() => aplicar('cura')}>Cura</button>
          </div>
        </>
      )}
      {erro && <p role="alert"><strong>{erro}</strong></p>}
      {!c.fora && (
        <Condicoes
          ativas={c.condicoes}
          aoMudar={(condicao, tem) => mudarCondicao({ companheiroId, condicao, tem })}
        />
      )}
      {c.criatura
        ? <FichaDaCriatura criatura={c.criatura} semVida />
        : <p>Os números desta criatura não estão mais no catálogo. Peça ao mestre.</p>}
      {nome === null ? (
        <button type="button" className="vazado" onClick={() => setNome(c.nome)}>Mudar o nome</button>
      ) : (
        <label>
          Nome
          <span className="nome-do-companheiro">
            <input value={nome} maxLength={30} autoComplete="off" onChange={(e) => setNome(e.target.value)} />
            <button
              type="button"
              onClick={async () => { if (await tentar(() => renomear({ companheiroId, nome }))) setNome(null) }}
            >
              Salvar
            </button>
          </span>
        </label>
      )}
      <button
        type="button"
        className="vazado"
        onClick={() => {
          if (window.confirm(`Tirar ${c.nome} da ficha?`)) void tentar(() => tirar({ companheiroId }))
        }}
      >
        Tirar da ficha
      </button>
    </Linha>
  )
}

export default UmCompanheiro
