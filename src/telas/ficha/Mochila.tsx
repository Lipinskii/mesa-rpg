import { useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Doc } from '../../../convex/_generated/dataModel'
import type { Catalogo } from '../../../convex/regras/ficha'
import {
  LIMITE_DE_SINTONIA,
  dadosDoItem,
  emUsoDe,
  maosDoItem,
  nomeComBonus,
  numerosDaMesa,
  tipoDoItem,
} from '../../../convex/regras/mesa'
import type { DadosDoItem } from '../../../convex/regras/mesa'
import { descreverItem, emQuilos, nomeDaCategoria } from '../../../convex/regras/textos'
import { ajustesDe } from '../../../convex/regras/ajustes'
import { mensagemDeErro } from '../../erros'
import { Ajustes } from './Ajustes'
import AdicionarItem from './AdicionarItem'
import AvisoDeRemovido from './AvisoDeRemovido'
import { Dinheiro, Peso } from './Dinheiro'
import { Grupo, Linha } from './Linha'
import { useRemovidos } from './useRemovidos'

type ItemGuardado = Doc<'itensDoPersonagem'>
type Saida = { nome: string; guardar: ItemGuardado['_id'][] }

function Mochila(props: {
  personagem: Doc<'personagens'>
  itens: ItemGuardado[]
  catalogo: Catalogo
  numeros: ReturnType<typeof numerosDaMesa>
  conjura: boolean
  visaoDoMestre: boolean
  ehMestre: boolean
}) {
  const { personagem, itens, catalogo, numeros } = props
  const devolver = useMutation(api.mochila.devolver)
  const [adicionando, setAdicionando] = useState(false)
  const [aberto, setAberto] = useState('')
  const removidos = useRemovidos()

  if (adicionando) {
    return (
      <AdicionarItem
        personagemId={personagem._id}
        catalogo={catalogo}
        ehMestre={props.ehMestre}
        aoFechar={() => {
          setAdicionando(false)
          // Volta para o começo da mochila, e não para o meio da lista.
          document.querySelector('.abas')?.scrollIntoView()
        }}
      />
    )
  }

  const linhas = itens
    .map((item) => {
      const dados = dadosDoItem(item, catalogo)
      return { item, dados, nome: nomeComBonus(dados?.nome ?? 'Item fora do catálogo', item.bonus) }
    })
    .sort((a, b) => a.nome.localeCompare(b.nome))
  const mostrar = (usados: boolean) =>
    linhas
      .filter(({ item }) => item.emUso === usados)
      .map(({ item, dados, nome }) => (
        <LinhaDoItem
          key={item._id}
          personagem={personagem}
          visaoDoMestre={props.visaoDoMestre}
          item={item}
          dados={dados}
          nome={nome}
          linhas={linhas}
          catalogo={catalogo}
          sintonizados={numeros.sintonizados}
          conjura={props.conjura}
          aberta={aberto === item._id}
          aoTocar={() => setAberto(aberto === item._id ? '' : item._id)}
          aoRemover={() =>
            removidos.lembrar({ nome, devolver: () => devolver({ itemId: item._id }) })
          }
        />
      ))
  const emUso = mostrar(true)
  const guardados = mostrar(false)

  return (
    <>
      <AvisoDeRemovido removidos={removidos} />
      <Dinheiro personagemId={personagem._id} moedas={personagem.dinheiro} />
      <Peso personagem={personagem} peso={numeros.peso} forca={numeros.atributos[0].valor} />
      <button type="button" onClick={() => setAdicionando(true)}>Adicionar item</button>
      <Grupo titulo="Em uso">
        {emUso.length > 0 ? emUso : <p className="suave">Nada nas mãos nem no corpo.</p>}
      </Grupo>
      <Grupo titulo="Guardado">
        {guardados.length > 0 ? guardados : <p className="suave">Nada guardado.</p>}
      </Grupo>
    </>
  )
}

function LinhaDoItem(props: {
  personagem: Doc<'personagens'>
  visaoDoMestre: boolean
  item: ItemGuardado
  dados: DadosDoItem | undefined
  nome: string
  linhas: { item: ItemGuardado; dados: DadosDoItem | undefined; nome: string }[]
  catalogo: Catalogo
  sintonizados: number
  conjura: boolean
  aberta: boolean
  aoTocar: () => void
  aoRemover: () => void
}) {
  const { personagem, item, dados, nome, linhas, catalogo, sintonizados } = props
  const usar = useMutation(api.mochila.usar)
  const mudarQuantidade = useMutation(api.mochila.mudarQuantidade)
  const mudarBonus = useMutation(api.mochila.mudarBonus)
  const sintonizar = useMutation(api.mochila.sintonizar)
  const remover = useMutation(api.mochila.remover)
  const [erro, setErro] = useState('')
  const [saidas, setSaidas] = useState<{ quantas: number; opcoes: Saida[] } | null>(null)

  const itemId = item._id
  const alvo = `arma:${itemId}`
  const tipo = tipoDoItem(dados)
  const usadas = emUsoDe(item)
  const maos = maosDoItem(dados)
  const podeDuas = tipo === 'arma' && maos === 1 && item.quantidade > 1

  async function tentar(acao: Promise<unknown>) {
    setErro('')
    setSaidas(null)
    try {
      await acao
      return true
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
      return false
    }
  }

  /** O que dá para guardar para abrir espaço: um dos itens da mão, ou todos. */
  function saidasPara(quantas: number): Saida[] {
    const naMao = linhas.filter((l) => l.item._id !== itemId && l.item.emUso && maosDoItem(l.dados))
    const ocupadas = naMao.reduce((n, l) => n + maosDoItem(l.dados) * emUsoDe(l.item), 0)
    const falta = ocupadas + maos * quantas - 2
    const escudos = naMao.filter((l) => tipo === 'escudo' && tipoDoItem(l.dados) === 'escudo')
    if (escudos.length > 0) {
      return escudos.map((l) => ({ nome: `Guardar ${l.nome} e usar`, guardar: [l.item._id] }))
    }
    const bastaUm = naMao.filter((l) => maosDoItem(l.dados) * emUsoDe(l.item) >= falta)
    if (bastaUm.length > 0) {
      return bastaUm.map((l) => ({
        nome: `Guardar ${falta === 1 && emUsoDe(l.item) === 2 ? 'uma ' : ''}${l.nome} e usar`,
        guardar: [l.item._id],
      }))
    }
    return [{ nome: 'Guardar os dois e usar', guardar: naMao.map((l) => l.item._id) }]
  }

  async function passarAUsar(quantas: number) {
    const opcoes = quantas > usadas && maos > 0 ? saidasPara(quantas) : []
    if (!(await tentar(usar({ itemId, quantas }))) && opcoes[0]?.guardar.length) {
      setSaidas({ quantas, opcoes })
    }
  }

  async function aoRemover() {
    if (await tentar(remover({ itemId }))) props.aoRemover()
  }

  const descricao = dados ? descreverItem(dados) : ''
  const bonus = item.bonus ?? 0
  const valorDaProtecao = !dados?.ca
    ? undefined
    : 'bonus' in dados.ca
      ? `+${dados.ca.bonus + bonus} CA`
      : `CA ${dados.ca.base + bonus}`
  const semEfeito =
    !!dados?.bonus?.semArmaduraNemEscudo &&
    usadas > 0 &&
    linhas.some((l) => l.item.emUso && ['armadura', 'escudo'].includes(tipoDoItem(l.dados)))
  const categoria = dados ? nomeDaCategoria(dados.categoria, catalogo) : ''
  const detalhe = [
    usadas > 1 ? 'Uma em cada mão' : usadas === 1 && item.quantidade > 1 ? 'Só 1 em uso' : categoria,
    item.sintonizado && 'sintonizado',
    item.proprio && 'personalizado',
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <Linha
      nome={nome}
      detalhe={detalhe}
      lapis={props.visaoDoMestre && ajustesDe(personagem.ajustes, alvo).length > 0}
      direita={
        item.quantidade === 0 ? 'Acabou' : item.quantidade > 1 ? `${item.quantidade}×` : valorDaProtecao
      }
      aberta={props.aberta}
      aoTocar={() => {
        props.aoTocar()
        setErro('')
        setSaidas(null)
      }}
    >
      {descricao && (
        <p><strong>{descricao.charAt(0).toUpperCase() + descricao.slice(1)}.</strong></p>
      )}
      {dados?.resumo && <p className="livre">{dados.resumo}</p>}
      {bonus > 0 && <p>O +{bonus} mágico soma por cima disso.</p>}
      {semEfeito && <p><strong>Sem efeito agora: você usa armadura ou escudo.</strong></p>}
      <p>
        <strong>Peso:</strong>{' '}
        {dados?.peso === undefined
          ? 'não informado.'
          : item.quantidade > 1
            ? `${emQuilos(dados.peso * item.quantidade)}, somando ${item.quantidade}.`
            : `${emQuilos(dados.peso)}.`}
      </p>

      {dados?.sintonia && (
        <>
          {dados.soConjurador && !props.conjura && (
            <p><strong>Pelas regras, só um conjurador sintoniza. O app só avisa.</strong></p>
          )}
          <p>
            {item.sintonizado
              ? 'Sintonizado.'
              : 'Só funciona depois de sintonizar: passe um descanso curto com o item.'}{' '}
            Você tem {sintonizados} de {LIMITE_DE_SINTONIA}.
            {sintonizados > LIMITE_DE_SINTONIA && ' Passou do limite das regras.'}
            {!item.sintonizado &&
              sintonizados >= LIMITE_DE_SINTONIA &&
              ' Pelas regras, não cabe mais um. O app só avisa: combine com o mestre.'}
          </p>
          <button
            type="button"
            className={item.sintonizado ? 'vazado' : undefined}
            onClick={() => tentar(sintonizar({ itemId, sintonizado: !item.sintonizado }))}
          >
            {item.sintonizado ? 'Encerrar a sintonia' : 'Sintonizar'}
          </button>
        </>
      )}

      {tipo !== 'outro' && item.quantidade > 0 && (
        <div className="acoes">
          {usadas === 0 && (
            <button type="button" onClick={() => passarAUsar(1)}>
              {tipo === 'armadura' || tipo === 'vestivel' ? 'Vestir' : 'Usar'}
            </button>
          )}
          {podeDuas && usadas === 1 && (
            <button type="button" onClick={() => passarAUsar(2)}>Usar outra na outra mão</button>
          )}
          {usadas === 2 && (
            <button type="button" onClick={() => passarAUsar(1)}>Guardar uma</button>
          )}
          {usadas > 0 && (
            <button type="button" className="vazado" onClick={() => passarAUsar(0)}>
              {usadas === 2 ? 'Guardar as duas' : 'Guardar'}
            </button>
          )}
        </div>
      )}
      {erro && (
        <div className="bloqueio" role="alert">
          <strong>{erro}</strong>
          {saidas?.opcoes.map((saida) => (
            <button
              key={saida.nome}
              type="button"
              onClick={() => tentar(usar({ itemId, quantas: saidas.quantas, guardar: saida.guardar }))}
            >
              {saida.nome}
            </button>
          ))}
        </div>
      )}

      <div className="contador">
        Quantidade
        <span>
          <button
            type="button"
            aria-label={`Tirar 1 de ${nome}`}
            disabled={item.quantidade === 0}
            onClick={() => tentar(mudarQuantidade({ itemId, diferenca: -1 }))}
          >
            −
          </button>
          <output>{item.quantidade}</output>
          <button
            type="button"
            aria-label={`Somar 1 em ${nome}`}
            onClick={() => tentar(mudarQuantidade({ itemId, diferenca: 1 }))}
          >
            +
          </button>
        </span>
      </div>

      {(tipo === 'arma' || tipo === 'armadura' || tipo === 'escudo') && (
        <div role="group" aria-label="Bônus mágico">
          <strong>Bônus mágico</strong>
          <div className="bonus">
            {[0, 1, 2, 3].map((valor) => (
              <button
                key={valor}
                type="button"
                aria-pressed={bonus === valor}
                onClick={() => tentar(mudarBonus({ itemId, bonus: valor }))}
              >
                {valor ? `+${valor}` : 'Nenhum'}
              </button>
            ))}
          </div>
          {item.quantidade > 1 && <p>Vale para as {item.quantidade} unidades.</p>}
        </div>
      )}

      {tipo === 'arma' && <Ajustes personagem={personagem} alvo={alvo} />}

      <button type="button" className="remover" onClick={aoRemover}>Remover da ficha</button>
    </Linha>
  )
}

export default Mochila
