import { useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { CONVOCAM } from '../../../convex/regras/companheiros'
import { textoDoDeslocamento } from '../../../convex/regras/criaturas'
import FichaDaCriatura from '../criaturas/FichaDaCriatura'
import { buscar } from '../criaturas/buscar'
import { useTentar } from '../combate/useTentar'
import { Linha } from '../ficha/Linha'
import type { DadosDosCompanheiros } from './UmCompanheiro'

export type Oferta = DadosDosCompanheiros['ofertas'][number]
const POR_VEZ = 25

const nomeDa = (o: Oferta) =>
  ({
    patrulha: 'Companheiro de patrulha',
    familiar: 'Familiar',
    montaria: 'Montaria',
    convocado: `Conjurar ${CONVOCAM[o.magia ?? '']?.nome ?? ''}`,
    mestre: 'Dar uma criatura, como mestre',
  })[o.fonte]

const TEXTOS = {
  patrulha: 'Um animal até médio, de desafio até 1/4. Ele age na sua vez, e as ordens gastam a sua ação.',
  familiar: 'Um espírito em forma de animal pequeno. Ele tem vez própria no combate e não ataca.',
  montaria: 'Um espírito leal. Com você montado, ela age na sua vez.',
  convocado: 'Obedecem a você e têm vez própria no combate. Somem quando a concentração acaba.',
  mestre: 'Qualquer animal ou monstro, como um cão que o grupo adotou. Tem vez própria, e o jogador decide por ele.',
}

const chaveDa = (o: Oferta) => `${o.fonte}:${o.magia ?? ''}`

/** Escolher de onde ele vem, qual é e como se chama. */
function AdicionarCompanheiro(props: {
  personagemId: Id<'personagens'>
  ofertas: Oferta[]
  /** Quem será trocado, pelo que ele é. */
  atuais: { fonte: Oferta['fonte']; nome: string }[]
  aoFechar: () => void
}) {
  const { personagemId, ofertas, atuais, aoFechar } = props
  const [escolhida, setEscolhida] = useState(ofertas.length === 1 ? chaveDa(ofertas[0]) : '')
  const oferta = ofertas.find((o) => chaveDa(o) === escolhida)
  const antigo = oferta && ['patrulha', 'familiar', 'montaria'].includes(oferta.fonte)
    ? atuais.find((c) => c.fonte === oferta.fonte)
    : undefined

  return (
    <div className="adicionar">
      <div className="topo-fixo">
        <div>
          <strong>{oferta ? nomeDa(oferta) : 'Novo companheiro'}</strong>
          <button type="button" onClick={aoFechar}>Fechar</button>
        </div>
      </div>
      {ofertas.length > 1 && (
        <label>
          De onde ele vem
          <select value={escolhida} onChange={(e) => setEscolhida(e.target.value)}>
            <option value="">Escolha</option>
            {ofertas.map((o) => <option key={chaveDa(o)} value={chaveDa(o)}>{nomeDa(o)}</option>)}
          </select>
        </label>
      )}
      {oferta && <p className="suave">{TEXTOS[oferta.fonte]}</p>}
      {antigo && <p className="aviso">{antigo.nome} sai da ficha, e o novo entra no lugar.</p>}
      {oferta?.espera && <p className="aviso">{oferta.espera}</p>}
      {oferta && !oferta.espera && (
        <Escolher key={escolhida} personagemId={personagemId} oferta={oferta} aoFechar={aoFechar} />
      )}
    </div>
  )
}

function Escolher(props: { personagemId: Id<'personagens'>; oferta: Oferta; aoFechar: () => void }) {
  const { personagemId, oferta: { fonte, magia }, aoFechar } = props
  const todas = useQuery(api.companheiros.paraEscolher, { personagemId, fonte, magia })
  const adicionar = useMutation(api.companheiros.adicionar)
  const { erro, setErro, tentar } = useTentar()
  const [busca, setBusca] = useState('')
  const [quantas, setQuantas] = useState(POR_VEZ)
  const [aberta, setAberta] = useState('')
  const [nome, setNome] = useState('')
  const [quantos, setQuantos] = useState(1)

  if (!todas) return <p>Carregando…</p>
  const achadas = buscar(todas, busca)
  return (
    <>
      <label>
        Procurar
        <input value={busca} autoComplete="off" onChange={(e) => { setBusca(e.target.value); setQuantas(POR_VEZ) }} />
      </label>
      {achadas.length === 0 && (
        <p className="suave">
          {todas.length === 0 ? 'Nenhuma criatura do catálogo serve. Peça ao mestre para criar uma.' : 'Nenhuma com esse nome.'}
        </p>
      )}
      {achadas.slice(0, quantas).map((c) => (
        <Linha
          key={c._id}
          nome={c.nome}
          detalhe={`${c.pv} PV, CA ${c.ca}, ${textoDoDeslocamento(c.deslocamento)}${
            c.ate > 1 ? `. Até ${c.normal}${c.ate > c.normal ? `, ou ${c.ate} com um espaço maior` : ''}` : ''}`}
          aberta={aberta === c._id}
          aoTocar={() => {
            setAberta(aberta === c._id ? '' : c._id)
            setNome(c.nome.slice(0, 30))
            setQuantos(c.normal)
            setErro('')
          }}
        >
          {c.ate > 1 && (
            <div className="contador">
              Quantos
              <span>
                <button type="button" aria-label="Menos um" disabled={quantos <= 1} onClick={() => setQuantos(quantos - 1)}>−</button>
                <output>{quantos}</output>
                <button type="button" aria-label="Mais um" disabled={quantos >= c.ate} onClick={() => setQuantos(quantos + 1)}>+</button>
              </span>
            </div>
          )}
          <label>
            {quantos > 1 ? 'Nome, com um número para cada' : 'Nome'}
            <input value={nome} maxLength={30} autoComplete="off" onChange={(e) => setNome(e.target.value)} />
          </label>
          <button
            type="button"
            onClick={async () => {
              if (await tentar(() => adicionar({ personagemId, fonte, magia, criatura: c.chave, nome, quantos }))) aoFechar()
            }}
          >
            {quantos > 1 ? `Trazer os ${quantos}` : 'Escolher'}
          </button>
          {erro && <p role="alert"><strong>{erro}</strong></p>}
          <FichaDaCriatura criatura={c} />
        </Linha>
      ))}
      {achadas.length > quantas && (
        <button type="button" className="discreto" onClick={() => setQuantas(quantas + POR_VEZ)}>
          Mostrar mais ({achadas.length - quantas})
        </button>
      )}
    </>
  )
}

export default AdicionarCompanheiro
