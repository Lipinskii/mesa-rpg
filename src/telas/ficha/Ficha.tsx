import { useState } from 'react'
import { useQuery, useQuery_experimental } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { Link } from 'react-router'
import { api } from '../../../convex/_generated/api'
import { montarFicha } from '../../../convex/regras/ficha'
import type { Catalogo, FichaMontada } from '../../../convex/regras/ficha'
import { numerosDaMesa } from '../../../convex/regras/mesa'
import {
  comSinal,
  descreverEfeito,
  juntar,
  nomeDaMedida,
  nomeDe,
  nomeDoAtributo,
} from '../../../convex/regras/textos'
import { mensagemDeErro } from '../../erros'
import { Grupo, Linha } from './Linha'
import Mochila from './Mochila'
import Vida from './Vida'
import { ACOES, USOS_DAS_PERICIAS, USOS_DOS_ATRIBUTOS } from './usos'
import './ficha.css'

type Dados = FunctionReturnType<typeof api.fichas.ver>
type Numeros = ReturnType<typeof numerosDaMesa>

const ABAS = ['Ficha', 'Perícias', 'Habilidades', 'Magias', 'Mochila'] as const

function Ficha({ id }: { id: string }) {
  const resposta = useQuery_experimental({ query: api.fichas.ver, args: { personagemId: id } })
  if (resposta.status === 'pending') return <p>Carregando…</p>
  if (resposta.status === 'error') {
    return (
      <>
        <p className="aviso" role="alert">{mensagemDeErro(resposta.error)}</p>
        <Link to="/">Voltar para o início</Link>
      </>
    )
  }
  return <ComCatalogo dados={resposta.data} />
}

function ComCatalogo({ dados }: { dados: Dados }) {
  const catalogo = useQuery(api.catalogo.paraCriacao, {
    campanhaId: dados.personagem.campanhaId,
  })
  if (!catalogo) return <p>Carregando…</p>
  return <Aberta dados={dados} catalogo={catalogo} />
}

function Aberta({ dados, catalogo }: { dados: Dados; catalogo: Catalogo }) {
  const { personagem, visaoDoMestre, campanha } = dados
  const [aba, setAba] = useState<(typeof ABAS)[number]>('Ficha')
  const [topo, setTopo] = useState('')
  const ficha = montarFicha(personagem, catalogo)
  const numeros = numerosDaMesa(personagem, ficha, dados.itens, catalogo)
  const maximo = ficha.pv ?? 1

  const quadros = [
    {
      nome: 'Armadura (CA)',
      valor: String(numeros.ca.valor),
      uso: 'O ataque do inimigo precisa igualar ou passar este número para acertar você.',
      origem: numeros.ca.origem,
    },
    {
      nome: 'Iniciativa',
      valor: comSinal(numeros.iniciativa.valor),
      uso: 'Role 1d20 e some, no começo do combate. Quem tira mais age primeiro.',
      origem: numeros.iniciativa.origem,
    },
    {
      nome: 'Deslocamento',
      valor: nomeDaMedida(numeros.deslocamento.valor),
      uso: 'Quanto você anda no seu turno. Correr usa a ação e dobra a distância.',
      origem: numeros.deslocamento.origem,
    },
  ]
  const quadro = quadros.find((q) => q.nome === topo)

  return (
    <div className="ficha">
      <div>
        <Link to={visaoDoMestre && campanha ? `/campanha/${campanha.id}` : '/'} className="voltar">
          {visaoDoMestre && campanha ? campanha.nome : 'Meus personagens'}
        </Link>
        <h1>{personagem.nome}</h1>
        <p className="suave">
          {[ficha.raca?.nome, ficha.classe?.nome, `nível ${personagem.nivel}`]
            .filter(Boolean)
            .join(', ')}
        </p>
        {visaoDoMestre && <p className="suave">Ficha de {dados.jogador}. Você vê como mestre.</p>}
      </div>

      <section className="painel">
        <Vida
          personagemId={personagem._id}
          pv={Math.min(personagem.pvAtual ?? maximo, maximo)}
          maximo={maximo}
          temporarios={personagem.pvTemporario ?? 0}
          dadosDeVida={`${personagem.nivel} de ${personagem.nivel}, d${ficha.classe?.dadoDeVida ?? 0}`}
          origem={origemDoPv(personagem.metodoPv, personagem.nivel, ficha)}
        />
        <div className="tres">
          {quadros.map((q) => (
            <button
              key={q.nome}
              type="button"
              className="quadro"
              aria-expanded={topo === q.nome}
              onClick={() => setTopo(topo === q.nome ? '' : q.nome)}
            >
              <strong>{q.valor}</strong>
              <span className="suave">{q.nome}</span>
            </button>
          ))}
        </div>
        {quadro && (
          <div className="caixa">
            <p><strong>{quadro.nome}: {quadro.valor}</strong></p>
            <p>{quadro.uso}</p>
            <p><strong>{quadro.origem}</strong></p>
          </div>
        )}
        {numeros.ca.avisos.map((aviso) => (
          <p key={aviso} className="aviso">{aviso}</p>
        ))}
      </section>

      <div className="abas" role="group" aria-label="Partes da ficha">
        {ABAS.map((nome) => (
          <button key={nome} type="button" aria-pressed={aba === nome} onClick={() => setAba(nome)}>
            {nome}
          </button>
        ))}
      </div>

      {aba === 'Ficha' && <AbaFicha numeros={numeros} mudancas={dados.mudancas} />}
      {aba === 'Perícias' && <AbaPericias numeros={numeros} ficha={ficha} catalogo={catalogo} />}
      {aba === 'Habilidades' && <AbaHabilidades ficha={ficha} catalogo={catalogo} />}
      {aba === 'Magias' && <AbaMagias ficha={ficha} dados={dados} catalogo={catalogo} />}
      {aba === 'Mochila' && (
        <>
          <Dinheiro moedas={personagem.dinheiro} />
          <Mochila itens={dados.itens} catalogo={catalogo} />
        </>
      )}
    </div>
  )
}

function origemDoPv(metodo: string | undefined, nivel: number, ficha: FichaMontada) {
  const dado = `d${ficha.classe?.dadoDeVida}`
  const constituicao = `${comSinal(ficha.mod('constituicao'))} de Constituição por nível`
  if (nivel === 1) return `Máximo: o ${dado} inteiro no nível 1 e ${constituicao}.`
  const depois = metodo === 'rolagem' ? 'o que você rolou' : 'a média'
  return `Máximo: o ${dado} inteiro no nível 1, ${depois} nos seguintes e ${constituicao}.`
}

function AbaFicha({ numeros, mudancas }: { numeros: Numeros; mudancas: Dados['mudancas'] }) {
  const [atributo, setAtributo] = useState('')
  const [ataque, setAtaque] = useState('')
  const [historico, setHistorico] = useState(false)
  const escolhido = numeros.atributos.find((a) => a.chave === atributo)

  return (
    <>
      <Grupo titulo="Atributos">
        <div className="tres">
          {numeros.atributos.map((a) => (
            <button
              key={a.chave}
              type="button"
              className="quadro atributo-ficha"
              aria-expanded={atributo === a.chave}
              onClick={() => setAtributo(atributo === a.chave ? '' : a.chave)}
            >
              <span>{a.nome}</span>
              <strong>{comSinal(a.mod)}</strong>
              <span className="suave">valor {a.valor}</span>
            </button>
          ))}
        </div>
        {escolhido && (
          <div className="caixa">
            <p><strong>{escolhido.nome} {comSinal(escolhido.mod)}</strong></p>
            <p>{USOS_DOS_ATRIBUTOS[escolhido.chave]}</p>
            <p><strong>{escolhido.origem}</strong></p>
            <p>
              <strong>Teste de resistência: {comSinal(escolhido.resistencia)}</strong>{' '}
              ({escolhido.resistenciaTreinada ? 'com' : 'sem'} proficiência)
            </p>
          </div>
        )}
      </Grupo>

      <Grupo titulo="Ataques">
        {numeros.ataques.map((a) => (
          <div key={a.chave} className="linha-ficha">
            <button
              type="button"
              className="ataque"
              aria-expanded={ataque === a.chave}
              onClick={() => setAtaque(ataque === a.chave ? '' : a.chave)}
            >
              <strong>{a.nome}</strong>
              {a.acaoBonus && (
                <span className="suave">Com a ação bônus, depois de atacar com a outra arma</span>
              )}
              <span className="par">
                <span className="suave">Para acertar</span>
                <strong>{a.acerto}</strong>
              </span>
              <span className="par">
                <span className="suave">{a.duasMaos ? 'Dano com uma mão' : 'Dano'}</span>
                <strong>{a.dano} de {a.tipoDeDano}</strong>
              </span>
              {a.duasMaos && (
                <span className={a.duasMaos.aviso ? 'par apagado' : 'par'}>
                  <span className="suave">Com duas mãos</span>
                  <strong>{a.duasMaos.dano} de {a.tipoDeDano}</strong>
                </span>
              )}
              {a.duasMaos?.aviso && <span className="aviso">{a.duasMaos.aviso}</span>}
            </button>
            {ataque === a.chave && (
              <div className="caixa">
                <p>{a.uso}</p>
                <p><strong>{a.origem}</strong></p>
              </div>
            )}
          </div>
        ))}
        {numeros.notaDosAtaques && <p className="suave">{numeros.notaDosAtaques}</p>}
      </Grupo>

      {mudancas.length > 0 && (
        <div>
          <button
            type="button"
            className="discreto-texto"
            aria-expanded={historico}
            onClick={() => setHistorico(!historico)}
          >
            Mudanças feitas pelo mestre
          </button>
          {historico && (
            <ul className="historico">
              {mudancas.map((m) => (
                <li key={m._id}>
                  <span>{m.campo}: de {m.de} para {m.para}</span>
                  <span>
                    {new Date(m.quando).toLocaleString('pt-BR', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  )
}

function AbaPericias(props: { numeros: Numeros; ficha: FichaMontada; catalogo: Catalogo }) {
  const [aberta, setAberta] = useState('')
  const { numeros, ficha, catalogo } = props
  const mostrar = (treinada: boolean) =>
    numeros.pericias
      .filter((p) => p.treinada === treinada)
      .map((p) => (
        <Linha
          key={p.chave}
          nome={p.nome}
          detalhe={p.atributo}
          direita={comSinal(p.bonus)}
          aberta={aberta === p.chave}
          aoTocar={() => setAberta(aberta === p.chave ? '' : p.chave)}
        >
          <p>{USOS_DAS_PERICIAS[p.chave]}</p>
          <p><strong>{p.origem}</strong></p>
        </Linha>
      ))

  return (
    <>
      <Grupo titulo="Treinadas" nota="Role 1d20 e some">{mostrar(true)}</Grupo>
      <p>
        Percepção passiva: <strong>{numeros.percepcaoPassiva}</strong>{' '}
        <span className="suave">O que você nota sem procurar.</span>
      </p>
      <Grupo titulo="Sem treino">{mostrar(false)}</Grupo>
      {ficha.idiomas.length > 0 && (
        <Grupo titulo="Idiomas"><p>{juntar(ficha.idiomas)}.</p></Grupo>
      )}
      {ficha.proficiencias.length > 0 && (
        <Grupo titulo="Outras proficiências">
          <p>
            {juntar(
              ficha.proficiencias.map((chave) =>
                ficha.especialistas.has(chave)
                  ? `${nomeDe(chave, catalogo)} (especialização)`
                  : nomeDe(chave, catalogo),
              ),
            )}
            .
          </p>
        </Grupo>
      )}
    </>
  )
}

function AbaHabilidades({ ficha, catalogo }: { ficha: FichaMontada; catalogo: Catalogo }) {
  const [aberta, setAberta] = useState('')
  const origens = [...new Set(ficha.partes.map((parte) => parte.origem))].reverse()

  return origens.map((origem) => {
    const efeitos = ficha.partes
      .filter((parte) => parte.origem === origem)
      .flatMap((parte) => parte.efeitos)
      .filter((e) => e.tipo === 'habilidade' || e.tipo === 'texto')
    if (efeitos.length === 0) return null
    return (
      <Grupo key={origem} titulo={origem}>
        {efeitos.map((efeito) => {
          const { nome, texto } = descreverEfeito(efeito, catalogo)
          const habilidade =
            efeito.tipo === 'habilidade'
              ? catalogo.habilidades.find((h) => h.chave === efeito.habilidade)
              : undefined
          const chave = `${origem}:${nome}`
          return (
            <Linha
              key={chave}
              nome={nome}
              detalhe={ACOES[habilidade?.acao ?? 'passiva']}
              aberta={aberta === chave}
              aoTocar={() => setAberta(aberta === chave ? '' : chave)}
            >
              <p>{texto}</p>
            </Linha>
          )
        })}
      </Grupo>
    )
  })
}

function AbaMagias(props: { ficha: FichaMontada; dados: Dados; catalogo: Catalogo }) {
  const [aberta, setAberta] = useState('')
  const { ficha, dados, catalogo } = props
  const magias = dados.magias.flatMap((minha) => {
    const magia = catalogo.magias.find((m) => m.chave === minha.magia)
    return magia ? [{ minha, magia }] : []
  })
  if (magias.length === 0) {
    return (
      <Grupo titulo="Nenhuma magia">
        <p className="suave">Sua raça e sua classe não dão magias neste nível.</p>
      </Grupo>
    )
  }
  const circulos = [...new Set(magias.map(({ magia }) => magia.circulo))].sort((a, b) => a - b)

  return (
    <>
      <p>
        {ficha.cds.map(({ atributo, cd }) => (
          <span key={atributo} className="par">
            <span className="suave">Com {nomeDoAtributo(atributo)}</span>
            <strong>CD {cd}, ataque {comSinal(cd - 8)}</strong>
          </span>
        ))}
      </p>
      {circulos.map((circulo) => {
        const espacos = ficha.conjuracao?.espacos[circulo - 1]
        return (
          <Grupo
            key={circulo}
            titulo={circulo === 0 ? 'Truques' : `${circulo}º círculo`}
            nota={circulo === 0 ? 'Sem gasto' : espacos ? `${espacos} espaços por dia` : undefined}
          >
            {magias
              .filter(({ magia }) => magia.circulo === circulo)
              .sort((a, b) => a.magia.nome.localeCompare(b.magia.nome))
              .map(({ minha, magia }) => {
                const { verbal, somatico, material } = magia.componentes
                const componentes = [verbal && 'verbal', somatico && 'somático', material]
                  .filter((c) => typeof c === 'string')
                return (
                  <Linha
                    key={minha._id}
                    nome={magia.nome}
                    detalhe={`${magia.tempo}, ${magia.alcance.charAt(0).toLowerCase()}${magia.alcance.slice(1)}`}
                    aberta={aberta === minha._id}
                    aoTocar={() => setAberta(aberta === minha._id ? '' : minha._id)}
                  >
                    <p>{magia.resumo}</p>
                    {magia.emNivelMaior && <p>Em círculo maior: {magia.emNivelMaior}</p>}
                    <p>
                      Duração: {magia.duracao.toLowerCase()}
                      {magia.concentracao && !/concentra/i.test(magia.duracao)
                        ? ', com concentração'
                        : ''}
                      .
                    </p>
                    {componentes.length > 0 && <p>Componentes: {juntar(componentes)}.</p>}
                    <p>
                      <strong>
                        Vem de {minha.fonte}
                        {circulo > 0 && minha.preparada === 'sempre' ? ', sempre preparada' : ''}.
                      </strong>
                    </p>
                  </Linha>
                )
              })}
          </Grupo>
        )
      })}
    </>
  )
}

const MOEDAS = [
  ['platina', 'PL'],
  ['ouro', 'PO'],
  ['electro', 'PE'],
  ['prata', 'PP'],
  ['cobre', 'PC'],
] as const

function Dinheiro({ moedas }: { moedas: Dados['personagem']['dinheiro'] }) {
  return (
    <Grupo titulo="Dinheiro">
      <div className="moedas">
        {MOEDAS.map(([chave, sigla]) => (
          <div key={chave}>
            <strong>{moedas?.[chave] ?? 0}</strong>
            <abbr title={`Peças de ${chave}`}>{sigla}</abbr>
          </div>
        ))}
      </div>
    </Grupo>
  )
}

export default Ficha
