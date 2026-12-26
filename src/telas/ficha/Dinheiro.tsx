import { useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Doc, Id } from '../../../convex/_generated/dataModel'
import type { numerosDaMesa } from '../../../convex/regras/mesa'
import { emNumero, emQuilos, juntar, lerInteiro } from '../../../convex/regras/textos'
import { mensagemDeErro } from '../../erros'
import { Grupo } from './Linha'

const MOEDAS = [
  { chave: 'platina', sigla: 'PL', valor: 10, explica: 'Cada uma vale 10 de ouro.' },
  { chave: 'ouro', sigla: 'PO', valor: 1, explica: 'A moeda mais usada pelos aventureiros.' },
  { chave: 'electro', sigla: 'PE', valor: 0.5, explica: 'Duas valem 1 de ouro. São raras.' },
  { chave: 'prata', sigla: 'PP', valor: 0.1, explica: 'Dez valem 1 de ouro.' },
  { chave: 'cobre', sigla: 'PC', valor: 0.01, explica: 'Cem valem 1 de ouro.' },
] as const

export function Dinheiro(props: {
  personagemId: Id<'personagens'>
  moedas: Doc<'personagens'>['dinheiro']
}) {
  const mudar = useMutation(api.mochila.mudarDinheiro)
  const [aberta, setAberta] = useState('')
  const [quantidade, setQuantidade] = useState('')
  const [erro, setErro] = useState('')
  const moeda = MOEDAS.find((m) => m.chave === aberta)
  const tem = (chave: (typeof MOEDAS)[number]['chave']) => props.moedas?.[chave] ?? 0
  const total = MOEDAS.reduce((soma, m) => soma + tem(m.chave) * m.valor, 0)

  async function mexer(sinal: 1 | -1) {
    const quantas = lerInteiro(quantidade)
    if (!moeda || !Number.isInteger(quantas) || quantas < 1) {
      setErro('Digite um número inteiro, maior que zero.')
      return
    }
    setErro('')
    setQuantidade('')
    try {
      await mudar({
        personagemId: props.personagemId,
        moeda: moeda.chave,
        diferenca: sinal * quantas,
      })
    } catch (motivo) {
      setQuantidade(String(quantas))
      setErro(mensagemDeErro(motivo))
    }
  }

  return (
    <Grupo titulo="Dinheiro" nota={`Vale ${emNumero(Math.round(total * 100) / 100)} PO no total`}>
      <div className="linha-ficha">
        <div className="moedas">
          {MOEDAS.map((m) => (
            <button
              key={m.chave}
              type="button"
              aria-label={`${tem(m.chave)} peças de ${m.chave}`}
              aria-expanded={aberta === m.chave}
              onClick={() => {
                setAberta(aberta === m.chave ? '' : m.chave)
                setQuantidade('')
                setErro('')
              }}
            >
              <strong>{tem(m.chave)}</strong>
              <span className="suave">{m.sigla}</span>
            </button>
          ))}
        </div>
        {moeda && (
          <div className="caixa">
            <p>Peças de {moeda.chave}. {moeda.explica}</p>
            <label>
              Quantidade
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={9}
                value={quantidade}
                onChange={(evento) => {
                  setQuantidade(evento.target.value)
                  setErro('')
                }}
              />
            </label>
            {erro && <strong role="alert">{erro}</strong>}
            <div className="duas">
              <button type="button" onClick={() => mexer(1)}>Ganhar</button>
              <button type="button" onClick={() => mexer(-1)}>Gastar</button>
            </div>
          </div>
        )}
      </div>
    </Grupo>
  )
}

export function Peso(props: { peso: ReturnType<typeof numerosDaMesa>['peso']; forca: number }) {
  const [aberto, setAberto] = useState(false)
  const { peso } = props
  return (
    <div className="linha-ficha">
      <button type="button" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        <span>
          Peso total
          {peso.total > peso.maximo && <span className="aviso">Acima do que você carrega</span>}
        </span>
        <strong>{emQuilos(peso.total)}</strong>
      </button>
      {aberto && (
        <div className="caixa">
          <p>
            Itens: {emQuilos(peso.itens)}. Moedas: {emQuilos(peso.moedas)}.
            {peso.semPeso.length > 0 && ` Sem peso informado: ${juntar(peso.semPeso)}.`}
          </p>
          <p>
            <strong>
              Pelas regras, com Força {props.forca} você carrega até {emQuilos(peso.maximo)}. O app só
              informa: nada é bloqueado pelo peso.
            </strong>
          </p>
        </div>
      )}
    </div>
  )
}
