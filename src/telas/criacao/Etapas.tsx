import { useState } from 'react'
import { VALORES_FIXOS, modificador, pontosGastos } from '../../../convex/regras/atributos'
import type { Atributos, MetodoAtributos } from '../../../convex/regras/atributos'
import { chaveDoGrupo, nivelMaximo } from '../../../convex/regras/ficha'
import type { EscolhaPronta, Escolhas, Etapa, FichaMontada } from '../../../convex/regras/ficha'
import { habilidadesDaFicha } from '../../../convex/regras/habilidades'
import { mediaDoDado } from '../../../convex/regras/pv'
import {
  ATRIBUTOS,
  comSinal,
  descreverEfeitos,
  descreverItem,
  emNumero,
  juntar,
  nomeDaCategoria,
  nomeDoAtributo,
  nomeDe,
  nomeDoGrupo,
} from '../../../convex/regras/textos'
import { distribuirMagias } from '../../../convex/regras/trocas'
import EscolherMagias from './EscolherMagias'
import EscolherMelhoria from './EscolherMelhoria'
import ListaDeItens from './ListaDeItens'
import { Bloco, CampoNumero, CampoTexto, Cartao, Chip, EscolherAlguns, Resumo } from './pecas'
import { NOMES } from './tipos'
import type { PropsDaEtapa } from './tipos'

/** As escolhas de um talento aparecem longe dele: dizem de onde vieram. */
const doTalento = (e: EscolhaPronta) =>
  e.etapaDeOrigem === 'atributos' && e.etapa !== 'atributos' ? `Vem do talento ${e.origem}.` : undefined

/** As escolhas do catálogo que pertencem a uma etapa. */
function EscolhasDaEtapa(props: PropsDaEtapa & { etapa: Etapa; explicas?: Record<string, string> }) {
  return props.ficha.escolhas
    // As magias têm uma lista própria, e as trocas só existem ao subir de nível.
    .filter((e) => e.etapa === props.etapa && e.tipo !== 'magia' && e.tipo !== 'troca')
    .map((escolha) => {
      const comum = {
        escolha,
        aoEscolher: (resposta: string[]) =>
          props.salvar({ respostas: { [escolha.chave]: resposta } }),
      }
      return escolha.tipo === 'melhoria' ? (
        <EscolherMelhoria
          key={escolha.chave}
          {...comum}
          resposta={props.escolhas.respostas[escolha.chave] ?? []}
          catalogo={props.catalogo}
          mostrarNivel
        />
      ) : (
        <EscolherAlguns
          key={escolha.chave}
          {...comum}
          explica={[doTalento(escolha), props.explicas?.[escolha.tipo]].filter(Boolean).join(' ')}
        />
      )
    })
}

function Tracos({ ficha, catalogo, etapa }: Pick<PropsDaEtapa, 'ficha' | 'catalogo'> & { etapa: Etapa }) {
  const efeitos = ficha.partes
    .filter((parte) => parte.etapa === etapa)
    .flatMap((parte) => parte.efeitos)
  // O que esta etapa dá, mas se escolhe em outra, como a especialização do ladino.
  const melhorias = ficha.escolhas.filter((e) => e.tipo === 'melhoria' && !e.soTalento)
  const niveis = melhorias.map((e) => String(e.nivel))
  const dasMagias = ficha.escolhas.filter(
    (e) => e.grupo === 'magias' && e.tipo === 'magia' && e.classe,
  )
  const quantasMagias = dasMagias.reduce((n, e) => n + e.quantas, 0)
  const escolhidosDepois = ficha.escolhas
    .filter((e) => e.etapaDeOrigem === etapa && e.etapa !== etapa && e.tipo !== 'troca')
    // As magias de vários níveis viram uma linha só.
    .filter((e) => e.grupo !== 'magias' || !e.classe || e === dasMagias[0])
    // Várias melhorias viram uma linha só, com os níveis.
    .filter((e) => e.tipo !== 'melhoria' || e.soTalento || e === melhorias[0])
    .map((e) => {
      if (e.tipo === 'melhoria' && !e.soTalento) {
        const quais = `${niveis.length > 1 ? 'níveis' : 'nível'} ${juntar(niveis)}`
        return { nome: e.titulo, texto: `Você escolhe na etapa ${NOMES[e.etapa]} (${quais}).` }
      }
      const onde = `na etapa ${NOMES[e.etapa]}`
      if (e === dasMagias[0]) {
        const grimorio = ficha.conjuracao?.grimorio
        return {
          nome: grimorio ? 'Magias no grimório' : 'Magias conhecidas',
          texto: `Você escolhe ${quantasMagias} ${onde}.`,
        }
      }
      return e.tipo === 'especializacao'
        ? {
            nome: 'Especialização',
            texto: `Em ${e.quantas} das suas perícias, a proficiência conta em dobro.${ficha.proficiencias.includes('ferramentas-de-ladrao') ? ' As ferramentas de ladrão também valem.' : ''} Você escolhe ${onde}.`,
          }
        : { nome: e.titulo, texto: `Você escolhe ${e.soTalento ? 1 : e.quantas} ${onde}.` }
    })
  const tracos = [...escolhidosDepois, ...descreverEfeitos(efeitos, catalogo)]
  if (tracos.length === 0) return null
  return (
    <Bloco titulo="O que você ganha">
      <ul className="tracos">
        {tracos.map((traco, i) => (
          <li key={i}>
            <strong>{traco.nome}:</strong> {traco.texto}
          </li>
        ))}
      </ul>
    </Bloco>
  )
}

export function EtapaNome({ escolhas, catalogo, salvar }: PropsDaEtapa) {
  const maximo = nivelMaximo(catalogo)
  const { nivel } = escolhas
  return (
    <>
      <CampoTexto
        rotulo="Nome do personagem"
        valor={escolhas.nome}
        aoMudar={(nome) => salvar({ nome })}
      />
      <Bloco
        titulo="Nível"
        explica={maximo < 20 ? `Por enquanto, dá para criar personagens até o nível ${maximo}.` : undefined}
      >
        <div className="passo">
          <button
            type="button"
            aria-label="Diminuir o nível"
            disabled={nivel <= 1}
            onClick={() => salvar({ nivel: nivel - 1 })}
          >
            −
          </button>
          <output>{nivel}</output>
          <button
            type="button"
            aria-label="Aumentar o nível"
            disabled={nivel >= maximo}
            onClick={() => salvar({ nivel: nivel + 1 })}
          >
            +
          </button>
        </div>
      </Bloco>
    </>
  )
}

/** Uma lista longa que recolhe depois da escolha, para o resto ficar à vista. */
function EscolherUm(props: {
  titulo?: string
  opcoes: { chave: string; nome: string; resumo: string; extra?: string }[]
  escolhida: string | undefined
  trocar: string
  aoEscolher: (chave: string) => void
}) {
  const [aberta, setAberta] = useState(false)
  const atual = props.opcoes.find((o) => o.chave === props.escolhida)
  // Com poucas opções, não vale a pena recolher.
  const curta = props.opcoes.length < 4
  const lista = atual && !aberta && !curta ? [atual] : props.opcoes
  return (
    <Bloco titulo={props.titulo}>
      <div className="opcoes">
        {lista.map((o) => (
          <Cartao
            key={o.chave}
            nome={o.nome}
            detalhe={o.resumo}
            extra={o.extra}
            ativo={o === atual}
            aoTocar={() => {
              if (o !== atual) props.aoEscolher(o.chave)
              if (lista.length > 3) window.scrollTo(0, 0)
              setAberta(false)
            }}
          />
        ))}
      </div>
      {atual && !aberta && !curta && (
        <button type="button" className="contorno" onClick={() => setAberta(true)}>
          {props.trocar}
        </button>
      )}
    </Bloco>
  )
}

export function EtapaRaca(props: PropsDaEtapa) {
  const { ficha, catalogo, salvar } = props
  const principais = catalogo.racas
    .filter((r) => !r.racaMae && (!r.arquivado || [ficha.raca?.chave, ficha.raca?.racaMae].includes(r.chave)))
    .sort((a, b) => a.nome.localeCompare(b.nome))
  const principal = ficha.racaMae ?? ficha.raca
  const subRacas = catalogo.racas.filter(
    (r) => principal && r.racaMae === principal.chave && (!r.arquivado || r.chave === ficha.raca?.chave),
  )

  return (
    <>
      <EscolherUm
        opcoes={principais}
        escolhida={principal?.chave}
        trocar="Escolher outra raça"
        aoEscolher={(raca) => salvar({ raca })}
      />
      {subRacas.length > 0 && (
        <Bloco titulo="Sub-raça">
          <div className="opcoes">
            {subRacas.map((raca) => (
              <Cartao
                key={raca.chave}
                nome={raca.nome}
                detalhe={raca.resumo}
                ativo={ficha.raca?.chave === raca.chave}
                aoTocar={() => salvar({ raca: raca.chave })}
              />
            ))}
          </div>
        </Bloco>
      )}
      <EscolhasDaEtapa {...props} etapa="raca" />
      <Tracos ficha={ficha} catalogo={catalogo} etapa="raca" />
    </>
  )
}

export function EtapaClasse(props: PropsDaEtapa) {
  const { escolhas, ficha, catalogo, salvar } = props
  const { classe } = ficha
  const dado = classe?.dadoDeVida ?? 8
  const classes = catalogo.classes
    .filter((c) => !c.arquivado || c.chave === classe?.chave)
    .sort((a, b) => a.nome.localeCompare(b.nome))
    .map(({ chave, nome, resumo, dadoDeVida }) => ({
      chave,
      nome,
      resumo,
      extra: `Dado de vida d${dadoDeVida}`,
    }))
  const niveisAcima = Array.from({ length: escolhas.nivel - 1 }, (_, i) => i + 2)

  function mudarRolagem(nivel: number, valor: number | undefined) {
    const pvPorNivel = niveisAcima.map((_, i) => escolhas.pvPorNivel[i] ?? 0)
    pvPorNivel[nivel - 2] = valor ?? 0
    salvar({ pvPorNivel })
  }

  return (
    <>
      <EscolherUm
        opcoes={classes}
        escolhida={classe?.chave}
        trocar="Escolher outra classe"
        aoEscolher={(c) => salvar({ classe: c })}
      />
      <EscolhasDaEtapa {...props} etapa="classe" />
      {classe && escolhas.nivel > 1 && (
        <Bloco
          titulo="Pontos de vida"
          explica="Vale para todos os níveis. Depois, só o mestre pode mudar."
        >
          <div className="opcoes">
            <Cartao
              nome="Média fixa"
              detalhe={`${mediaDoDado(dado)} por nível, mais a Constituição.`}
              ativo={escolhas.metodoPv === 'media'}
              aoTocar={() => salvar({ metodoPv: 'media' })}
            />
            <Cartao
              nome="Rolar o dado"
              detalhe={`Role 1d${dado} na mesa para cada nível e digite aqui.`}
              ativo={escolhas.metodoPv === 'rolagem'}
              aoTocar={() => salvar({ metodoPv: 'rolagem' })}
            />
          </div>
          {escolhas.metodoPv === 'rolagem' && (
            <div className="numeros">
              {niveisAcima.map((nivel) => (
                <CampoNumero
                  key={nivel}
                  rotulo={`Nível ${nivel}`}
                  min={1}
                  max={dado}
                  valor={escolhas.pvPorNivel[nivel - 2]}
                  aoMudar={(valor) => mudarRolagem(nivel, valor)}
                />
              ))}
            </div>
          )}
        </Bloco>
      )}
      <Tracos ficha={ficha} catalogo={catalogo} etapa="classe" />
    </>
  )
}

const METODOS: { chave: MetodoAtributos; nome: string; explica: string }[] = [
  {
    chave: 'fixos',
    nome: 'Valores fixos',
    explica: 'Distribua 15, 14, 13, 12, 10 e 8. Ao subir um, ele troca de lugar com outro.',
  },
  {
    chave: 'pontos',
    nome: 'Compra de pontos',
    explica: 'Todos começam em 8, e você tem 27 pontos. Valores altos custam mais.',
  },
  {
    chave: 'rolagem',
    nome: 'Rolagem',
    explica: 'Role 4d6 na mesa, descarte o menor e some. Faça seis vezes.',
  },
]

const todosCom = (valor: (i: number) => number) =>
  Object.fromEntries(ATRIBUTOS.map(({ chave }, i) => [chave, valor(i)])) as Atributos

const INICIAIS: Record<MetodoAtributos, Atributos> = {
  fixos: todosCom((i) => VALORES_FIXOS[i]),
  pontos: todosCom(() => 8),
  rolagem: todosCom(() => 0),
}

export function EtapaAtributos(props: PropsDaEtapa) {
  const { escolhas, ficha, salvar } = props
  // Trocar de método e voltar não perde o que já estava distribuído.
  const [guardados, setGuardados] = useState<Partial<Record<MetodoAtributos, Atributos>>>({})
  const metodo = escolhas.metodoAtributos
  const atributos = escolhas.atributos

  function trocarMetodo(novo: MetodoAtributos) {
    if (novo === metodo) return
    if (metodo && atributos) setGuardados({ ...guardados, [metodo]: atributos })
    salvar({ metodoAtributos: novo, atributos: guardados[novo] ?? INICIAIS[novo] })
  }

  function mexer(chave: keyof Atributos, passo: 1 | -1): Atributos | null {
    if (!atributos) return null
    if (metodo === 'pontos') {
      const novos = { ...atributos, [chave]: atributos[chave] + passo }
      const gastos = pontosGastos(novos)
      return gastos === null || gastos > 27 ? null : novos
    }
    const posicao = VALORES_FIXOS.indexOf(atributos[chave]) - passo
    const valor = VALORES_FIXOS[posicao]
    if (valor === undefined) return null
    const outro = ATRIBUTOS.find((a) => atributos[a.chave] === valor)!.chave
    return { ...atributos, [outro]: atributos[chave], [chave]: valor }
  }

  const principais = ficha.classe?.principais ?? []
  const sobra = metodo === 'pontos' && atributos ? 27 - (pontosGastos(atributos) ?? 0) : null

  return (
    <>
      {principais.length > 0 && (
        <p className="caixa-dica">
          Para {ficha.classe!.nome.toLowerCase()}, os que mais ajudam são{' '}
          <strong>{juntar(principais.map(nomeDoAtributo))}</strong>. Ponha neles os maiores valores.
        </p>
      )}
      <Bloco titulo="Como definir" explica={METODOS.find((m) => m.chave === metodo)?.explica}>
        <div className="chips">
          {METODOS.map((m) => (
            <Chip
              key={m.chave}
              nome={m.nome}
              ativo={metodo === m.chave}
              aoTocar={() => trocarMetodo(m.chave)}
            />
          ))}
        </div>
      </Bloco>
      {metodo && atributos && (
        <Bloco
          titulo="Atributos"
          nota={sobra === null ? undefined : `${sobra} ${sobra === 1 ? 'ponto' : 'pontos'}`}
          notaOk={sobra === 0}
          explica="O número em destaque é o modificador, que você soma ao d20."
        >
          <div className="atributos" key={metodo}>
            {ATRIBUTOS.map(({ chave, nome }) => {
              const base = atributos[chave]
              const daRaca = ficha.bonusDaRaca(chave)
              const dosNiveis = ficha.aumentoDosNiveis(chave)
              const bonus = daRaca + dosNiveis
              const somas = [
                daRaca && `${comSinal(daRaca)} da raça`,
                dosNiveis &&
                  `${comSinal(dosNiveis)} ${escolhas.nivel > 1 ? 'dos níveis' : 'do talento'}`,
              ].filter(Boolean)
              const valido = metodo !== 'rolagem' || (Number.isInteger(base) && base >= 3 && base <= 18)
              const menos = metodo === 'rolagem' ? null : mexer(chave, -1)
              const mais = metodo === 'rolagem' ? null : mexer(chave, 1)
              return (
                <div key={chave} className="atributo">
                  <div>
                    <strong>{nome}</strong>
                    <span className={base === 0 || valido ? 'suave' : 'aviso'}>
                      {base === 0
                        ? 'Sem valor'
                        : !valido
                          ? 'Use de 3 a 18'
                          : bonus
                          ? `${somas.join(', ')}, total ${base + bonus}`
                          : `Total ${base}`}
                    </span>
                  </div>
                  <div className="atributo-controles">
                    {metodo === 'rolagem' ? (
                      <CampoNumero
                        rotulo={nome}
                        esconderRotulo
                        min={3}
                        max={18}
                        valor={base}
                        aoMudar={(valor) => salvar({ atributos: { ...atributos, [chave]: valor ?? 0 } })}
                      />
                    ) : (
                      <>
                        <button
                          type="button"
                          aria-label={`Diminuir ${nome}`}
                          disabled={!menos}
                          onClick={() => menos && salvar({ atributos: menos })}
                        >
                          −
                        </button>
                        <output>{base}</output>
                        <button
                          type="button"
                          aria-label={`Aumentar ${nome}`}
                          disabled={!mais}
                          onClick={() => mais && salvar({ atributos: mais })}
                        >
                          +
                        </button>
                      </>
                    )}
                    <span className="modificador">
                      {!valido ? '' : comSinal(modificador(base + bonus))}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </Bloco>
      )}
      <EscolhasDaEtapa {...props} etapa="atributos" />
    </>
  )
}

export function EtapaPericias(props: PropsDaEtapa) {
  const { escolhas, ficha, catalogo, salvar } = props
  const personalizado = ficha.antecedente && ficha.antecedente.ouro === undefined
  // O personalizado fica por último, e os outros em ordem.
  const antecedentes = catalogo.antecedentes.filter((a) => !a.arquivado || a.chave === ficha.antecedente?.chave).sort(
    (a, b) =>
      Number(a.ouro === undefined) - Number(b.ouro === undefined) || a.nome.localeCompare(b.nome),
  )
  return (
    <>
      <EscolherUm
        titulo="Antecedente"
        opcoes={antecedentes}
        escolhida={ficha.antecedente?.chave}
        trocar="Escolher outro antecedente"
        aoEscolher={(antecedente) => salvar({ antecedente })}
      />
      {personalizado && (
        <CampoTexto
          rotulo="Nome do antecedente"
          valor={escolhas.nomeDoAntecedente ?? ''}
          aoMudar={(nomeDoAntecedente) => salvar({ nomeDoAntecedente })}
        />
      )}
      <EscolhasDaEtapa
        {...props}
        etapa="pericias"
        explicas={{ especializacao: 'Nestas, a sua proficiência conta em dobro.' }}
      />
      {!ficha.classe && <p className="suave">As perícias da classe aparecem depois que você a escolher.</p>}
      <Tracos ficha={ficha} catalogo={catalogo} etapa="pericias" />
    </>
  )
}

export function EtapaEquipamento({ escolhas, ficha, catalogo, salvar }: PropsDaEtapa) {
  const { classe, antecedente } = ficha
  if (!classe) return <p className="suave">Escolha a classe primeiro: o equipamento depende dela.</p>

  const { dados, faces, vezes } = classe.ouroInicial
  const compra = !!escolhas.trocaPorOuro
  const guardar = (
    { dono, chave }: { dono: string; chave: string },
    opcao: number,
    escolhidos: string[],
  ) => salvar({ equipamento: { [chaveDoGrupo(dono, chave)]: { opcao, escolhidos } } })
  const nomes = (itens: { item: string; quantidade: number }[]) =>
    itens.map(({ item, quantidade }) => {
      const nome = nomeDe(item, catalogo)
      return quantidade > 1 ? `${quantidade}× ${nome}` : nome
    })

  return (
    <>
      <Bloco
        titulo="Como começar"
        explica={
          compra
            ? 'Você recebe ouro no lugar do equipamento da classe e do antecedente, e compra pela mochila depois de concluir a ficha.'
            : 'Você recebe o equipamento abaixo e o ouro do antecedente.'
        }
      >
        <div className="chips">
          <Chip
            nome="Equipamento da classe"
            ativo={!compra}
            aoTocar={() => salvar({ trocaPorOuro: false })}
          />
          <Chip
            nome="Comprar com ouro"
            ativo={compra}
            aoTocar={() => salvar({ trocaPorOuro: true })}
          />
        </div>
      </Bloco>

      {compra ? (
        <Bloco
          titulo="Ouro inicial"
          explica={
            ficha.ouro !== null
              ? `${escolhas.ouroRolado} × ${vezes} = ${ficha.ouro} peças de ouro.`
              : `Role na mesa e digite a soma. O app multiplica por ${vezes}.`
          }
        >
          <div className="numeros">
            <CampoNumero
              key={classe.chave}
              rotulo={`Soma de ${dados}d${faces}`}
              min={dados}
              max={dados * faces}
              valor={escolhas.ouroRolado}
              aoMudar={(valor) => salvar({ ouroRolado: valor ?? 0 })}
            />
          </div>
        </Bloco>
      ) : (
        <>
          {ficha.grupos.map((grupo) => (
            <Bloco
              key={`${grupo.dono}:${grupo.chave}`}
              titulo={grupo.nome ?? nomeDoGrupo(grupo.chave)}
            >
              {grupo.opcoes.length > 1 ? (
                <div className="opcoes">
                  {grupo.opcoes.map((opcao, i) => (
                    <Cartao
                      key={i}
                      nome={juntar([
                        ...(opcao.escolher
                          ? [
                              `${opcao.escolher.quantidade > 1 ? `${opcao.escolher.quantidade}× ` : ''}${nomeDaCategoria(opcao.escolher.categoria, catalogo)}`,
                            ]
                          : []),
                        ...nomes(opcao.itens),
                      ])}
                      detalhe={[
                        opcao.escolher &&
                          (opcao.escolher.quantidade > 1 ? 'Você escolhe quais.' : 'Você escolhe qual.'),
                        opcao.itens
                          .map(({ item }) => {
                            const dado = catalogo.itens.find((x) => x.chave === item)
                            if (dado?.conteudo) return `Tem ${juntar(nomes(dado.conteudo)).toLowerCase()}`
                            return dado ? descreverItem(dado) : ''
                          })
                          .filter(Boolean)
                          .join('; '),
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      extra={
                        grupo.semProficiencia[i]
                          ? `Só para quem sabe usar ${nomeDe(opcao.pede!, catalogo).toLowerCase()}`
                          : undefined
                      }
                      desativado={grupo.semProficiencia[i]}
                      ativo={grupo.opcao === i}
                      aoTocar={() => {
                        if (grupo.opcao !== i) guardar(grupo, i, [])
                      }}
                    />
                  ))}
                </div>
              ) : (
                grupo.opcoes[0].itens.length > 0 && <p>{juntar(nomes(grupo.opcoes[0].itens))}.</p>
              )}
              {grupo.opcoes.length === 1 && grupo.escolher && (
                <p>
                  <strong>
                    {grupo.opcoes[0].itens.length > 0 ? 'E mais um item' : 'Um item'} à sua escolha:{' '}
                    {nomeDaCategoria(grupo.escolher.categoria, catalogo).toLowerCase()}.
                  </strong>
                </p>
              )}
              {/* Com duas armas a escolher, a segunda lista aparece depois da primeira. */}
              {grupo.escolher &&
                Array.from(
                  { length: Math.min(grupo.escolher.quantidade, grupo.escolhidos.length + 1) },
                  (_, i) => (
                    <ListaDeItens
                      key={`${grupo.opcao}-${i}`}
                      rotulo={`${i > 0 ? 'Mais uma. ' : ''}Buscar em ${nomeDaCategoria(grupo.escolher!.categoria, catalogo)}`}
                      itens={grupo.possiveis}
                      catalogo={catalogo}
                      escolhido={grupo.escolhidos[i]}
                      aoEscolher={(item) => {
                        const novos = [...grupo.escolhidos]
                        novos[i] = item
                        guardar(grupo, grupo.opcao, novos)
                      }}
                    />
                  ),
                )}
            </Bloco>
          ))}

          {antecedente && antecedente.itens.length > 0 && (
            <Bloco titulo={`Do antecedente ${antecedente.nome}`}>
              <p>{juntar(nomes(antecedente.itens))}.</p>
            </Bloco>
          )}
          {!antecedente ? (
            <Bloco titulo="Ouro inicial" explica="Depende do antecedente, na etapa anterior." />
          ) : antecedente.ouro !== undefined ? (
            <Bloco titulo="Ouro inicial">
              <p>
                {antecedente.ouro} peças de ouro, do antecedente {antecedente.nome}.
              </p>
            </Bloco>
          ) : (
            <Bloco titulo="Ouro inicial" explica="Combine com o mestre.">
              <div className="numeros">
                <CampoNumero
                  rotulo="Peças de ouro"
                  min={0}
                  valor={escolhas.ouroDoAntecedente}
                  aoMudar={(valor) => salvar({ ouroDoAntecedente: valor ?? 0 })}
                />
              </div>
            </Bloco>
          )}
        </>
      )}
    </>
  )
}

export function EtapaMagias(props: PropsDaEtapa) {
  const { ficha, catalogo, salvar } = props
  const { conjuracao, classe } = ficha
  const daEtapa = ficha.escolhas.filter((e) => e.etapa === 'magias')
  const escolhidas = daEtapa.flatMap((e) => (e.doGrimorio ? [] : e.validas))
  // As que ninguém escolhe: da raça, de um talento ou de uma habilidade da subclasse.
  const jaVem = ficha.magias.filter(
    (m) => !escolhidas.includes(m.magia) && !conjuracao?.sempre.includes(m.magia),
  )
  const fontes = [...new Set(jaVem.map((m) => m.fonte))]
  const deRaca = (fonte: string) => [ficha.raca?.nome, ficha.racaMae?.nome].includes(fonte)

  if (!classe) return <p className="suave">Escolha a classe primeiro: as magias dependem dela.</p>
  if (!conjuracao && daEtapa.length === 0 && jaVem.length === 0) {
    return (
      <Bloco
        titulo="Sem magias por enquanto"
        explica="Sua raça e sua classe não dão magias neste nível."
      />
    )
  }

  const nomesDe = (chaves: string[]) =>
    juntar(chaves.map((c) => catalogo.magias.find((m) => m.chave === c)?.nome ?? c))
  const dadosDe = (chave: string) => catalogo.magias.find((m) => m.chave === chave)
  const espacosDoCirculo = (circulo: number) => {
    const espacos = conjuracao?.espacos[circulo - 1] ?? 0
    if (conjuracao?.pacto || espacos === 0) return ''
    return `${espacos} ${espacos === 1 ? 'espaço' : 'espaços'} por dia`
  }
  const explicaPacto = conjuracao?.pacto
    ? ` Os seus espaços são todos do ${conjuracao.espacos.length}º círculo: até as magias menores saem com a força dele.`
    : ''

  // As magias de cada nível aparecem juntas, como uma lista só.
  const conhecidas = daEtapa.filter((e) => e.tipo === 'magia' && e.grupo === 'magias' && e.classe)
  const marcadas = conhecidas.flatMap((e) => e.validas)
  const comEscolas = conhecidas.find((e) => e.escolas)?.escolas
  const outras = daEtapa
    .filter((e) => e.tipo === 'magia' && !conhecidas.includes(e))
    .map((e) =>
      e.doGrimorio
        ? { ...e, opcoes: e.opcoes.filter((o) => conjuracao?.noGrimorio.includes(o.chave)) }
        : e,
    )
  const doGrimorio = conjuracao?.grimorio
    ? conjuracao.lista.filter((m) => conjuracao.noGrimorio.includes(m.chave))
    : (conjuracao?.lista ?? [])

  return (
    <>
      <EscolhasDaEtapa
        {...props}
        etapa="magias"
        explicas={{ truque: 'Truques se usam à vontade, sem gastar nada.' }}
      />
      {fontes.map((fonte) => (
        <Bloco
          key={fonte}
          titulo={deRaca(fonte) ? 'Da raça' : `De ${fonte}`}
          explica={
            deRaca(fonte)
              ? 'Já vêm com a sua raça. Não contam no limite da classe.'
              : 'Já vêm prontas. Não contam no limite da classe.'
          }
        >
          <p>{nomesDe(jaVem.filter((m) => m.fonte === fonte).map((m) => m.magia))}.</p>
        </Bloco>
      ))}
      {conjuracao && conjuracao.sempre.length > 0 && (
        <Bloco
          titulo={conjuracao.prepara ? 'Sempre prontas' : 'Já vêm com a classe'}
          explica={
            conjuracao.prepara
              ? 'Não contam no limite.'
              : 'Não contam no total de magias que você conhece.'
          }
        >
          <p>{nomesDe(conjuracao.sempre)}.</p>
        </Bloco>
      )}
      {conhecidas.length > 0 && (
        <EscolherMagias
          ritual={conjuracao?.ritual}
          titulo={conjuracao?.grimorio ? 'Grimório' : `Magias de ${conjuracao?.fonte.toLowerCase()}`}
          explica={
            conjuracao?.grimorio
              ? 'Estas magias ficam no seu livro. Todo dia, você prepara algumas delas, na lista abaixo.'
              : `Você sabe estas magias de cor e não precisa preparar. Ao subir de nível, pode trocar uma.${explicaPacto}`
          }
          quantas={conhecidas.reduce((n, e) => n + e.quantas, 0)}
          marcadas={marcadas}
          opcoes={(conhecidas.find((e) => !e.escolas) ?? conhecidas.at(-1)!).opcoes}
          livres={
            comEscolas && {
              escolas: comEscolas,
              vagas: conhecidas.reduce((n, e) => (e.escolas ? n : n + e.quantas), 0),
            }
          }
          catalogo={catalogo}
          notaDoCirculo={espacosDoCirculo}
          aoMudar={(novas) =>
            salvar({
              respostas: {
                ...distribuirMagias(conhecidas, novas, dadosDe),
                // Quem sai do grimório também deixa de ser a assinatura do mago.
                ...Object.fromEntries(
                  outras.flatMap((e) =>
                    e.doGrimorio ? [[e.chave, e.validas.filter((m) => novas.includes(m))]] : [],
                  ),
                ),
              },
            })
          }
        />
      )}
      {outras.map((e) => (
        <EscolherMagias
          ritual={conjuracao?.ritual}
          key={e.chave}
          titulo={e.titulo}
          explica={doTalento(e)}
          vazia={e.doGrimorio ? 'Escolha primeiro as magias do grimório.' : undefined}
          quantas={e.quantas}
          marcadas={e.validas}
          opcoes={e.opcoes}
          catalogo={catalogo}
          aoMudar={(novas) => salvar({ respostas: { [e.chave]: novas } })}
        />
      ))}
      {conjuracao?.prepara && !ficha.atributos && (
        <Bloco
          titulo="Preparadas"
          explica="Defina os atributos primeiro: o limite depende deles."
        />
      )}
      {conjuracao?.prepara && ficha.atributos && doGrimorio.length === 0 && (
        <Bloco titulo="Preparadas" explica="Escolha primeiro as magias do grimório." />
      )}
      {conjuracao?.prepara && ficha.atributos && doGrimorio.length > 0 && (
        <EscolherMagias
          ritual={conjuracao?.ritual}
          titulo="Preparadas"
          explica={`Se quiser, prepare menos. Dá para trocar depois de um descanso longo.${conjuracao.grimorio ? ' Só aparecem as do seu grimório.' : ''}`}
          quantas={conjuracao.limite}
          opcional
          marcadas={conjuracao.preparadas}
          opcoes={doGrimorio}
          catalogo={catalogo}
          notaDoCirculo={espacosDoCirculo}
          aoMudar={(magiasPreparadas) => salvar({ magiasPreparadas })}
        />
      )}
    </>
  )
}

export function ResumoDaFicha({
  escolhas,
  ficha,
  catalogo,
}: Pick<PropsDaEtapa, 'escolhas' | 'ficha' | 'catalogo'>) {
  const { atributos, classe, subclasse, conjuracao } = ficha
  const truques = ficha.escolhas.filter((e) => e.tipo === 'truque' && e.validas.length > 0)
  const conhecidas = ficha.escolhas.flatMap((e) =>
    e.tipo === 'magia' && !e.doGrimorio ? e.validas : [],
  )
  const jaEscritas = [
    ...conhecidas,
    ...truques.flatMap((e) => e.validas),
    ...(conjuracao?.sempre ?? []),
  ]
  const outras = ficha.magias.filter((m) => !jaEscritas.includes(m.magia))
  const fontes = [...new Set(outras.map((m) => m.fonte))]
  const habilidades = [
    ...new Set(
      habilidadesDaFicha(ficha, catalogo).map((h) =>
        h.escolhido ? `${h.nome} (${h.escolhido})` : h.nome,
      ),
    ),
  ]
  const nomesDasMagias = (chaves: string[]) =>
    juntar(chaves.map((c) => catalogo.magias.find((m) => m.chave === c)?.nome ?? c))
  const aDefinir = 'A definir'

  return (
    <>
      <Bloco titulo={escolhas.nome.trim() || 'Sem nome'}>
        <Resumo
          linhas={[
            ['Raça', ficha.raca?.nome ?? aDefinir],
            ['Classe', classe ? [classe.nome, subclasse?.nome].filter(Boolean).join(', ') : aDefinir],
            ['Nível', escolhas.nivel],
            ['Antecedente', nomeDoAntecedente(escolhas, ficha) ?? aDefinir],
            ['Pontos de vida', ficha.pv ?? aDefinir],
            ['Classe de armadura', atributos ? ficha.ca : aDefinir],
            ['Iniciativa', atributos ? comSinal(ficha.iniciativa) : aDefinir],
            ['Deslocamento', ficha.deslocamentoInicial ? `${emNumero(ficha.deslocamentoInicial)} m` : aDefinir],
            ['Ouro', ficha.ouro === null ? aDefinir : `${ficha.ouro} PO`],
          ]}
        />
      </Bloco>
      <Bloco titulo="Atributos">
        <Resumo
          linhas={ATRIBUTOS.map(({ chave, nome }) => [
            nome,
            atributos ? `${atributos[chave]} (${comSinal(ficha.mod(chave))})` : aDefinir,
          ])}
        />
      </Bloco>
      <Bloco titulo="Perícias treinadas">
        {ficha.pericias.length === 0 ? (
          <p className="suave">A escolher.</p>
        ) : (
          <Resumo
            linhas={ficha.pericias.map((p) => [
              p.especialista ? `${p.nome} (especialização)` : p.nome,
              atributos ? comSinal(p.bonus) : aDefinir,
            ])}
          />
        )}
      </Bloco>
      {classe && atributos && (
        <Bloco titulo="Testes de resistência">
          <Resumo
            linhas={ATRIBUTOS.map(({ chave, nome }) => {
              const treinado = ficha.resistencias.includes(chave)
              return [
                treinado ? `${nome} (proficiente)` : nome,
                comSinal(
                  ficha.mod(chave) +
                    (treinado ? ficha.proficiencia : 0) +
                    ficha.somaNasResistencias,
                ),
              ]
            })}
          />
        </Bloco>
      )}
      {ficha.proficiencias.length > 0 && (
        <Bloco titulo="Outras proficiências">
          <p>{juntar(
              ficha.proficiencias.map((chave) =>
                ficha.especialistas.has(chave)
                  ? `${nomeDe(chave, catalogo)} (especialização)`
                  : nomeDe(chave, catalogo),
              ),
            )}.</p>
        </Bloco>
      )}
      {habilidades.length > 0 && (
        <Bloco titulo="Habilidades e traços">
          <p>{juntar(habilidades)}.</p>
        </Bloco>
      )}
      {ficha.idiomas.length > 0 && (
        <Bloco titulo="Idiomas">
          <p>{juntar(ficha.idiomas)}.</p>
        </Bloco>
      )}
      {(conjuracao || truques.length > 0 || conhecidas.length > 0 || outras.length > 0) && (
        <Bloco titulo="Magias">
          {atributos && (
            <Resumo
              linhas={ficha.cds.map(({ atributo, cd }) => [`CD com ${nomeDoAtributo(atributo)}`, cd])}
            />
          )}
          {truques.map((e) => (
            <p key={e.chave}>
              {e.titulo}: {nomesDasMagias(e.validas)}.
            </p>
          ))}
          {fontes.map((fonte) => (
            <p key={fonte}>
              {[ficha.raca?.nome, ficha.racaMae?.nome].includes(fonte) ? 'Da raça' : `De ${fonte}`}:{' '}
              {nomesDasMagias(outras.filter((m) => m.fonte === fonte).map((m) => m.magia))}.
            </p>
          ))}
          {conhecidas.length > 0 && (
            <p>{conjuracao?.grimorio ? 'No grimório' : 'Conhecidas'}: {nomesDasMagias(conhecidas)}.</p>
          )}
          {conjuracao?.prepara && atributos && conjuracao.preparadas.length === 0 && (
            <p>Preparadas: nenhuma ainda. Dá para marcar agora ou depois, na ficha.</p>
          )}
          {conjuracao && conjuracao.preparadas.length > 0 && (
            <p>Preparadas: {nomesDasMagias(conjuracao.preparadas)}.</p>
          )}
          {conjuracao && conjuracao.sempre.length > 0 && (
            <p>Sempre prontas: {nomesDasMagias(conjuracao.sempre)}.</p>
          )}
        </Bloco>
      )}
      <Bloco titulo="Equipamento">
        <p>
          {escolhas.trocaPorOuro
            ? 'Nada ainda. Compre pela mochila depois de concluir.'
            : ficha.itens.length > 0
              ? `${juntar(
                  somarRepetidos(ficha.itens).map(({ item, quantidade }) =>
                    quantidade > 1 ? `${quantidade}× ${nomeDe(item, catalogo)}` : nomeDe(item, catalogo),
                  ),
                )}.`
              : 'A escolher.'}
        </p>
      </Bloco>
    </>
  )
}

/** O antecedente e a classe podem dar o mesmo item. */
function somarRepetidos(itens: { item: string; quantidade: number }[]) {
  const total = new Map<string, number>()
  for (const { item, quantidade } of itens) total.set(item, (total.get(item) ?? 0) + quantidade)
  return [...total].map(([item, quantidade]) => ({ item, quantidade }))
}

function nomeDoAntecedente(escolhas: Escolhas, ficha: FichaMontada) {
  const personalizado = ficha.antecedente?.ouro === undefined
  return (personalizado && escolhas.nomeDoAntecedente?.trim()) || ficha.antecedente?.nome
}

export function EtapaRevisao(props: PropsDaEtapa & { irPara: (etapa: Etapa) => void }) {
  const { pendencias } = props.ficha
  return (
    <>
      {pendencias.length > 0 && (
        <Bloco titulo="Ainda falta" explica="Toque para ir direto à etapa.">
          <div className="opcoes">
            {pendencias.map((pendencia, i) => (
              <button
                key={i}
                type="button"
                className="opcao"
                onClick={() => props.irPara(pendencia.etapa)}
              >
                <strong>{NOMES[pendencia.etapa]}</strong>
                <span className="aviso">{pendencia.motivo}</span>
              </button>
            ))}
          </div>
        </Bloco>
      )}
      <ResumoDaFicha {...props} />
    </>
  )
}
