import { useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { nomeDoTurno } from '../../../convex/regras/combate'
import { ATACAR, ordemDada, ordensDo } from '../../../convex/regras/companheiros'
import type { Ordem } from '../../../convex/regras/companheiros'
import { linhaDoAtaque, textoDoDeslocamento } from '../../../convex/regras/criaturas'
import { estaParado, oQueImpede } from '../../../convex/regras/estados'
import { comSinal } from '../../../convex/regras/textos'
import { useTentar } from '../combate/useTentar'
import { Linha } from '../ficha/Linha'
import { gruposDe } from './grupos'
import type { Aliado, Combate } from './grupos'
import UmCompanheiro from './UmCompanheiro'
import type { Companheiro } from './UmCompanheiro'
import './companheiros.css'

type Meu = Combate['meus'][number]

const ataquesDe = (c: Companheiro | undefined) =>
  (c?.criatura?.acoes ?? []).filter((a) => !a.reacao).map((a) => ({
    nome: a.nome,
    acerto: a.acerto === undefined ? '' : comSinal(a.acerto),
    texto: [linhaDoAtaque({ ...a, acerto: undefined }), a.texto].filter(Boolean).join('. '),
  }))

/** A vez do companheiro: própria, ou dentro da vez do dono. */
export function VezDoCompanheiro({ grupo, dono }: {
  grupo: Aliado[]
  /** Quando ele age junto com alguém. */
  dono?: Meu
}) {
  const [primeiro] = grupo
  const { combatenteId, fonte, personagemId } = primeiro
  const dados = useQuery(api.companheiros.daFicha, { personagemId })
  const agir = useMutation(api.companheiros.agir)
  const desfazerDele = useMutation(api.companheiros.desfazer)
  const usar = useMutation(api.combate.usar)
  const desfazerDoDono = useMutation(api.combate.desfazer)
  const { erro, setErro, tentar } = useTentar()
  const [aberta, setAberta] = useState('')
  if (!dados) return <p>Carregando…</p>

  const destes = grupo.flatMap((a) => dados.lista.find((c) => c._id === a.companheiroId) ?? [])
  const dePe = destes.filter((c) => c.pv > 0)
  const nome = nomeDoTurno(grupo.map((a) => a.nome))
  const varios = grupo.length > 1
  const { criatura } = destes[0] ?? {}
  const patrulha = fonte === 'patrulha'
  const impede = dePe.length > 0 && dePe.every((c) => oQueImpede(c.condicoes)) ? oQueImpede(dePe[0].condicoes) : undefined

  const podeMandar = dePe.length > 0 && !impede
  const parado = dePe.length > 0 && dePe.every((c) => estaParado(c.condicoes))

  // O de patrulha gasta a ação do dono. Os outros, a deles.
  const nomes = ordensDo(fonte).map((ordem) => ({ ordem, marcada: patrulha ? ordemDada(primeiro.nome, ordem) : ordem.nome }))
  const daPatrulha = (gasto: 'acao' | 'bonus') => nomes.find((n) => n.marcada === dono?.usou[gasto]?.nome)
  const feita = patrulha
    ? (daPatrulha('acao') ?? daPatrulha('bonus'))?.ordem.nome
    : grupo.find((a) => a.usou.acao)?.usou.acao?.nome
  const gastoFeito = daPatrulha('acao') ? 'acao' as const : 'bonus' as const
  const acaoGasta = patrulha && !!dono?.usou.acao && !daPatrulha('acao')

  const mandar = (ordem: Ordem, gasto: 'acao' | 'bonus') =>
    tentar(() => patrulha && dono
      ? usar({ combatenteId: dono.combatenteId, gasto, nome: ordemDada(primeiro.nome, ordem) })
      : agir({ combatenteId, gasto: 'acao', nome: ordem.nome }))

  const desfazer = () =>
    tentar(() => patrulha && dono
      ? desfazerDoDono({ combatenteId: dono.combatenteId, gasto: gastoFeito })
      : desfazerDele({ combatenteId, gasto: 'acao' }))

  return (
    <section id={dono && `vez-${combatenteId}`} className={dono ? 'vez-do-companheiro junto' : 'vez-do-companheiro'} aria-live="polite">
      <div className={dono ? 'vez' : 'vez minha'}>
        <strong>{dono ? nome : `Vez de ${nome}`}</strong>
        <span className="suave">
          {dePe.length === 0 ? 'Caído. Não anda nem age até ser curado.' : [
            varios ? `${dePe.length} de ${grupo.length} de pé` : `${destes[0]?.pv ?? 0} de ${destes[0]?.pvMaximo ?? 1} PV`,
            criatura && `CA ${criatura.ca}`,
            criatura && !parado && `anda ${textoDoDeslocamento(criatura.deslocamento)}`,
          ].filter(Boolean).join(', ')}
        </span>
        {patrulha && podeMandar && <span>Ele anda sem gastar nada seu. Cada ordem usa a sua ação.</span>}
        {fonte === 'montaria' && podeMandar && <span>Com você montado, ela anda e faz uma destas. Desmontado, combine com o mestre se ela ataca por conta própria.</span>}
        {fonte === 'familiar' && podeMandar && (
          <span>
            Ele não ataca, mas entrega as suas magias de toque: esteja a até 30 m e use a reação dele.
            {dados.dono.corrente && ' Pelo seu pacto, quando você ataca, pode trocar um ataque seu por um dele, com a reação dele.'}
          </span>
        )}
        {varios && podeMandar && <span>Cada um anda e age. As ordens valem para todos.</span>}
      </div>

      {impede && <p className="aviso">{impede.nome}: não dá para agir{parado ? ' nem andar' : ''}.</p>}
      {feita && (
        <div className="feito">
          <span>{patrulha ? (gastoFeito === 'acao' ? 'Sua ação' : 'Sua ação bônus') : 'Ação'}: {feita}</span>
          <button type="button" className="mais-opcoes" onClick={desfazer}>Desfazer</button>
        </div>
      )}
      {!feita && !impede && dePe.length > 0 && nomes.map(({ ordem }) => {
        const atacar = ordem === ATACAR
        const comBonus = patrulha && dados.dono.treinamento && !atacar
        const podeAcao = !acaoGasta
        const podeBonus = comBonus && !dono?.usou.bonus
        if (!podeAcao && !podeBonus) return null
        const ataques = atacar ? ataquesDe(destes[0]) : []
        const principal = ataques.find((a) => a.acerto)
        return (
          <Linha
            key={ordem.nome}
            nome={ordem.nome}
            detalhe={atacar && principal ? `${principal.nome}: ${principal.texto}` : undefined}
            direita={atacar ? principal?.acerto : undefined}
            aberta={aberta === ordem.nome}
            aoTocar={() => { setAberta(aberta === ordem.nome ? '' : ordem.nome); setErro('') }}
          >
            <p>{ordem.texto}</p>
            {ataques.map((a) => (
              <p key={a.nome}><strong>{a.nome}{a.acerto && `, ${a.acerto} para acertar`}.</strong> {a.texto}</p>
            ))}
            {atacar && patrulha && dados.dono.doisAtaques && <p>Ele ataca duas vezes, pela sua Fúria bestial.</p>}
            {atacar && patrulha && dados.dono.ataqueExtra && <p>Você ainda faz um ataque com arma, pelo seu Ataque extra.</p>}
            {podeAcao && (
              <button type="button" onClick={() => mandar(ordem, 'acao')}>
                {patrulha ? 'Mandar, com a sua ação' : varios ? 'Usar a ação de todos' : 'Usar a ação'}
              </button>
            )}
            {podeBonus && (
              <button type="button" onClick={() => mandar(ordem, 'bonus')}>Mandar, com a sua ação bônus</button>
            )}
            {erro && <p role="alert"><strong>{erro}</strong></p>}
          </Linha>
        )
      })}
      {acaoGasta && !feita && dePe.length > 0 && (
        <p className="suave">A sua ação já foi: {dono.usou.acao?.nome}. {!parado && `${primeiro.nome} ainda pode andar.`}</p>
      )}
      {!aberta && erro && <p className="aviso" role="alert">{erro}</p>}
    </section>
  )
}

/** Vida, condições e reação de cada um, a qualquer momento. */
export function MeusCompanheiros({ aliados }: { aliados: Aliado[] }) {
  const donos = [...new Set(aliados.map((a) => a.personagemId))]
  if (donos.length === 0) return null
  return (
    <section className="grupo">
      <h2>{aliados.length > 1 ? 'Seus companheiros' : 'Seu companheiro'}</h2>
      {donos.map((id) => <DoDono key={id} personagemId={id} aliados={aliados.filter((a) => a.personagemId === id)} />)}
    </section>
  )
}

function DoDono({ personagemId, aliados }: { personagemId: Id<'personagens'>; aliados: Aliado[] }) {
  const dados = useQuery(api.companheiros.daFicha, { personagemId })
  const agir = useMutation(api.companheiros.agir)
  const desfazer = useMutation(api.companheiros.desfazer)
  const { erro, tentar } = useTentar()
  const [aberto, setAberto] = useState('')
  if (!dados) return <p>Carregando…</p>
  return (
    <>
      {aliados.map((a) => {
        const c = dados.lista.find((x) => x._id === a.companheiroId)
        return c && (
          <UmCompanheiro
            key={c._id}
            companheiro={c}
            aberto={aberto === c._id}
            aoTocar={() => setAberto(aberto === c._id ? '' : c._id)}
          />
        )
      })}
      {gruposDe(aliados).map((grupo) => {
        const [a] = grupo
        const nome = nomeDoTurno(grupo.map((g) => g.nome))
        const reage = grupo.some((g) => dados.lista.some((c) => c._id === g.companheiroId && c.pv > 0 && !oQueImpede(c.condicoes)))
        const usada = grupo.some((g) => g.usou.reacao)
        const { combatenteId } = a
        if (!reage && !usada) return null
        return (
          <div key={combatenteId} className="feito">
            <span>{usada ? `${nome}: reação usada` : `${nome}: reação livre`}</span>
            <button
              type="button"
              className="mais-opcoes"
              onClick={() => tentar(() => usada
                ? desfazer({ combatenteId, gasto: 'reacao' })
                : agir({ combatenteId, gasto: 'reacao', nome: 'Reação' }))}
            >
              {usada ? 'Desfazer' : 'Usar'}
            </button>
          </div>
        )
      })}
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </>
  )
}
