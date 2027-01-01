import { useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Doc } from '../../../convex/_generated/dataModel'
import type { Catalogo, FichaMontada } from '../../../convex/regras/ficha'
import {
  FONTE_DE_ITEM,
  custoDaMagia,
  custosMaioresDa,
  ehFoco,
  listaParaPreparar,
  pedePreparo,
  precisaDeFoco,
  recursoDaMagia,
  soComoRitual,
} from '../../../convex/regras/magias'
import { conjuraNaForma, criteriosDaForma } from '../../../convex/regras/formas'
import { usosNoNivel } from '../../../convex/regras/habilidades'
import { dadosDoItem } from '../../../convex/regras/mesa'
import { comSinal, escreverPreco, juntar, nomeDoAtributo } from '../../../convex/regras/textos'
import { mensagemDeErro } from '../../erros'
import { AjusteAvulso } from './Ajustes'
import AdicionarPoder from './AdicionarPoder'
import AvisoDeRemovido from './AvisoDeRemovido'
import Contador from './Contador'
import type { Dados } from './Ficha'
import { Grupo, Linha } from './Linha'
import Preparar from './Preparar'
import { useRemovidos } from './useRemovidos'

type Guardada = Doc<'magiasDoPersonagem'>
type Magia = Catalogo['magias'][number]

function Magias(props: { ficha: FichaMontada; dados: Dados; catalogo: Catalogo }) {
  const { ficha, dados, catalogo } = props
  const { personagem, visaoDoMestre } = dados
  const personagemId = personagem._id
  const mudarGasto = useMutation(api.poderes.mudarGasto)
  const mudarCargas = useMutation(api.mochila.mudarCargas)
  const removidos = useRemovidos()
  const [tela, setTela] = useState<'lista' | 'adicionar' | 'preparar'>('lista')
  const [aberta, setAberta] = useState('')
  const [erro, setErro] = useState('')

  if (tela === 'adicionar') {
    return (
      <AdicionarPoder
        tipo="magia"
        dados={dados}
        ficha={ficha}
        catalogo={catalogo}
        aoFechar={() => setTela('lista')}
      />
    )
  }
  const conjuracao = ficha.conjuracao
  if (tela === 'preparar' && conjuracao) {
    return (
      <Preparar
        personagemId={personagemId}
        conjuracao={conjuracao}
        lista={listaParaPreparar(conjuracao, dados.magias)}
        preparadas={dados.magias.filter((m) => m.preparada === 'sim').map((m) => m.magia)}
        aoFechar={() => setTela('lista')}
      />
    )
  }

  async function tentar(acao: Promise<unknown>) {
    setErro('')
    try {
      await acao
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
    }
  }

  const magias = dados.magias
    .map((guardada) => {
      const magia = catalogo.magias.find((m) => m.chave === guardada.magia)
      return { guardada, magia, nome: guardada.propria?.nome ?? magia?.nome ?? '' }
    })
    .filter(({ nome }) => nome)
    .sort((a, b) => a.nome.localeCompare(b.nome))
  const doCatalogo = magias.filter(({ guardada }) => !guardada.propria)
  const proprias = magias.filter(({ guardada }) => guardada.propria)
  const circulos = [...new Set(doCatalogo.map(({ magia }) => magia!.circulo))].sort((a, b) => a - b)
  const comCargas = dados.itens.flatMap((item) => {
    const dadosDele = dadosDoItem(item, catalogo)
    return (dadosDele?.cargas || dadosDele?.magias) && item.quantidade > 0 ? [{ item, dadosDele }] : []
  })
  const temFoco = dados.itens.some(
    (i) => i.quantidade > 0 && ehFoco(catalogo.itens.find((x) => x.chave === i.item), catalogo, ficha),
  )
  const preparadas = dados.magias.filter((m) => m.preparada === 'sim').length
  const podeTrocar =
    visaoDoMestre || !!personagem.trocaLiberada || preparadas > (conjuracao?.limite ?? 0)

  /** Quantos usos restam de uma magia que não gasta espaço, como as da raça. */
  function usoDe(guardada: Guardada) {
    const recurso = recursoDaMagia(guardada, ficha)
    if (!recurso) return undefined
    const uso = lerUso(recurso, custoDaMagia(guardada, ficha))
    return { ...uso, maiores: custosMaioresDa(guardada, ficha) }
  }

  function lerUso(recurso: string, custo: number): Uso {
    const habilidade = catalogo.habilidades.find((h) => h.chave === recurso)
    const nome = habilidade?.nome ?? ''
    const texto = habilidade?.resumo ?? ''
    const usos = usosNoNivel(habilidade, ficha)
    if (!usos) return { nome, texto, custo }
    const gasto = personagem.gastos?.[usos.recurso] ?? 0
    return { nome, texto, custo, contador: { ...usos, resta: Math.max(0, usos.total - gasto) } }
  }

  /** As do grimório que também saem de graça, como as da Assinatura mágica. */
  function deGraca(guardada: Guardada) {
    const achada = ficha.semGastar.find((s) => s.magia === guardada.magia)
    if (!achada || guardada.fonte !== ficha.classe?.nome) return undefined
    return { ...lerUso(achada.recurso, 1), texto: '' }
  }

  const linha = ({ guardada, magia, nome }: (typeof magias)[number]) => (
    <LinhaDaMagia
      key={guardada._id}
      guardada={guardada}
      magia={magia}
      nome={nome}
      dados={dados}
      ficha={ficha}
      uso={usoDe(guardada)}
      deGraca={deGraca(guardada)}
      soRitual={soComoRitual(guardada, ficha)}
      espacos={conjuracao?.espacos ?? []}
      semFoco={precisaDeFoco(guardada, magia, ficha) && !temFoco}
      aberta={aberta === guardada._id}
      aoTocar={() => setAberta(aberta === guardada._id ? '' : guardada._id)}
      removidos={removidos}
    />
  )

  return (
    <>
      <AvisoDeRemovido removidos={removidos} />
      {ficha.cds.length > 0 && (
        <div>
          {ficha.cds.map(({ atributo, cd, ataque }) => (
            <p key={atributo} className="par">
              <span className="suave">Com {nomeDoAtributo(atributo)}</span>
              <strong>CD {cd}, ataque {comSinal(ataque)}</strong>
            </p>
          ))}
          <AjusteAvulso
            personagem={personagem}
            titulo="Ajustar CD e ataque"
            numeros={ficha.cds.map(({ atributo }) => ({
              nome: `Com ${nomeDoAtributo(atributo)}`,
              alvo: `cd:${atributo}`,
            }))}
          />
        </div>
      )}
      {conjuracao?.prepara && (
        <section className="painel">
          <div className="par">
            <strong>Magias preparadas</strong>
            <strong>{preparadas} de {conjuracao.limite}</strong>
          </div>
          <p className="suave">
            Limite: {conjuracao.metade ? 'metade do nível' : 'nível'} mais{' '}
            {nomeDoAtributo(conjuracao.atributo)}.{' '}
            {visaoDoMestre
              ? 'O jogador só troca depois de um descanso longo. Você pode corrigir quando quiser.'
              : personagem.trocaLiberada
                ? 'Você pode trocar agora, se quiser.'
                : 'A troca é liberada depois de um descanso longo.'}
          </p>
          {preparadas > conjuracao.limite && (
            <p className="aviso">Acima do limite. Desmarque {preparadas - conjuracao.limite}.</p>
          )}
          {podeTrocar && (
            <button type="button" onClick={() => setTela('preparar')}>
              Trocar magias preparadas
            </button>
          )}
          <AjusteAvulso
            personagem={personagem}
            titulo="Ajustar o limite"
            numeros={[{ nome: 'Limite de preparadas', alvo: 'limite-de-preparadas' }]}
          />
        </section>
      )}
      {conjuracao && conjuracao.espacos.length > 0 && (
        <section className="painel">
          <strong>Espaços de magia</strong>
          {conjuracao.espacos.map((total, i) => {
            // No pacto do bruxo, só existe um círculo de espaços.
            if (conjuracao.pacto && i + 1 < conjuracao.espacos.length) return null
            const recurso = `espaco:${i + 1}`
            return (
              <Contador
                key={recurso}
                nome={`${i + 1}º círculo`}
                resta={Math.max(0, total - (personagem.gastos?.[recurso] ?? 0))}
                total={total}
                aoGastar={() => tentar(mudarGasto({ personagemId, recurso, quantos: 1 }))}
                aoDevolver={() => tentar(mudarGasto({ personagemId, recurso, quantos: -1 }))}
              />
            )
          })}
          <p className="suave">
            {conjuracao.pacto
              ? 'Voltam todos no descanso curto ou longo.'
              : 'Voltam todos no descanso longo.'}
          </p>
          <AjusteAvulso
            personagem={personagem}
            titulo="Ajustar os espaços"
            numeros={conjuracao.espacos
              .map((_, i) => ({
                nome: `Espaços do ${i + 1}º círculo`,
                alvo: `espaco:${i + 1}`,
              }))
              .slice(conjuracao.pacto ? -1 : 0)}
          />
        </section>
      )}
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <button type="button" onClick={() => setTela('adicionar')}>Adicionar magia</button>

      {magias.length === 0 && comCargas.length === 0 && (
        <p className="suave">
          Nenhuma magia por enquanto. Se ganhar uma, por um item ou um talento, adicione aqui.
        </p>
      )}
      {circulos.map((circulo) => (
        <Grupo
          key={circulo}
          titulo={circulo === 0 ? 'Truques' : `${circulo}º círculo`}
          nota={circulo === 0 ? 'Sem gasto' : undefined}
        >
          {doCatalogo.filter(({ magia }) => magia!.circulo === circulo).map(linha)}
        </Grupo>
      ))}
      {proprias.length > 0 && <Grupo titulo="Personalizadas">{proprias.map(linha)}</Grupo>}
      {comCargas.map(({ item, dadosDele }) => {
        // Sem cargas, o item lança à vontade ou uma vez por dia, como o texto dele diz.
        const { cargas } = dadosDele
        const total = cargas?.total ?? 0
        const custoDe = (magia: string) => dadosDele.custos?.[magia]?.cargas ?? 1
        const itemId = item._id
        return (
          <Grupo key={itemId} titulo={dadosDele.nome}>
            <section className="painel">
              {cargas ? <Contador
                nome="Cargas"
                resta={total - (item.cargasGastas ?? 0)}
                total={total}
                aoGastar={() => tentar(mudarCargas({ itemId, diferenca: -1 }))}
                aoDevolver={() => tentar(mudarCargas({ itemId, diferenca: 1 }))}
              /> : <p>{dadosDele.resumo}</p>}
              {cargas && <p className="suave">{cargas.voltam}</p>}
              {dadosDele.sintonia && !item.sintonizado && (
                <p className="aviso">Só funciona depois da sintonia, que você marca na aba Mochila.</p>
              )}
            </section>
            {dadosDele.magias?.map((chave) => {
              const magia = catalogo.magias.find((m) => m.chave === chave)
              const id = `${itemId}:${chave}`
              return (
                magia && (
                  <Linha
                    key={id}
                    nome={magia.nome}
                    detalhe={resumoCurto(magia)}
                    aberta={aberta === id}
                    aoTocar={() => setAberta(aberta === id ? '' : id)}
                  >
                    <Explicacao magia={magia} semComponentes />
                    <p><strong>{dadosDele.resumo}</strong></p>
                    {cargas && <button
                      type="button"
                      disabled={total - (item.cargasGastas ?? 0) < custoDe(chave)}
                      onClick={() => tentar(mudarCargas({ itemId, diferenca: -custoDe(chave) }))}
                    >
                      Gastar {custoDe(chave)} {custoDe(chave) === 1 ? 'carga' : 'cargas'}
                    </button>}
                    {cargas && dadosDele.custos?.[chave]?.sobeAte && (
                      <p>Para sair mais forte, gaste outra carga por círculo a mais, no contador acima.</p>
                    )}
                  </Linha>
                )
              )
            })}
          </Grupo>
        )
      })}
    </>
  )
}

/** Uma magia que não gasta espaço. Sem contador, é à vontade. */
type Uso = {
  nome: string
  texto: string
  custo: number
  /** Gastando mais, em que círculos ela também sai. */
  maiores?: { circulo: number; custo: number }[]
  contador?: { recurso: string; total: number; resta: number; voltaNo: 'curto' | 'longo' }
}

const resumoCurto = (magia: Magia) =>
  `${magia.tempo}, ${magia.alcance.charAt(0).toLowerCase()}${magia.alcance.slice(1)}`

function Explicacao({
  magia,
  semComponentes,
  ritual,
}: {
  magia: Magia
  semComponentes?: boolean
  /** Nem toda classe sabe conjurar rituais. */
  ritual?: string
}) {
  const { verbal, somatico, material, precoDoMaterial, consomeMaterial } = magia.componentes
  const custo = precoDoMaterial
    ? `, de ${escreverPreco(precoDoMaterial)}${consomeMaterial ? ', gasto ao conjurar' : ''}`
    : ''
  const componentes = [
    verbal && 'verbal',
    somatico && 'somático',
    material && `material (${material}${custo})`,
  ].filter((c) => typeof c === 'string')
  return (
    <>
      <p>{magia.resumo}</p>
      {magia.emNivelMaior && (
        <p>
          <strong>{magia.circulo === 0 ? 'Em níveis altos:' : 'Em círculo maior:'}</strong>{' '}
          {magia.emNivelMaior}
        </p>
      )}
      <p>
        <strong>Duração:</strong> {magia.duracao.toLowerCase()}
        {magia.concentracao && !/concentra/i.test(magia.duracao) ? ', com concentração' : ''}.
      </p>
      <p>
        <strong>Componentes:</strong>{' '}
        {semComponentes ? 'nenhum, porque a magia vem de um item' : juntar(componentes)}.
      </p>
      {magia.ritual && ritual && <p><strong>Ritual:</strong> {ritual}</p>}
    </>
  )
}

function LinhaDaMagia(props: {
  guardada: Guardada
  magia: Magia | undefined
  nome: string
  dados: Dados
  ficha: FichaMontada
  uso?: Uso
  deGraca?: Uso
  soRitual: boolean
  espacos: number[]
  semFoco: boolean
  aberta: boolean
  aoTocar: () => void
  removidos: ReturnType<typeof useRemovidos>
}) {
  const { guardada, magia, nome, dados, espacos } = props
  const { personagem, visaoDoMestre } = dados
  const conjurar = useMutation(api.poderes.conjurar)
  const concentrar = useMutation(api.estados.concentrar)
  const mudarGasto = useMutation(api.poderes.mudarGasto)
  const remover = useMutation(api.poderes.removerMagia)
  const devolver = useMutation(api.poderes.devolverMagia)
  const [escolhendo, setEscolhendo] = useState(false)
  const [gastou, setGastou] = useState(0)
  const [erro, setErro] = useState('')

  const magiaId = guardada._id
  const circulo = magia?.circulo ?? 0
  const naForma =
    personagem.forma && !conjuraNaForma(criteriosDaForma(props.ficha), magia) && personagem.forma.nome
  const naoPreparada = pedePreparo(guardada, magia, props.ficha) && guardada.preparada === 'nao'
  const deItem = guardada.fonte === FONTE_DE_ITEM
  const resta = (c: number) =>
    Math.max(0, espacos[c - 1] - (personagem.gastos?.[`espaco:${c}`] ?? 0))
  const possiveis = espacos.map((_, i) => i + 1).filter((c) => c >= circulo && espacos[c - 1] > 0)
  const { conjuracao, classe, subclasse } = props.ficha
  const daClasse = [classe?.nome, subclasse?.nome].includes(guardada.fonte)
  // O bruxo só conjura rituais pelo familiar do pacto ou pelo Livro de segredos antigos.
  const pelaOpcao =
    !!conjuracao?.pacto &&
    (conjuracao.sempre.includes(guardada.magia) ||
      props.ficha.partes.some((p) =>
        p.efeitos.some((e) => e.tipo === 'habilidade' && e.habilidade === 'livro-de-segredos-antigos'),
      ))
  const ritual =
    (conjuracao?.ritual || pelaOpcao) && daClasse && !props.soRitual
      ? conjuracao?.grimorio
        ? 'leva 10 minutos a mais, não gasta espaço e não precisa estar preparada.'
        : 'leva 10 minutos a mais e não gasta espaço.'
      : undefined

  async function tentar(acao: Promise<unknown>) {
    setErro('')
    try {
      await acao
      return true
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
      return false
    }
  }

  async function gastar(c: number) {
    if (await tentar(conjurar({ magiaId, circulo: c }))) {
      setGastou(c)
      setEscolhendo(false)
    }
  }

  async function desfazer() {
    const recurso = `espaco:${gastou}`
    if (await tentar(mudarGasto({ personagemId: personagem._id, recurso, quantos: -1 }))) {
      setGastou(0)
    }
  }

  async function aoRemover() {
    if (await tentar(remover({ magiaId }))) {
      props.removidos.lembrar({ nome, devolver: () => devolver({ magiaId }) })
    }
  }

  function semEspaco({ nome: deOnde, texto, custo, contador, maiores = [] }: Uso) {
    if (!contador) return <p>Não gasta espaço de magia: use à vontade, no {circulo}º círculo.</p>
    const { recurso, total, resta: restam, voltaNo } = contador
    const mudar = (quantos: number) =>
      tentar(mudarGasto({ personagemId: personagem._id, recurso, quantos }))
    return (
      <>
        {custo === 1 && texto && <p>{texto}</p>}
        <p>
          {custo > 1
            ? `Não gasta espaço de magia: gasta ${custo} de ${deOnde}. Você tem ${restam} de ${total}.`
            : `Não gasta espaço de magia: ${restam} de ${total} ${total === 1 ? 'uso' : 'usos'}.`}{' '}
          Volta no descanso {voltaNo === 'curto' ? 'curto ou longo' : 'longo'}.
        </p>
        <span className="acoes">
          <button type="button" disabled={restam < custo} onClick={() => mudar(custo)}>
            {custo > 1 ? `Gastar ${custo}` : 'Gastar uso'}
          </button>
          {maiores.map((m) => (
            <button
              key={m.circulo}
              type="button"
              className="vazado"
              disabled={restam < m.custo}
              onClick={() => mudar(m.custo)}
            >
              Gastar {m.custo} ({m.circulo}º círculo)
            </button>
          ))}
          {restam + custo <= total && (
            <button type="button" className="vazado" onClick={() => mudar(-custo)}>
              Devolver
            </button>
          )}
        </span>
      </>
    )
  }

  function comoConjurar() {
    if (naForma) {
      return (
        <div className="bloqueio">
          <strong>Na forma de {naForma} não dá para conjurar esta magia</strong>
          <p>Volte à sua forma primeiro. Se já estava concentrado em uma, ela continua.</p>
        </div>
      )
    }
    if (naoPreparada) {
      return (
        <div className="bloqueio">
          <strong>Esta magia não está preparada hoje</strong>
          <p>
            {magia?.ritual && conjuracao?.grimorio
              ? 'Hoje, você só pode conjurá-la como ritual. Troque as preparadas depois de um descanso longo.'
              : 'Você não pode conjurá-la agora. Troque as preparadas depois de um descanso longo.'}
          </p>
        </div>
      )
    }
    if (props.semFoco) {
      return (
        <div className="bloqueio">
          <strong>Falta um foco ou uma bolsa de componentes</strong>
          <p>Esta magia usa materiais. Você não pode conjurá-la sem um dos dois na mochila.</p>
        </div>
      )
    }
    if (circulo === 0) return null
    if (props.soRitual) {
      return (
        <p>
          {conjuracao?.pacto && daClasse ? 'Está no Livro das Sombras: você' : 'Você'} só a conjura
          como ritual, com 10 minutos a mais e sem gastar espaço.
        </p>
      )
    }
    if (props.uso) return semEspaco(props.uso)
    if (deItem) return <p>Vem de um item: não gasta espaço de magia.</p>
    if (possiveis.length === 0) {
      return (
        <p>
          {espacos.length === 0
            ? 'Sua classe não tem espaços de magia.'
            : `Você ainda não tem espaços do ${circulo}º círculo.`}{' '}
          Combine com o mestre como esta magia é usada.
        </p>
      )
    }
    return (
      <>
        {props.deGraca && semEspaco(props.deGraca)}
        <button type="button" aria-expanded={escolhendo} onClick={() => setEscolhendo(!escolhendo)}>
          Gastar espaço
        </button>
        {escolhendo && (
          <div className="grupo" role="group" aria-label="Em qual círculo">
            <strong>Em qual círculo?</strong>
            {possiveis.map((c) => (
              <button
                key={c}
                type="button"
                className="circulo"
                disabled={resta(c) === 0}
                onClick={() => gastar(c)}
              >
                <span>
                  {c}º círculo
                  <span>
                    {c === circulo ? 'Efeito normal' : (magia?.emNivelMaior ?? 'Mesmo efeito')}
                  </span>
                </span>
                <span>{resta(c) === 0 ? 'Acabou' : `${resta(c)} de ${espacos[c - 1]}`}</span>
              </button>
            ))}
          </div>
        )}
        {gastou > 0 && !escolhendo && (
          <div className="par" role="status">
            <span>Gastou 1 espaço do {gastou}º círculo.</span>
            <button type="button" className="vazado" onClick={desfazer}>Desfazer</button>
          </div>
        )}
      </>
    )
  }

  const detalhe = [
    magia ? resumoCurto(magia) : guardada.fonte,
    naoPreparada && 'não preparada',
    guardada.propria && 'personalizado',
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <Linha
      nome={nome}
      marca={visaoDoMestre && !!guardada.foraDasRegras}
      apagada={naoPreparada || !!naForma}
      detalhe={detalhe}
      aberta={props.aberta}
      aoTocar={() => {
        props.aoTocar()
        setEscolhendo(false)
        setGastou(0)
        setErro('')
      }}
    >
      {magia ? (
        <Explicacao magia={magia} semComponentes={deItem} ritual={ritual} />
      ) : (
        guardada.propria?.resumo && <p className="livre">{guardada.propria.resumo}</p>
      )}
      <p>
        <strong>
          {guardada.fonte === 'Outra' ? 'De outra fonte' : `Vem de ${guardada.fonte}`}
          {circulo > 0 && guardada.preparada === 'sempre' && !guardada.foraDasRegras
            ? conjuracao?.prepara && daClasse && !props.uso
              ? '. Sempre preparada, fora do limite'
              : conjuracao && daClasse && !props.uso
                ? '. Você conhece esta magia e não precisa preparar'
                : ''
            : conjuracao?.sempre.includes(guardada.magia) && daClasse
              ? '. Sempre preparada, fora do limite'
              : guardada.preparada === 'sim'
              ? '. Preparada para hoje'
              : ''}
          .
        </strong>
      </p>
      {guardada.foraDasRegras && <p><strong>{guardada.foraDasRegras}</strong></p>}
      {comoConjurar()}
      {magia?.concentracao && !naoPreparada && !naForma && (
        personagem.concentracao?.magia === magia.chave ? (
          <p><strong>Você está se concentrando nela agora.</strong></p>
        ) : (
          <>
            {personagem.concentracao && (
              <p>
                <strong>Conjurar esta encerra {personagem.concentracao.nome}</strong>, porque só dá
                para se concentrar em uma magia por vez.
              </p>
            )}
            <button
              type="button"
              className="vazado"
              onClick={() => tentar(concentrar({ personagemId: personagem._id, magia: magia.chave }))}
            >
              Já conjurei: marcar a concentração
            </button>
          </>
        )
      )}
      {erro && <p role="alert"><strong>{erro}</strong></p>}
      <button type="button" className="remover" onClick={aoRemover}>Remover da ficha</button>
    </Linha>
  )
}

export default Magias
