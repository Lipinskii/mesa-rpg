import { useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Doc, Id } from '../../../convex/_generated/dataModel'
import { modificador } from '../../../convex/regras/criaturas'
import { comSinal, lerInteiro } from '../../../convex/regras/textos'
import FichaDaCriatura from '../criaturas/FichaDaCriatura'
import { buscar } from '../criaturas/buscar'
import { useTentar } from './useTentar'
import { lerComSinal } from './lerComSinal'

const VAZIO = { nome: '', pv: '', ca: '', iniciativa: '', quantidade: '1' }

const NA_BUSCA = 6

function NovoInimigo({ combateId, criaturas, aoFechar }: {
  combateId: Id<'combates'>
  criaturas: Doc<'criaturas'>[] | undefined
  aoFechar: () => void
}) {
  const adicionar = useMutation(api.combate.adicionarInimigos)
  const [campos, setCampos] = useState(VAZIO)
  const [busca, setBusca] = useState('')
  const [escolhida, setEscolhida] = useState<Doc<'criaturas'> | null>(null)
  const [juntos, setJuntos] = useState(true)
  const [escondido, setEscondido] = useState(false)
  const [feito, setFeito] = useState('')
  const { erro, setErro, tentar } = useTentar()

  const campo = (chave: keyof typeof VAZIO, nome: string, numero = true) => (
    <label>
      {nome}
      <input
        value={campos[chave]}
        // O teclado de números de alguns celulares não tem o sinal de menos.
        inputMode={numero && chave !== 'iniciativa' ? 'numeric' : 'text'}
        autoComplete="off"
        maxLength={numero ? 5 : 40}
        onChange={(e) => {
          setCampos({ ...campos, [chave]: e.target.value })
          setFeito('')
        }}
      />
    </label>
  )

  async function enviar() {
    const quantidade = lerInteiro(campos.quantidade)
    const pv = lerInteiro(campos.pv)
    const ca = campos.ca.trim() ? lerInteiro(campos.ca) : undefined
    const iniciativa = campos.iniciativa.trim() ? lerComSinal(campos.iniciativa) : undefined
    // O segundo toque de um toque duplo encontra o formulário já vazio.
    if (feito && campos === VAZIO) return
    if (campos.nome.trim() === '') return setErro('Dê um nome ao inimigo.')
    if (Number.isNaN(pv)) return setErro('Diga quantos pontos de vida cada um tem.')
    if ([quantidade, ca, iniciativa].some((n) => Number.isNaN(n))) return setErro('Use só números inteiros.')
    const nome = campos.nome.trim()
    if (await tentar(() => adicionar({ combateId, nome, quantidade, pv, ca, iniciativa, juntos, escondido, criatura: escolhida?.chave }))) {
      setCampos(VAZIO)
      setEscolhida(null)
      setBusca('')
      setFeito(quantidade > 1 ? `${quantidade} × ${nome} no combate.` : `${nome} no combate.`)
    }
  }

  const achadas = busca.trim() && criaturas ? buscar(criaturas, busca) : []
  const varios = lerInteiro(campos.quantidade) > 1
  return (
    <form
      className="novo-inimigo"
      onSubmit={(evento) => {
        evento.preventDefault()
        void enviar()
      }}
    >
      <h2>Adicionar inimigo</h2>
      {escolhida ? (
        <div className="criatura-escolhida">
          <FichaDaCriatura criatura={escolhida} />
          <button
            type="button"
            className="mais-opcoes"
            onClick={() => {
              setEscolhida(null)
              setCampos(VAZIO)
            }}
          >
            Trocar de criatura
          </button>
        </div>
      ) : (
        <div className="escolha-de-criatura">
          <label>
            Procurar na lista de criaturas
            <input
              value={busca}
              autoComplete="off"
              placeholder="Lobo, goblin, esqueleto…"
              onChange={(e) => {
                setBusca(e.target.value)
                setFeito('')
              }}
            />
          </label>
          {achadas.slice(0, NA_BUSCA).map((c) => (
            <button
              key={c._id}
              type="button"
              onClick={() => {
                setEscolhida(c)
                setCampos({ ...campos, nome: c.nome, pv: String(c.pv), ca: String(c.ca) })
              }}
            >
              <strong>{c.nome}</strong>
              <span className="suave">{c.resumo}</span>
            </button>
          ))}
          {achadas.length > NA_BUSCA && (
            <span className="suave">E mais {achadas.length - NA_BUSCA}. Escreva mais um pouco.</span>
          )}
          <span className="suave">
            {busca.trim() && criaturas && achadas.length === 0 ? 'Nada na lista. ' : ''}Ou preencha à mão:
          </span>
        </div>
      )}
      {campo('nome', 'Nome', false)}
      <div className="duas">
        {campo('pv', 'Pontos de vida')}
        {campo('ca', 'CA')}
        {campo('iniciativa', 'Iniciativa (total)')}
        {campo('quantidade', 'Quantos')}
      </div>
      <span className="suave">
        {escolhida
          ? `Na iniciativa, role 1d20 e some ${comSinal(modificador(escolhida.atributos.destreza))}. Pode deixar para depois.`
          : 'Pode deixar a CA e a iniciativa para depois.'}
      </span>
      {varios && (
        <label className="marcar">
          <input type="checkbox" checked={juntos} onChange={(e) => setJuntos(e.target.checked)} />
          Agem todos juntos, no mesmo turno
        </label>
      )}
      <label className="marcar">
        <input type="checkbox" checked={escondido} onChange={(e) => setEscondido(e.target.checked)} />
        Escondido dos jogadores
      </label>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <span role="status">{feito}</span>
      <div className="duas">
        <button type="button" className="discreto" onClick={aoFechar}>Fechar</button>
        <button type="submit">Adicionar</button>
      </div>
    </form>
  )
}

export default NovoInimigo
