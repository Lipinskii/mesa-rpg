import { useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { Link, useNavigate } from 'react-router'
import { api } from '../../convex/_generated/api'
import { mensagemDeErro } from '../erros'

type Personagem = FunctionReturnType<typeof api.personagens.meus>[number]

const resumoDe = (p: Personagem) =>
  [p.raca, p.classe, `nível ${p.nivel}`].filter(Boolean).join(', ')

function MeusPersonagens() {
  const personagens = useQuery(api.personagens.meus)
  const comecar = useMutation(api.personagens.comecar)
  const irPara = useNavigate()
  const [criando, setCriando] = useState(false)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')

  async function criar() {
    setCriando(true)
    setErro('')
    try {
      const id = await comecar({})
      irPara(`/personagem/${id}`)
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
      setCriando(false)
    }
  }

  return (
    <>
      <h1>Meus personagens</h1>
      {personagens === undefined && <p>Carregando…</p>}
      {personagens?.length === 0 && <p className="suave">Você ainda não tem personagens.</p>}
      {personagens?.map((p) =>
        p.estado === 'rascunho' ? (
          <Link key={p.id} to={`/personagem/${p.id}`} className="cartao rascunho">
            <strong>{p.nome.trim() || 'Personagem sem nome'}</strong>
            <span className="suave">{resumoDe(p)}</span>
            {p.campanha && <span className="suave">Em {p.campanha.nome}</span>}
            <span className="suave">
              Rascunho. {!p.raca ? 'Falta escolher a raça.' : !p.classe && 'Falta escolher a classe.'}
            </span>
            <span className="acao">Continuar criação</span>
          </Link>
        ) : (
          <FichaPronta key={p.id} ficha={p} avisar={setAviso} />
        ),
      )}
      {aviso && <p role="status">{aviso}</p>}
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <button disabled={criando} onClick={criar}>Criar personagem</button>
    </>
  )
}

/** Uma ficha concluída, com "Duplicar" e "Apagar" em Opções. */
function FichaPronta(props: { ficha: Personagem; avisar: (texto: string) => void }) {
  const { ficha } = props
  const duplicar = useMutation(api.personagens.duplicar)
  const apagar = useMutation(api.personagens.apagar)
  const [aberta, setAberta] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')

  async function tentar(acao: () => Promise<unknown>) {
    if (ocupado) return false
    setOcupado(true)
    setErro('')
    try {
      await acao()
      return true
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
      return false
    } finally {
      setOcupado(false)
    }
  }

  async function aoDuplicar() {
    if (await tentar(() => duplicar({ personagemId: ficha.id }))) {
      setAberta(false)
      props.avisar(`Cópia de ${ficha.nome} criada.`)
    }
  }

  async function aoApagar() {
    if (await tentar(() => apagar({ personagemId: ficha.id }))) {
      props.avisar(`A ficha de ${ficha.nome} foi apagada.`)
    }
  }

  return (
    <section className="cartao" aria-label={ficha.nome}>
      <Link to={`/personagem/${ficha.id}`} className="abrir-ficha">
        <strong>{ficha.nome}</strong>
        <span className="suave">{resumoDe(ficha)}</span>
        {ficha.vida && <BarraDeVida {...ficha.vida} />}
        {ficha.campanha && <span className="suave">Em {ficha.campanha.nome}</span>}
      </Link>
      <button
        type="button"
        className="mais-opcoes"
        aria-expanded={aberta}
        aria-label={`Opções de ${ficha.nome}`}
        onClick={() => {
          setAberta(!aberta)
          setConfirmando(false)
          setErro('')
        }}
      >
        Opções
      </button>
      {aberta && !confirmando && (
        <>
          <button type="button" className="discreto" disabled={ocupado} onClick={aoDuplicar}>
            Duplicar ficha
          </button>
          <span className="suave">
            A cópia leva tudo, até as anotações, e nasce sem campanha. Uma não mexe na outra.
          </span>
          <button type="button" className="perigo" onClick={() => setConfirmando(true)}>
            Apagar ficha
          </button>
        </>
      )}
      {aberta && confirmando && (
        <div className="confirmar" role="group" aria-label="Confirmar">
          <strong>Apagar {ficha.nome}?</strong>
          <span>
            Itens, magias e anotações somem junto
            {ficha.campanha && `, e a ficha sai de ${ficha.campanha.nome}`}. Não dá para desfazer.
          </span>
          <button
            type="button"
            className="perigo cheio"
            disabled={ocupado}
            onClick={aoApagar}
          >
            Apagar de vez
          </button>
          <button type="button" className="discreto" onClick={() => setConfirmando(false)}>
            Cancelar
          </button>
        </div>
      )}
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </section>
  )
}

function BarraDeVida({ pv, maximo }: { pv: number; maximo: number }) {
  return (
    <span className="barra-de-vida">
      <span>
        Pontos de vida <strong>{pv} de {maximo}</strong>
      </span>
      <progress value={pv} max={maximo} aria-hidden="true" />
    </span>
  )
}

export default MeusPersonagens
