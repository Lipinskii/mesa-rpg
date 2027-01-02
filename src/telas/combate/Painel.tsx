import { useState } from 'react'
import type { ReactNode } from 'react'
import { useMutation, useQuery } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { Link } from 'react-router'
import { api } from '../../../convex/_generated/api'
import { montarFicha } from '../../../convex/regras/ficha'
import { numerosDaMesa } from '../../../convex/regras/mesa'
import { textoDoDeslocamento } from '../../../convex/regras/criaturas'
import { criteriosDaForma, numerosNaForma, textosDosCriterios, vidaDeAgora } from '../../../convex/regras/formas'
import { magiaImpedida, opcoesDeCombate } from '../../../convex/regras/opcoes'
import type { Forma, Gasto, Opcao } from '../../../convex/regras/opcoes'
import { juntar, nomeDaMedida } from '../../../convex/regras/textos'
import { condicoesDe, estaParado, oQueImpede, RODADAS_DA_FURIA } from '../../../convex/regras/estados'
import { Concentracao, CondicoesDaFicha, ContraAMorte } from '../ficha/Estado'
import { Linha } from '../ficha/Linha'
import { Convocar } from '../companheiros/Companheiros'
import { NaForma } from '../ficha/FormaSelvagem'
import { useAnimais } from '../ficha/useAnimais'
import { bonusDeConstituicao } from '../ficha/usos'
import '../ficha/ficha.css'
import { useCatalogo } from '../useCatalogo'
import { useTentar } from './useTentar'

export type Meu = NonNullable<FunctionReturnType<typeof api.combate.doJogador>>['meus'][number]

const NOMES: Record<Gasto, string> = {
  acao: 'a ação', bonus: 'a ação bônus', reacao: 'a reação', livre: '',
}

/** Tudo o que este personagem pode fazer. Na vez, dá para usar; fora dela, para planejar. */
function Painel({ meu, rodada, varios, soReacoes, juntos = [] }: {
  meu: Meu
  rodada: number
  varios: boolean
  /** Enquanto outro personagem da mesma pessoa está na vez. */
  soReacoes?: boolean
  /** Os companheiros que agem nesta mesma vez. Ficam depois das opções. */
  juntos?: { combatenteId: string; nome: string }[]
}) {
  const dados = useQuery(api.fichas.ver, { personagemId: meu.personagemId })
  const catalogo = useCatalogo(
    dados ? { campanhaId: dados.personagem.campanhaId, personagemId: dados.personagem._id } : 'skip',
  )
  const encerrarFuria = useMutation(api.combate.encerrarFuria)
  const { tentar } = useTentar()
  const [planejando, setPlanejando] = useState(false)
  const { animais, noCorpoDe, carregando } = useAnimais(dados?.personagem)
  if (!dados || !catalogo || carregando) return <p>Carregando as suas opções…</p>

  const { personagem } = dados
  const ficha = montarFicha(personagem, catalogo)
  const numeros = numerosDaMesa(personagem, ficha, dados.itens, catalogo)
  const { opcoes, lembretes } = opcoesDeCombate({
    ...dados, ficha, numeros, catalogo, emFuria: meu.furia !== null, animais, noCorpoDe,
  })
  const { pv, maximo } = vidaDeAgora(personagem, ficha.pv ?? 1)
  const criterios = criteriosDaForma(ficha)
  const temporarios = personagem.pvTemporario ?? 0
  const naVez = meu.vez !== null
  const correu = [meu.usou.acao, meu.usou.bonus].some((u) => u?.nome === 'Correr')
  const de = (gasto: Gasto) => opcoes.filter((o) => o.gasto === gasto)

  const secao = (gasto: Gasto, titulo: string) => (
    <Secao
      key={gasto}
      titulo={titulo}
      gasto={gasto}
      opcoes={de(gasto)}
      meu={meu}
      naVez={naVez}
      concentrando={personagem.concentracao?.nome}
      criterios={criterios && textosDosCriterios(criterios)}
    />
  )

  const falta = [
    !meu.usou.acao && 'ação',
    !meu.usou.bonus && de('bonus').length > 0 && 'ação bônus',
  ].filter((f) => typeof f === 'string')

  const impede = oQueImpede(personagem.condicoes)
  const parado = estaParado(personagem.condicoes)

  // O que muda o turno vem antes das opções.
  const estados = (
    <>
      {pv === 0 && (
        <ContraAMorte
          personagem={personagem}
          espera={!naVez
            ? 'Role quando chegar a sua vez.'
            : meu.rolouMorte ? 'Teste desta vez feito. Pode terminar a vez.' : undefined}
        />
      )}
      <Concentracao personagem={personagem} bonus={bonusDeConstituicao(noCorpoDe ? numerosNaForma(numeros, noCorpoDe) : numeros)} />
      <Convocar personagem={personagem} />
      <NaForma personagem={personagem} ficha={ficha} noCombate />
      {meu.furia !== null && pv > 0 && (
        <section className="estado-atual">
          <strong>Em fúria, rodada {rodada - meu.furia + 1} de {RODADAS_DA_FURIA}</strong>
          <span className="suave">
            Metade do dano de concussão, corte e perfuração. Vantagem em testes e resistências de
            Força. Acaba se você terminar a vez sem ter atacado um inimigo nem sofrido dano desde a
            última.
          </span>
          <button
            type="button"
            className="mais-opcoes"
            onClick={() => tentar(() => encerrarFuria({ combatenteId: meu.combatenteId }))}
          >
            A fúria acabou
          </button>
        </section>
      )}
      {pv > 0 && condicoesDe(personagem.condicoes).map((c) => (
        <section key={c.chave} className="estado-atual urgente">
          <strong>{c.nome}</strong>
          <span>{c.texto}</span>
        </section>
      ))}
      {pv > 0 && <div className="linha-de-estados"><CondicoesDaFicha personagem={personagem} semTexto /></div>}
    </>
  )

  const abrirFicha = (
    <Link to={`/personagem/${meu.personagemId}`} className="botao">
      {varios ? `Abrir a ficha de ${meu.nome}` : 'Abrir minha ficha'}
    </Link>
  )

  if (naVez) {
    return (
      <>
        <section className="vez minha" aria-live="polite">
          <div className="par">
            <strong className="titulo">Sua vez, {meu.nome}</strong>
            <span className="suave">
              {pv} de {maximo} PV{temporarios > 0 && `, +${temporarios}`}
            </span>
          </div>
          {pv > 0 && (
            <span>
              {!impede && (falta.length > 0 ? `Falta: ${juntar(falta)}. ` : 'Você já usou tudo. ')}
              {parado ? 'Não dá para andar.' : `Andar até ${
                noCorpoDe ? textoDoDeslocamento(noCorpoDe.deslocamento) : nomeDaMedida(numeros.deslocamento.valor)
              }${correu ? ', em dobro por ter corrido' : ''}.`}
            </span>
          )}
          {juntos.map((a) => <a key={a.combatenteId} href={`#vez-${a.combatenteId}`}>{a.nome} age agora também</a>)}
        </section>
        {!noCorpoDe && numeros.ca.avisos.map((aviso) => <p key={aviso} className="aviso">{aviso}</p>)}
        {estados}
        {pv > 0 && !impede && (
          <>
            {secao('acao', 'Ação, escolha uma')}
            {secao('bonus', 'Ação bônus, se quiser')}
            {secao('livre', 'Quando a situação permite')}
            {secao('reacao', 'Reação, fora da sua vez')}
            <Lembretes lembretes={lembretes} />
          </>
        )}
        {abrirFicha}
      </>
    )
  }

  return (
    <>
      {varios && <h2>{meu.nome}</h2>}
      {estados}
      {pv > 0 && (
        <>
          {!impede && secao('reacao', 'Você pode reagir')}
          {!soReacoes && <button
            type="button"
            className="discreto"
            aria-expanded={planejando}
            onClick={() => setPlanejando(!planejando)}
          >
            {planejando ? 'Fechar o plano' : 'Planejar minha vez'}
            {!planejando && meu.plano.length > 0 && ` (${meu.plano.length})`}
          </button>}
          {planejando && !soReacoes && (
            <>
              <p className="suave">
                Leia com calma e marque o que pretende fazer. Só você vê, e o que marcar aparece
                primeiro quando chegar a sua vez.
              </p>
              {secao('acao', 'Ação, escolha uma')}
              {secao('bonus', 'Ação bônus, se quiser')}
              {secao('livre', 'Quando a situação permite')}
              <Lembretes lembretes={lembretes} />
            </>
          )}
        </>
      )}
      {abrirFicha}
    </>
  )
}

function Lembretes({ lembretes }: { lembretes: ReturnType<typeof opcoesDeCombate>['lembretes'] }) {
  const [aberto, setAberto] = useState('')
  if (lembretes.length === 0) return null
  return (
    <section className="grupo">
      <h2>Lembre</h2>
      {lembretes.map((l) => (
        <Linha
          key={l.chave}
          nome={l.nome}
          aberta={aberto === l.chave}
          aoTocar={() => setAberto(aberto === l.chave ? '' : l.chave)}
        >
          <p>{l.texto}</p>
        </Linha>
      ))}
    </section>
  )
}

function Secao(props: {
  titulo: string
  gasto: Gasto
  opcoes: Opcao[]
  meu: Meu
  naVez: boolean
  /** O nome da magia que está sendo mantida. */
  concentrando?: string
  /** O que a forma selvagem aceita, para ler junto dos animais. */
  criterios?: string[]
}) {
  const { gasto, opcoes, meu, naVez } = props
  const usar = useMutation(api.combate.usar)
  const desfazer = useMutation(api.combate.desfazer)
  const planejar = useMutation(api.combate.planejar)
  const { erro, setErro, tentar } = useTentar()
  const [aberta, setAberta] = useState('')
  const [pasta, setPasta] = useState('')
  const { combatenteId } = meu
  const feito = meu.usou[gasto]
  const gastavel = gasto === 'reacao' || gasto === 'livre' || naVez
  const planejavel = gasto !== 'reacao'

  if (opcoes.length === 0 && !feito) return null

  const nomeDaForma = (forma: Forma) => {
    const complemento = forma.rotulo && `, ${forma.rotulo}`
    if (gasto !== 'livre') return `Usar ${NOMES[gasto]}${complemento}`
    return forma.rotulo ? `Gastar ${forma.rotulo}` : 'Gastar 1 uso'
  }

  async function aoUsar(opcao: Opcao, forma: Forma) {
    const { magiaId, circulo, recurso, quantos, itemId, forma: animal, voltar } = forma
    const nome = opcao.nome.slice(0, 80)
    const { concentra, furia, circulo: magia } = opcao
    if (await tentar(() => usar({
      combatenteId, gasto, nome, magiaId, circulo, recurso, quantos, itemId, magia, concentra, furia,
      forma: animal, voltar,
    }))) {
      setAberta('')
    }
  }

  const linha = (opcao: Opcao) => {
    const planejada = planejavel && meu.plano.includes(opcao.chave)
    // Sem nada para gastar, uma opção livre só informa.
    const impedida = naVez ? magiaImpedida(opcao, meu.usou) : ''
    const formas = opcao.formas.filter((f) => !impedida && (gasto !== 'livre' || f.recurso))
    // Aberta, a explicação inteira já começa com a mesma frase.
    const repetida =
      aberta === opcao.chave && opcao.textos[0]?.toLowerCase().startsWith(opcao.detalhe.toLowerCase())
    return (
      <div key={opcao.chave} className={planejada ? 'opcao-de-combate planejada' : 'opcao-de-combate'}>
        <Linha
          nome={opcao.nome}
          detalhe={[planejada && 'No seu plano', !repetida && opcao.detalhe].filter(Boolean).join('. ')}
          direita={opcao.direita}
          aberta={aberta === opcao.chave}
          aoTocar={() => {
            setAberta(aberta === opcao.chave ? '' : opcao.chave)
            setErro('')
          }}
        >
          {opcao.textos.map((texto) => <p key={texto}>{texto}</p>)}
          {impedida && <p><strong>{impedida}</strong></p>}
          {opcao.concentra && props.concentrando && (
            <p><strong>Conjurar esta encerra {props.concentrando}: só dá para se concentrar em uma por vez.</strong></p>
          )}
          {gastavel && formas.map((forma) => (
            <button key={forma.rotulo} type="button" onClick={() => aoUsar(opcao, forma)}>
              {nomeDaForma(forma)}
            </button>
          ))}
          {planejavel && !naVez && (
            <button
              type="button"
              className={planejada ? 'vazado' : undefined}
              onClick={() => tentar(() =>
                planejar({ combatenteId, opcao: opcao.chave, marcada: !planejada }),
              )}
            >
              {planejada ? 'Tirar do plano' : 'Colocar no plano'}
            </button>
          )}
          {erro && <p role="alert"><strong>{erro}</strong></p>}
        </Linha>
      </div>
    )
  }

  const abrirPasta = (chave: string, nome: string, detalhe: string, dentro: Opcao[], antes?: ReactNode) => {
    if (dentro.length === 0) return null
    return (
      <div className="pasta">
        <button type="button" className="botao-da-pasta" aria-expanded={pasta === chave} onClick={() => setPasta(pasta === chave ? '' : chave)}>
          <span>
            <strong>{nome}</strong>
            <span className="suave">{detalhe}</span>
          </span>
          <strong aria-hidden="true">{pasta === chave ? '−' : '+'}</strong>
        </button>
        {pasta === chave && antes}
        {pasta === chave && dentro.map(linha)}
      </div>
    )
  }

  // O que foi planejado sai das pastas e vem primeiro.
  const planejadas = opcoes.filter((o) => planejavel && meu.plano.includes(o.chave))
  const resto = opcoes.filter((o) => !planejadas.includes(o))
  const comPastas = gasto === 'acao'
  const magias = comPastas ? resto.filter((o) => o.tipo === 'magia') : []
  const gerais = comPastas ? resto.filter((o) => o.tipo === 'geral') : []
  const viradas = resto.filter((o) => o.tipo === 'forma' && o.chave !== 'forma:voltar' && o.chave !== 'forma:curar')
  const soltas = resto.filter((o) => ![...magias, ...gerais, ...viradas].includes(o))

  return (
    <section className="grupo">
      <h2>{props.titulo}</h2>
      {feito && (
        <div className="feito">
          <span>{gasto === 'livre' ? `Por último: ${feito.nome}.` : `Já usou: ${feito.nome}.`}</span>
          <button type="button" className="mais-opcoes" onClick={() => tentar(() => desfazer({ combatenteId, gasto }))}>
            Desfazer
          </button>
        </div>
      )}
      {erro && !aberta && <p className="aviso" role="alert">{erro}</p>}
      {(!feito || gasto === 'livre' || !gastavel) && (
        <>
          {planejadas.map(linha)}
          {soltas.filter((o) => o.tipo === 'ataque').map(linha)}
          {abrirPasta('magias', 'Conjurar uma magia', magias.length === 1 ? '1 pronta' : `${magias.length} prontas`, magias)}
          {abrirPasta(
            'formas', 'Forma selvagem', 'Virar um dos seus animais', viradas,
            props.criterios && <ul className="criterios">{props.criterios.map((t) => <li key={t}>{t}</li>)}</ul>,
          )}
          {soltas.filter((o) => o.tipo !== 'ataque').map(linha)}
          {abrirPasta('gerais', 'Outras ações', 'Esquivar, correr, ajudar, esconder e mais', gerais)}
        </>
      )}
    </section>
  )
}

export default Painel
