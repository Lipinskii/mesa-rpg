import { useState } from 'react'
import { useQuery_experimental } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { Link } from 'react-router'
import { api } from '../../../convex/_generated/api'
import { montarFicha } from '../../../convex/regras/ficha'
import type { Catalogo, FichaMontada } from '../../../convex/regras/ficha'
import { ataquesDeMagia, comBordaoMistico } from '../../../convex/regras/magias'
import { numerosDaMesa } from '../../../convex/regras/mesa'
import {
  comSinal,
  juntar,
  nomeDaMedida,
  nomeDe,
} from '../../../convex/regras/textos'
import { ajustesDe } from '../../../convex/regras/ajustes'
import { numerosNaForma, vidaDeAgora } from '../../../convex/regras/formas'
import { condicoesDe } from '../../../convex/regras/estados'
import { podeDesfazer } from '../../../convex/regras/descanso'
import type { TipoDeDescanso } from '../../../convex/regras/descanso'
import { mensagemDeErro } from '../../erros'
import AvisoDeCombate from '../combate/AvisoDeCombate'
import AvisoDeDocumento from '../documentos/AvisoDeDocumento'
import { Ajustes } from './Ajustes'
import { Grupo, Linha } from './Linha'
import Anotacoes from './Anotacoes'
import Descanso from './Descanso'
import DescansoFeito from './DescansoFeito'
import { Concentracao, CondicoesDaFicha, ContraAMorte } from './Estado'
import { bonusDeConstituicao } from './usos'
import Exaustao from './Exaustao'
import { NaForma } from './FormaSelvagem'
import { useAnimais } from './useAnimais'
import Habilidades from './Habilidades'
import Lapis from './Lapis'
import Magias from './Magias'
import Mochila from './Mochila'
import SubirNivel from './SubirNivel'
import Triangulo from './Triangulo'
import Vida from './Vida'
import { useCatalogo } from '../useCatalogo'
import { USOS_DAS_PERICIAS, USOS_DOS_ATRIBUTOS } from './usos'
import Companheiros, { Convocar } from '../companheiros/Companheiros'
import './ficha.css'

export type Dados = FunctionReturnType<typeof api.fichas.ver>
type Numeros = ReturnType<typeof numerosDaMesa>

/** Em qual aba fica cada tipo de ajuste. */
const ABA_DO_AJUSTE: Record<string, string[]> = {
  atributo: ['Ficha'],
  ataque: ['Ficha'],
  arma: ['Ficha', 'Mochila'],
  magia: ['Ficha'],
  pericia: ['Perícias'],
  'percepcao-passiva': ['Perícias'],
  habilidade: ['Habilidades'],
  propria: ['Habilidades'],
  cd: ['Magias'],
  espaco: ['Magias'],
  'limite-de-preparadas': ['Magias'],
  carga: ['Mochila'],
}

const ABAS = ['Ficha', 'Perícias', 'Habilidades', 'Magias', 'Mochila', 'Anotações'] as const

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
  const { campanhaId, _id: personagemId } = dados.personagem
  const catalogo = useCatalogo({ campanhaId, personagemId })
  if (!catalogo) return <p>Carregando…</p>
  return <Aberta dados={dados} catalogo={catalogo} />
}

function Aberta({ dados, catalogo }: { dados: Dados; catalogo: Catalogo }) {
  const { personagem, visaoDoMestre, campanha } = dados
  const [aba, setAba] = useState<(typeof ABAS)[number]>('Ficha')
  const [topo, setTopo] = useState('')
  const [subindo, setSubindo] = useState(false)
  const [chegouEm, setChegouEm] = useState(0)
  const [descanso, setDescanso] = useState<TipoDeDescanso | null>(null)
  // O "Desfazer" vale para um descanso recente, mesmo se a página recarregar.
  const [desde] = useState(() => Date.now() - 10 * 60 * 1000)
  const ficha = montarFicha(personagem, catalogo)
  const { noCorpoDe } = useAnimais(personagem)
  const daPessoa = numerosDaMesa(
    personagem,
    ficha,
    dados.itens,
    catalogo,
    personagem.dinheiro,
  )
  const numeros = noCorpoDe ? numerosNaForma(daPessoa, noCorpoDe) : daPessoa
  const maximo = ficha.pv ?? 1
  const vida = vidaDeAgora(personagem, maximo)
  const ataques = noCorpoDe ? numeros.ataques : [
    ...comBordaoMistico(numeros.ataques, dados.magias, ficha, catalogo),
    ...ataquesDeMagia(dados.magias, ficha, catalogo),
  ]
  const marcada = (nome: string) =>
    visaoDoMestre &&
    ((nome === 'Magias' && dados.magias.some((m) => m.foraDasRegras)) ||
      (nome === 'Habilidades' &&
        (dados.habilidades.some((h) => h.foraDasRegras) ||
          ficha.talentosForaDasRegras.length > 0)))

  const comLapis = (alvo: string) =>
    visaoDoMestre && ajustesDe(personagem.ajustes, alvo).length > 0
  const lapisNaAba = (nome: string) =>
    visaoDoMestre &&
    (personagem.ajustes ?? []).some(({ alvo }) => {
      const [tipo, id] = alvo.split(':')
      if (tipo === 'arma' && !dados.itens.some((i) => i._id === id)) return false
      if (tipo === 'propria' && !dados.habilidades.some((h) => h._id === id)) return false
      return ABA_DO_AJUSTE[tipo]?.includes(nome)
    })

  const preso = condicoesDe(personagem.condicoes).find((c) => c.parado)

  const quadros = [
    {
      alvo: 'ca',
      nome: 'Armadura (CA)',
      valor: String(numeros.ca.valor),
      uso: 'O ataque do inimigo precisa igualar ou passar este número para acertar você.',
      origem: numeros.ca.origem,
    },
    {
      alvo: 'iniciativa',
      nome: 'Iniciativa',
      valor: comSinal(numeros.iniciativa.valor),
      uso: 'Role 1d20 e some, no começo do combate. Quem tira mais age primeiro.',
      origem: numeros.iniciativa.origem,
    },
    {
      alvo: 'deslocamento',
      nome: 'Deslocamento',
      valor: preso ? '0 m' : nomeDaMedida(numeros.deslocamento.valor),
      uso: 'Quanto você anda no seu turno. Correr usa a ação e dobra a distância.',
      origem: preso
        ? `Zero por causa da condição: ${preso.nome.toLowerCase()}. Sem ela, ${nomeDaMedida(numeros.deslocamento.valor)}.`
        : numeros.deslocamento.origem,
    },
  ]
  const quadro = quadros.find((q) => q.nome === topo)

  if (subindo) {
    return (
      <SubirNivel
        dados={dados}
        catalogo={catalogo}
        aoFechar={() => setSubindo(false)}
        aoSubir={(nivel) => {
          setSubindo(false)
          setChegouEm(nivel)
          window.scrollTo(0, 0)
        }}
      />
    )
  }

  return (
    <div className="ficha">
      <div>
        <Link to={visaoDoMestre && campanha ? `/campanha/${campanha.id}` : '/'} className="voltar">
          {visaoDoMestre && campanha ? campanha.nome : 'Meus personagens'}
        </Link>
        <h1>{personagem.nome}</h1>
        <div className="resumo-e-nivel">
          <p className="suave">
            {[ficha.raca?.nome, ficha.classe?.nome, `nível ${personagem.nivel}`]
              .filter(Boolean)
              .join(', ')}
          </p>
          <button type="button" className="texto" onClick={() => setSubindo(true)}>
            Subir de nível
          </button>
        </div>
        {visaoDoMestre && <p className="suave">Ficha de {dados.jogador}. Você vê como mestre.</p>}
      </div>
      {campanha && !visaoDoMestre && (
        <>
          <AvisoDeCombate campanhaId={campanha.id} personagemId={personagem._id} />
          <AvisoDeDocumento campanhaId={campanha.id} />
        </>
      )}
      {chegouEm === personagem.nivel && (
        <div className="recado parado" role="status">
          <span>
            Agora no nível {chegouEm}.
            {ficha.conjuracao?.prepara && ' As magias preparadas mudam depois de um descanso longo.'}
          </span>
          <button type="button" onClick={() => setChegouEm(0)}>Fechar</button>
        </div>
      )}

      <section className="painel">
        <Vida
          personagem={personagem}
          pv={vida.pv}
          maximo={vida.maximo}
          forma={vida.forma}
          temporarios={personagem.pvTemporario ?? 0}
          dado={ficha.classe?.dadoDeVida ?? 0}
          lapis={comLapis('pv')}
          mudaMetodo={dados.ehMestre && personagem.nivel > 1}
          origem={origemDoPv(personagem, ficha)}
        />
        <div className="linha-de-estados">
          <Exaustao personagem={personagem} />
          <CondicoesDaFicha personagem={personagem} />
        </div>
        <div className="tres">
          {quadros.map((q) => (
            <button
              key={q.nome}
              type="button"
              className="quadro"
              aria-expanded={topo === q.nome}
              onClick={() => setTopo(topo === q.nome ? '' : q.nome)}
            >
              <strong>{q.valor} {comLapis(q.alvo) && <Lapis />}</strong>
              <span className="suave">{q.nome}</span>
            </button>
          ))}
        </div>
        {quadro && (
          <div className="caixa">
            <p><strong>{quadro.nome}: {quadro.valor}</strong></p>
            <p>{quadro.uso}</p>
            <p><strong>{quadro.origem}</strong></p>
            <Ajustes key={quadro.alvo} personagem={personagem} alvo={quadro.alvo} />
          </div>
        )}
        {numeros.ca.avisos.map((aviso) => (
          <p key={aviso} className="aviso">{aviso}</p>
        ))}
        {!descanso && (
          <div className="duas">
            <button type="button" className="contorno" onClick={() => setDescanso('curto')}>
              Descanso curto
            </button>
            <button type="button" className="contorno" onClick={() => setDescanso('longo')}>
              Descanso longo
            </button>
          </div>
        )}
      </section>

      {vida.pv === 0 && <ContraAMorte personagem={personagem} />}
      <Concentracao personagem={personagem} bonus={bonusDeConstituicao(numeros)} />
      <Convocar personagem={personagem} />
      <NaForma personagem={personagem} ficha={ficha} />

      {!descanso && personagem.descanso && personagem.descanso.quando > desde &&
        podeDesfazer(personagem) && (
          <DescansoFeito personagem={personagem} prepara={!!ficha.conjuracao?.prepara} />
        )}
      {descanso && (
        <Descanso
          dados={dados}
          catalogo={catalogo}
          tipo={descanso}
          aoFechar={() => setDescanso(null)}
        />
      )}

      {/* Escondido, e não desmontado: um texto pela metade nas abas não se perde. */}
      <div className="corpo-da-ficha" hidden={!!descanso}>
        <div
          className={visaoDoMestre ? 'abas cinco' : 'abas'}
          role="group"
          aria-label="Partes da ficha"
        >
          {ABAS.filter((nome) => !visaoDoMestre || nome !== 'Anotações').map((nome) => (
            <button key={nome} type="button" aria-pressed={aba === nome} onClick={() => setAba(nome)}>
              {nome} {marcada(nome) && <Triangulo />} {lapisNaAba(nome) && <Lapis />}
            </button>
          ))}
        </div>

        {aba === 'Ficha' && (
          <AbaFicha dados={dados} numeros={numeros} ataques={ataques} comLapis={comLapis} />
        )}
        {aba === 'Perícias' && (
          <AbaPericias
            personagem={personagem}
            numeros={numeros}
            ficha={ficha}
            catalogo={catalogo}
            comLapis={comLapis}
          />
        )}
        {aba === 'Habilidades' && <Habilidades ficha={ficha} dados={dados} catalogo={catalogo} />}
        {aba === 'Magias' && <Magias ficha={ficha} dados={dados} catalogo={catalogo} />}
        {aba === 'Mochila' && (
          <Mochila
            personagem={personagem}
            itens={dados.itens}
            catalogo={catalogo}
            numeros={numeros}
            conjura={!!ficha.conjuracao}
            visaoDoMestre={visaoDoMestre}
            ehMestre={dados.ehMestre}
          />
        )}
        {aba === 'Anotações' && !visaoDoMestre && <Anotacoes personagemId={personagem._id} />}
      </div>
    </div>
  )
}

function origemDoPv(personagem: Dados['personagem'], ficha: FichaMontada) {
  const { metodoPv, nivel, pvFixosAte = 0 } = personagem
  const dado = `d${ficha.classe?.dadoDeVida}`
  const metade = ficha.exaustao >= 4 ? ' Pela metade, por causa da exaustão.' : ''
  const daRaca = ficha.pvExtraPorNivel > 0 ? `, com mais ${ficha.pvExtraPorNivel} de ${ficha.origemDoPvExtra} em cada` : ''
  const constituicao = `${comSinal(ficha.mod('constituicao'))} de Constituição por nível${daRaca}`
  if (nivel === 1) return `Máximo: o ${dado} inteiro no nível 1 e ${constituicao}.${metade}`
  const depois =
    pvFixosAte > 1
      ? 'o que cada nível deu'
      : metodoPv === 'rolagem'
        ? 'o que você rolou'
        : 'a média'
  return `Máximo: o ${dado} inteiro no nível 1, ${depois} nos seguintes e ${constituicao}.${metade}`
}

function AbaFicha(props: {
  dados: Dados
  numeros: Numeros
  ataques: Numeros['ataques']
  comLapis: (alvo: string) => boolean
}) {
  const { numeros, ataques, comLapis } = props
  const { personagem, mudancas } = props.dados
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
              <strong>{comSinal(a.mod)} {comLapis(`atributo:${a.chave}`) && <Lapis />}</strong>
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
              ({escolhido.resistenciaTreinada ? 'com' : 'sem'} proficiência
              {escolhido.resistenciaDeItens && `, ${escolhido.resistenciaDeItens}`})
            </p>
            <Ajustes
              key={escolhido.chave}
              personagem={personagem}
              alvo={`atributo:${escolhido.chave}`}
            />
          </div>
        )}
      </Grupo>

      <Companheiros personagemId={personagem._id} />

      <Grupo titulo="Ataques">
        {ataques.map((a) => (
          <div key={a.chave} className="linha-ficha">
            <button
              type="button"
              className="ataque"
              aria-expanded={ataque === a.chave}
              onClick={() => setAtaque(ataque === a.chave ? '' : a.chave)}
            >
              <strong>{a.nome} {comLapis(a.alvo) && <Lapis />}</strong>
              {a.acaoBonus && (
                <span className="suave">Com a ação bônus, depois de atacar com a outra arma</span>
              )}
              {a.acerto && <span className="par">
                <span className="suave">{a.resiste ? `O alvo resiste com ${a.resiste}` : 'Para acertar'}</span>
                <strong>{a.acerto}</strong>
              </span>}
              {a.dano && <span className="par">
                <span className="suave">{a.duasMaos ? 'Dano com uma mão' : 'Dano'}</span>
                <strong>{a.dano} de {a.tipoDeDano}</strong>
              </span>}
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
                {a.uso && <p>{a.uso}</p>}
                <p><strong>{a.origem}</strong></p>
                {a.alvo && <Ajustes personagem={personagem} alvo={a.alvo} />}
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
                  <span>{m.campo}: {m.de ? `de ${m.de} para ${m.para}` : m.para}</span>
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

function AbaPericias(props: {
  personagem: Dados['personagem']
  numeros: Numeros
  ficha: FichaMontada
  catalogo: Catalogo
  comLapis: (alvo: string) => boolean
}) {
  const [aberta, setAberta] = useState('')
  const { personagem, numeros, ficha, catalogo, comLapis } = props
  const PASSIVA = 'percepcao-passiva'
  const mostrar = (treinada: boolean) =>
    numeros.pericias
      .filter((p) => p.treinada === treinada)
      .map((p) => (
        <Linha
          key={p.chave}
          nome={p.nome}
          detalhe={p.atributo}
          direita={comSinal(p.bonus)}
          lapis={comLapis(`pericia:${p.chave}`)}
          aberta={aberta === p.chave}
          aoTocar={() => setAberta(aberta === p.chave ? '' : p.chave)}
        >
          <p>{USOS_DAS_PERICIAS[p.chave]}</p>
          <p><strong>{p.origem}</strong></p>
          <Ajustes personagem={personagem} alvo={`pericia:${p.chave}`} />
        </Linha>
      ))

  return (
    <>
      <Grupo titulo="Treinadas" nota="Role 1d20 e some">{mostrar(true)}</Grupo>
      <Linha
        nome="Percepção passiva"
        detalhe="O que você nota sem procurar"
        direita={String(numeros.percepcaoPassiva)}
        lapis={comLapis(PASSIVA)}
        aberta={aberta === PASSIVA}
        aoTocar={() => setAberta(aberta === PASSIVA ? '' : PASSIVA)}
      >
        <p>O mestre compara com este número quando algo tenta passar despercebido.</p>
        <p><strong>10 e o seu bônus de Percepção.</strong></p>
        <Ajustes personagem={personagem} alvo={PASSIVA} />
      </Linha>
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

export default Ficha
