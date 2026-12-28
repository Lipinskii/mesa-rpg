import { useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Doc } from '../../../convex/_generated/dataModel'
import type { FichaMontada } from '../../../convex/regras/ficha'
import {
  criteriosDaForma,
  custoDaForma,
  motivoDaForma,
  textosDosCriterios,
} from '../../../convex/regras/formas'
import type { Criterios } from '../../../convex/regras/formas'
import { usosNoNivel } from '../../../convex/regras/habilidades'
import type { Catalogo } from '../../../convex/regras/ficha'
import { textoDoDeslocamento } from '../../../convex/regras/criaturas'
import FichaDaCriatura from '../criaturas/FichaDaCriatura'
import { buscar } from '../criaturas/buscar'
import { useTentar } from '../combate/useTentar'
import { Linha } from './Linha'
import { useAnimais } from './useAnimais'

type Animal = Doc<'criaturas'>

function CriteriosDaForma({ criterios }: { criterios: Criterios }) {
  return (
    <ul className="criterios">
      {textosDosCriterios(criterios).map((texto) => <li key={texto}>{texto}</li>)}
    </ul>
  )
}

/** Enquanto está transformado: o que vale agora e como voltar. */
export function NaForma({ personagem, ficha, noCombate }: {
  personagem: Doc<'personagens'>
  ficha: FichaMontada
  /** Aí voltar é uma opção da vez, com a ação bônus. */
  noCombate?: boolean
}) {
  const { noCorpoDe } = useAnimais(personagem)
  const voltar = useMutation(api.formas.voltar)
  const { erro, tentar } = useTentar()
  const [aberta, setAberta] = useState(false)
  const { forma } = personagem
  if (!forma) return null
  const criterios = criteriosDaForma(ficha)
  const maximo = ficha.pv ?? 1
  return (
    <section className="estado-atual">
      <strong>Na forma de {forma.nome}</strong>
      <span>
        O dano sai primeiro do PV do animal. Quando ele acabar, você volta com os seus{' '}
        {Math.min(personagem.pvAtual ?? maximo, maximo)} PV, e o dano que sobrar passa para você.
      </span>
      <span className="suave">
        {criterios?.conjura
          ? 'Você conjura nesta forma, menos as magias com componentes materiais. '
          : 'Nesta forma não dá para conjurar, mas a concentração continua. '}
        {criterios && `Dura até ${criterios.horas} ${criterios.horas === 1 ? 'hora' : 'horas'}. `}
        Inteligência, Sabedoria e Carisma continuam os seus, e as suas perícias também.
      </span>
      {noCorpoDe && (
        <button type="button" className="mais-opcoes" aria-expanded={aberta} onClick={() => setAberta(!aberta)}>
          {aberta ? 'Fechar os números do animal' : 'Ver os números do animal'}
        </button>
      )}
      {aberta && noCorpoDe && <FichaDaCriatura criatura={noCorpoDe} semVida />}
      {noCombate
        ? <span className="suave">Para voltar antes, use a ação bônus na sua vez.</span>
        : (
          <button
            type="button"
            className="contorno"
            onClick={() => tentar(() => voltar({ personagemId: personagem._id }))}
          >
            Voltar à sua forma
          </button>
        )}
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </section>
  )
}

/** Dentro da habilidade, na aba Habilidades: os critérios e a porta para a lista. */
export function ResumoDaForma(props: { criterios: Criterios; quantos: number; aoAbrir: () => void }) {
  return (
    <>
      <CriteriosDaForma criterios={props.criterios} />
      <button type="button" onClick={props.aoAbrir}>
        {props.quantos > 0 ? `Meus animais (${props.quantos})` : 'Escolher animais'}
      </button>
    </>
  )
}

/** A tela dos animais: os já escolhidos, para virar, e a busca para marcar outros. */
function FormaSelvagem(props: {
  personagem: Doc<'personagens'>
  ficha: FichaMontada
  catalogo: Catalogo
  criterios: Criterios
  aoFechar: () => void
}) {
  const { personagem, criterios } = props
  const escolhidos = personagem.formas ?? []
  const [modo, setModo] = useState<'meus' | 'escolher'>(escolhidos.length > 0 ? 'meus' : 'escolher')
  return (
    <div className="adicionar">
      <div className="topo-fixo">
        <div>
          <strong>Forma selvagem</strong>
          <button type="button" onClick={props.aoFechar}>Pronto</button>
        </div>
      </div>
      <CriteriosDaForma criterios={criterios} />
      <div className="modos" role="group" aria-label="O que mostrar">
        <button type="button" aria-pressed={modo === 'meus'} onClick={() => setModo('meus')}>
          Meus animais ({escolhidos.length})
        </button>
        <button type="button" aria-pressed={modo === 'escolher'} onClick={() => setModo('escolher')}>
          Escolher
        </button>
      </div>
      {modo === 'meus' ? <MeusAnimais {...props} /> : <EscolherAnimais {...props} />}
    </div>
  )
}

function MeusAnimais(props: {
  personagem: Doc<'personagens'>
  ficha: FichaMontada
  catalogo: Catalogo
  criterios: Criterios
}) {
  const { personagem, ficha, catalogo, criterios } = props
  const { animais, carregando } = useAnimais(personagem)
  const virar = useMutation(api.formas.virar)
  const escolher = useMutation(api.formas.escolher)
  const { erro, tentar } = useTentar()
  const [aberto, setAberto] = useState('')
  const usos = usosNoNivel(catalogo.habilidades.find((h) => h.chave === criterios.chave), ficha)
  const resta = usos ? Math.max(0, usos.total - (personagem.gastos?.[usos.recurso] ?? 0)) : Infinity

  if (carregando) return <p>Carregando…</p>
  if (animais.length === 0) {
    return <p className="suave">Nenhum ainda. Em “Escolher”, marque os que o seu personagem já viu.</p>
  }
  return (
    <>
      <p className="suave">
        {usos ? `Restam ${resta} de ${usos.total} usos. ` : ''}No combate, estes aparecem prontos na sua vez.
      </p>
      {animais.map((c) => {
        const motivo = motivoDaForma(c, criterios)
        const custo = custoDaForma(c)
        return (
          <Linha
            key={c._id}
            nome={c.nome}
            detalhe={motivo || `${c.pv} PV, CA ${c.ca}, ${textoDoDeslocamento(c.deslocamento)}`}
            apagada={!!motivo}
            aberta={aberto === c._id}
            aoTocar={() => setAberto(aberto === c._id ? '' : c._id)}
          >
            <FichaDaCriatura criatura={c} />
            {!motivo && (
              <button
                type="button"
                disabled={!!personagem.forma || resta < custo}
                onClick={() => tentar(() => virar({ personagemId: personagem._id, criatura: c.chave }))}
              >
                {personagem.forma
                  ? 'Volte à sua forma antes'
                  : resta < custo
                    ? 'Os usos acabaram'
                    : `Virar ${c.nome}, ${custo} ${custo === 1 ? 'uso' : 'usos'}`}
              </button>
            )}
            <button
              type="button"
              className="vazado"
              onClick={() => tentar(() => escolher({ personagemId: personagem._id, criatura: c.chave, escolhida: false }))}
            >
              Tirar dos meus animais
            </button>
            {erro && <p role="alert"><strong>{erro}</strong></p>}
          </Linha>
        )
      })}
    </>
  )
}

const POR_VEZ = 25

function EscolherAnimais(props: { personagem: Doc<'personagens'>; criterios: Criterios }) {
  const { personagem, criterios } = props
  const todos = useQuery(api.criaturas.listar, { campanhaId: personagem.campanhaId })
  const escolher = useMutation(api.formas.escolher)
  const { erro, tentar } = useTentar()
  const [busca, setBusca] = useState('')
  const [comTodos, setComTodos] = useState(false)
  const [quantos, setQuantos] = useState(POR_VEZ)
  const [aberto, setAberto] = useState('')
  const escolhidos = personagem.formas ?? []

  const mudar = (c: Animal, escolhida: boolean) =>
    tentar(() => escolher({ personagemId: personagem._id, criatura: c.chave, escolhida }))

  const doTipo = (todos ?? []).filter((c) => c.tipo === 'animal' || c.tipo === 'elemental')
  const candidatos = doTipo.filter((c) => comTodos || !motivoDaForma(c, criterios))
  const bloqueados = comTodos ? 0 : buscar(doTipo, busca).length
  // Os mais fortes primeiro, que é o que costuma interessar.
  const achados = buscar([...candidatos].sort((a, b) => b.nd - a.nd || a.nome.localeCompare(b.nome)), busca)

  return (
    <>
      <label>
        Procurar
        <input value={busca} autoComplete="off" onChange={(e) => { setBusca(e.target.value); setQuantos(POR_VEZ) }} />
      </label>
      <label className="marcar">
        <input type="checkbox" checked={comTodos} onChange={(e) => setComTodos(e.target.checked)} />
        Mostrar também os que ainda não posso
      </label>
      {!todos && <p>Carregando…</p>}
      {todos && achados.length === 0 && (
        <p className="suave">
          {bloqueados > 0
            ? `Nenhum que você já possa usar. ${bloqueados === 1 ? 'Existe 1 que ainda está bloqueado' : `Existem ${bloqueados} que ainda estão bloqueados`}: marque a opção acima para ver.`
            : 'Nenhum animal assim. O mestre pode criar um em “Animais e monstros”, na campanha.'}
        </p>
      )}
      {achados.slice(0, quantos).map((c) => {
        const motivo = motivoDaForma(c, criterios)
        const escolhido = escolhidos.includes(c.chave)
        return (
          <Linha
            key={c._id}
            nome={c.nome}
            detalhe={motivo || `${c.resumo}${c.campanhaId ? ' Criado pelo mestre' : ''}`}
            direita={escolhido ? '✓' : undefined}
            apagada={!!motivo}
            aberta={aberto === c._id}
            aoTocar={() => setAberto(aberto === c._id ? '' : c._id)}
          >
            <FichaDaCriatura criatura={c} />
            {escolhido
              ? <button type="button" className="vazado" onClick={() => mudar(c, false)}>Tirar dos meus animais</button>
              : !motivo && <button type="button" onClick={() => mudar(c, true)}>Já vi este animal: usar</button>}
            {erro && <p role="alert"><strong>{erro}</strong></p>}
          </Linha>
        )
      })}
      {achados.length > quantos && (
        <button type="button" className="discreto" onClick={() => setQuantos(quantos + POR_VEZ)}>
          Mostrar mais ({achados.length - quantos})
        </button>
      )}
    </>
  )
}

export default FormaSelvagem
