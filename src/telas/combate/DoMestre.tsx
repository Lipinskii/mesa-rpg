import { useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { useNavigate } from 'react-router'
import { api } from '../../../convex/_generated/api'
import type { Doc, Id } from '../../../convex/_generated/dataModel'
import { nomeDoTurno, ordemDoCombate, vezSeguinte } from '../../../convex/regras/combate'
import { numerosDoCompanheiro } from '../../../convex/regras/companheiros'
import { vidaDeAgora } from '../../../convex/regras/formas'
import { montarFicha } from '../../../convex/regras/ficha'
import { numerosDaMesa } from '../../../convex/regras/mesa'
import '../ficha/ficha.css'
import Membro from './Membro'
import type { Numeros } from './Membro'
import NovoInimigo from './NovoInimigo'
import { useCatalogo } from '../useCatalogo'
import { PAUSA_DA_VEZ, useTentar } from './useTentar'

type Dados = NonNullable<FunctionReturnType<typeof api.combate.doMestre>>
type Combatente = Dados['combatentes'][number]

function DoMestre({ campanhaId }: { campanhaId: Id<'campanhas'> }) {
  const dados = useQuery(api.combate.doMestre, { campanhaId })
  const comecar = useMutation(api.combate.comecar)
  const { erro, tentar } = useTentar()

  if (dados === undefined) return <p>Carregando…</p>
  if (dados === null) {
    return (
      <>
        <h1>Combate</h1>
        <p>Nenhum combate agora.</p>
        <button type="button" className="perigo cheio" onClick={() => tentar(() => comecar({ campanhaId }))}>
          Começar um combate
        </button>
        {erro && <p className="aviso" role="alert">{erro}</p>}
      </>
    )
  }
  return <Aberto dados={dados} />
}

/** A vida e a defesa dos personagens saem das fichas, ao vivo. */
function useNumerosDasFichas(campanhaId: Id<'campanhas'>) {
  const fichas = useQuery(api.fichas.daCampanha, { campanhaId })
  const formas = (fichas ?? []).flatMap(({ personagem: p }) => (p.forma ? [p.forma.criatura] : []))
  const criaturas = useQuery(api.criaturas.varias, formas.length > 0 ? { campanhaId, chaves: formas } : 'skip')
  const catalogo = useCatalogo({ campanhaId, grupo: true })
  const numeros = new Map<string, Numeros>()
  if (!fichas || !catalogo) return numeros
  for (const { personagem, itens } of fichas) {
    const ficha = montarFicha(personagem, catalogo)
    const daMesa = numerosDaMesa(personagem, ficha, itens, catalogo)
    const vida = vidaDeAgora(personagem, ficha.pv ?? 1)
    const animal = personagem.forma && criaturas?.find((c) => c.chave === personagem.forma!.criatura)
    numeros.set(personagem._id, {
      nome: personagem.nome + (vida.forma ? ` (${vida.forma})` : ''),
      pv: vida.pv,
      maximo: vida.maximo,
      animal,
      temporarios: personagem.pvTemporario ?? 0,
      ca: animal?.ca ?? daMesa.ca.valor,
      percepcao: Math.max(daMesa.percepcaoPassiva, animal?.percepcaoPassiva ?? 0),
      condicoes: personagem.condicoes,
      concentracao: personagem.concentracao?.nome,
      morte: personagem.morte,
    })
  }
  return numeros
}

/** O companheiro de patrulha soma a proficiência do dono. */
const comNumeros = (criatura: Doc<'criaturas'> | undefined, c: Combatente) =>
  criatura && c.fonte ? numerosDoCompanheiro(criatura, c.fonte, c.nivelDoDono ?? 1) : criatura

function Aberto({ dados }: { dados: Dados }) {
  const { combate, combatentes, fora } = dados
  const combateId = combate._id
  const criaturas = useQuery(api.criaturas.listar, { campanhaId: combate.campanhaId })
  // Uma criatura tirada da lista continua valendo para quem já está no combate.
  const chaves = [...new Set(combatentes.flatMap((c) => c.criatura ?? []))].sort()
  const noCombate = useQuery(
    api.criaturas.varias,
    chaves.length > 0 ? { campanhaId: combate.campanhaId, chaves } : 'skip',
  )
  const fichas = useNumerosDasFichas(combate.campanhaId)
  const iniciar = useMutation(api.combate.iniciar)
  const passar = useMutation(api.combate.passar)
  const voltar = useMutation(api.combate.voltar)
  const trazer = useMutation(api.combate.trazer)
  const trazerCompanheiro = useMutation(api.companheiros.trazer)
  const encerrar = useMutation(api.combate.encerrar)
  const irPara = useNavigate()
  const [aberto, setAberto] = useState<string | null>(null)
  const [adicionando, setAdicionando] = useState(false)
  const { erro, tentar } = useTentar()

  const rodando = combate.estado === 'rodando'
  const ordem = ordemDoCombate(combatentes)
  const semIniciativa = combatentes.filter((c) => c.iniciativa === undefined)
  const nomeDe = (c: Combatente) => (c.personagemId && fichas.get(c.personagemId)?.nome) || c.nome
  const nomeDaVez = (grupo: number | undefined) =>
    nomeDoTurno((ordem.find((t) => t.grupo === grupo)?.membros ?? []).map(nomeDe))
  const proximo = rodando ? vezSeguinte(ordem, combate).vez : undefined

  const escondidoNaVez =
    rodando && combatentes.some((c) => c.grupo === combate.vez && c.escondido)

  async function comecarTurnos() {
    const nomes = semIniciativa.map(nomeDe)
    if (
      nomes.length > 0 &&
      !window.confirm(`Ainda sem iniciativa: ${nomes.join(', ')}. Começar assim mesmo? Eles entram na ordem quando tiverem o número.`)
    ) return
    await tentar(() => iniciar({ combateId }))
  }

  async function acabar() {
    if (!window.confirm('Encerrar o combate? A ordem e os inimigos somem. A vida dos personagens continua como está.')) return
    if (await tentar(() => encerrar({ combateId }))) irPara(`/campanha/${combate.campanhaId}`)
  }

  const membro = (c: Combatente, grupo: Combatente[]) => (
    <Membro
      key={c._id}
      combatente={c}
      nome={nomeDe(c)}
      grupo={grupo}
      numeros={
        c.personagemId
          ? fichas.get(c.personagemId)
          : { nome: c.nome, pv: c.pv ?? 0, maximo: c.pvMaximo ?? 1, temporarios: 0, ca: c.ca, condicoes: c.condicoes }
      }
      criatura={c.criatura
        ? comNumeros(noCombate?.find((x) => x.chave === c.criatura), c)
        : c.personagemId && fichas.get(c.personagemId)?.animal}
      aberto={aberto === c._id}
      aoTocar={() => setAberto(aberto === c._id ? null : c._id)}
      agindo={rodando && c.grupo === combate.vez}
      aindaNaoVisto={rodando && c.tipo === 'inimigo' && !c.escondido && !c.apareceu}
    />
  )

  return (
    <>
      <h1>{rodando ? `Combate, rodada ${combate.rodada}` : 'Preparar o combate'}</h1>
      {!rodando && (
        <p className="suave">
          Peça a iniciativa. Cada jogador digita o d20 no próprio celular, e você também pode
          escrever o total por aqui.
        </p>
      )}

      {combatentes.length === 0 && <p>Ninguém no combate. Adicione um inimigo ou traga alguém de volta.</p>}
      {ordem.length > 0 && (
        <section className="turnos" aria-label="Ordem de iniciativa">
          {ordem.map((turno) => (
            <div
              key={turno.grupo}
              className={rodando && turno.grupo === combate.vez ? 'turno agindo' : 'turno'}
              aria-current={(rodando && turno.grupo === combate.vez) || undefined}
            >
              {turno.membros.map((c) => membro(c, turno.membros))}
            </div>
          ))}
        </section>
      )}

      {semIniciativa.length > 0 && (
        <section className="turnos">
          <h2>Falta a iniciativa</h2>
          {[...new Set(semIniciativa.map((c) => c.grupo))].map((grupo) => {
            const membros = semIniciativa.filter((c) => c.grupo === grupo)
            return <div key={grupo} className="turno">{membros.map((c) => membro(c, membros))}</div>
          })}
        </section>
      )}

      {adicionando ? (
        <NovoInimigo combateId={combateId} criaturas={criaturas} aoFechar={() => setAdicionando(false)} />
      ) : (
        <button type="button" className="discreto" onClick={() => setAdicionando(true)}>
          Adicionar inimigo
        </button>
      )}

      {fora.map((p) => (
        <button
          key={p.companheiroId ?? p.personagemId}
          type="button"
          className="discreto"
          onClick={() => tentar(() => p.companheiroId
            ? trazerCompanheiro({ companheiroId: p.companheiroId })
            : trazer({ combateId, personagemId: p.personagemId }))}
        >
          Colocar {p.nome} no combate
        </button>
      ))}

      <button type="button" className="perigo" onClick={acabar}>Encerrar combate</button>
      {erro && <p className="aviso" role="alert">{erro}</p>}

      <div className="barra-da-vez">
        {escondidoNaVez && (
          <button
            type="button"
            className="discreto sozinho"
            onClick={() => tentar(
              () => passar({ combateId, vez: combate.vez, rodada: combate.rodada, semRevelar: true }),
              PAUSA_DA_VEZ,
            )}
          >
            Passar sem revelar
          </button>
        )}
        {rodando ? (
          <>
            <button
              type="button"
              className="discreto"
              disabled={!combate.anteriores?.length}
              onClick={() => tentar(() => voltar({ combateId, vez: combate.vez, rodada: combate.rodada }), PAUSA_DA_VEZ)}
            >
              Voltar a vez
            </button>
            <button
              type="button"
              onClick={() => tentar(() => passar({ combateId, vez: combate.vez, rodada: combate.rodada }), PAUSA_DA_VEZ)}
            >
              {proximo === undefined || proximo === combate.vez ? 'Passar a vez' : `Próximo: ${nomeDaVez(proximo)}`}
            </button>
          </>
        ) : (
          <button type="button" className="sozinho" onClick={comecarTurnos}>Começar a rodada 1</button>
        )}
      </div>
    </>
  )
}

export default DoMestre
