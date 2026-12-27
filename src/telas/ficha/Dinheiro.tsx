import { useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Doc, Id } from '../../../convex/_generated/dataModel'
import type { numerosDaMesa } from '../../../convex/regras/mesa'
import { MOEDAS, calcularTroca, minimoParaTrocar } from '../../../convex/regras/moedas'
import type { Moeda } from '../../../convex/regras/moedas'
import { emNumero, emQuilos, juntar, lerInteiro } from '../../../convex/regras/textos'
import { mensagemDeErro } from '../../erros'
import { Ajustes } from './Ajustes'
import { Grupo } from './Linha'

/** Por qual moeda a pessoa mais costuma querer trocar. */
const TROCA_COMUM: Record<Moeda, Moeda> = {
  platina: 'ouro',
  ouro: 'prata',
  electro: 'ouro',
  prata: 'ouro',
  cobre: 'prata',
}

export function Dinheiro(props: {
  personagemId: Id<'personagens'>
  moedas: Doc<'personagens'>['dinheiro']
}) {
  const mudar = useMutation(api.mochila.mudarDinheiro)
  const trocar = useMutation(api.mochila.trocarMoedas)
  const [aberta, setAberta] = useState<Moeda | ''>('')
  const [para, setPara] = useState<Moeda>('ouro')
  const [quantidade, setQuantidade] = useState('')
  const [erro, setErro] = useState('')
  const moeda = MOEDAS.find((m) => m.chave === aberta)
  const tem = (chave: Moeda) => props.moedas?.[chave] ?? 0
  const total = MOEDAS.reduce((soma, m) => soma + tem(m.chave) * m.cobres, 0) / 100

  const quantas = lerInteiro(quantidade)
  const valida = quantas >= 1
  const troca = moeda && valida ? calcularTroca(moeda.chave, para, quantas) : null

  async function tentar(acao: () => Promise<unknown>) {
    if (!valida) {
      setErro('Digite um número inteiro, maior que zero.')
      return
    }
    setErro('')
    setQuantidade('')
    try {
      await acao()
    } catch (motivo) {
      setQuantidade(String(quantas))
      setErro(mensagemDeErro(motivo))
    }
  }

  const { personagemId } = props
  const mexer = (sinal: 1 | -1) =>
    tentar(() => mudar({ personagemId, moeda: moeda!.chave, diferenca: sinal * quantas }))

  function previa() {
    if (!moeda) return ''
    const sigla = MOEDAS.find((m) => m.chave === para)!.sigla
    if (!troca || troca.recebe === 0) {
      const minimo = minimoParaTrocar(moeda.chave, para)
      return minimo > 1
        ? `São precisas ${minimo} ${moeda.sigla} para 1 ${sigla}.`
        : `Cada ${moeda.sigla} vale ${calcularTroca(moeda.chave, para, 1).recebe} ${sigla}.`
    }
    if (quantas > tem(moeda.chave)) return `Você só tem ${tem(moeda.chave)} ${moeda.sigla}.`
    const sobra = troca.sobra > 0 ? ` Sobram ${troca.sobra} ${moeda.sigla}.` : ''
    return `${troca.usa} ${moeda.sigla} viram ${troca.recebe} ${sigla}.${sobra}`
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
                setPara(TROCA_COMUM[m.chave])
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
            <label htmlFor="quantia">Quantidade</label>
            <div className="quantia">
              <input
                id="quantia"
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
              <button type="button" onClick={() => setQuantidade(String(tem(moeda.chave)))}>
                Todas
              </button>
            </div>
            {erro && <strong role="alert">{erro}</strong>}
            <div className="duas">
              <button type="button" onClick={() => mexer(1)}>Ganhar</button>
              <button type="button" onClick={() => mexer(-1)}>Gastar</button>
            </div>
            <div className="troca">
              <label>
                Trocar por
                <select value={para} onChange={(evento) => setPara(evento.target.value as Moeda)}>
                  {MOEDAS.filter((m) => m.chave !== moeda.chave).map((m) => (
                    <option key={m.chave} value={m.chave}>Peças de {m.chave}</option>
                  ))}
                </select>
              </label>
              <p>{previa()}</p>
              <button
                type="button"
                onClick={() =>
                  tentar(() => trocar({ personagemId, de: moeda.chave, para, quantidade: quantas }))
                }
              >
                Trocar
              </button>
            </div>
          </div>
        )}
      </div>
    </Grupo>
  )
}

export function Peso(props: {
  personagem: Doc<'personagens'>
  peso: ReturnType<typeof numerosDaMesa>['peso']
  forca: number
}) {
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
              Pelas regras, com Força {props.forca} você carrega até {emQuilos(peso.pelasRegras)}.
              {peso.maximo !== peso.pelasRegras && ` Com o ajuste, até ${emQuilos(peso.maximo)}.`} O app
              só informa: nada é bloqueado pelo peso.
            </strong>
          </p>
          <Ajustes personagem={props.personagem} alvo="carga" texto="Ajustar quanto você carrega" />
        </div>
      )}
    </div>
  )
}
