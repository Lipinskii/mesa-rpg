import { useState } from 'react'
import { idiomas } from '../../../convex/dados/idiomas'
import { pericias } from '../../../convex/dados/pericias'
import type { Efeito, Escolha } from '../../../convex/dados/tipos'
import type { Catalogo } from '../../../convex/regras/ficha'
import { comSinal, descreverEfeito, juntar, nomeDe, nomeDoAtributo } from '../../../convex/regras/textos'
import { lerHabilidade, limpo, novaChave, useCadastro } from './cadastro'
import type { QueDaDoCadastro } from './cadastro'
import EscolhaDoJogador from './EscolhaDoJogador'
import Habilidade from './Habilidade'
import { Marcar, Numero, Peca, Postos, Procurar, Selecao, Texto, Varios } from './pecas'
import { ESCOLHER, SEMPRE, atributos, efeitoNovo, ehJunto, escolhaNova } from './adicoes'
import type { Adicao, Atributo, Junto } from './adicoes'

const TITULOS: Record<Junto, string> = {
  atributo: 'Atributos',
  proficiencia: 'Proficiências',
  resistencia: 'Testes de resistência',
  idioma: 'Idiomas',
  magiaNaLista: 'Magias a mais na lista da classe',
}

/** Um bloco fechado, em uma linha: "Percepção, Espada longa e Escudos". */
function resumoDoBloco(tipo: Junto, efeitos: Efeito[], catalogo: Catalogo) {
  const nomes = efeitos.flatMap((e) => {
    if (e.tipo !== tipo || !ehJunto(e)) return []
    if (e.tipo === 'atributo') return [`${comSinal(e.bonus)} em ${nomeDoAtributo(e.atributo)}`]
    if (e.tipo === 'proficiencia') return [nomeDe(e.em, catalogo)]
    if (e.tipo === 'resistencia') return [nomeDoAtributo(e.atributo)]
    if (e.tipo === 'idioma') return [e.idioma]
    return [catalogo.magias.find((m) => m.chave === e.magia)?.nome ?? e.magia]
  })
  return `${juntar(nomes)}.`
}

/** Tudo o que uma raça, um talento, um antecedente ou um nível dá. */
function QueDa({ valor, aoMudar, sem = [] }: {
  valor: QueDaDoCadastro
  aoMudar: (valor: QueDaDoCadastro) => void
  /** O que não faz sentido aqui. */
  sem?: Adicao[]
}) {
  const cadastro = useCadastro()
  const { efeitos, escolhas } = valor
  // Os blocos que a pessoa abriu. Os outros mostram só o resumo.
  const [abertos, setAbertos] = useState<Junto[]>([])
  const [procurando, setProcurando] = useState(false)
  const mudarEfeitos = (novos: Efeito[]) => aoMudar({ ...valor, efeitos: novos })
  const trocar = (i: number, novo: Efeito | null) =>
    mudarEfeitos(efeitos.flatMap((e, n) => (n === i ? (novo ? [limpo(novo)] : []) : [e])))
  const trocarEscolha = (i: number, nova: Escolha | null) =>
    aoMudar({ ...valor, escolhas: escolhas.flatMap((e, n) => (n === i ? (nova ? [limpo(nova)] : []) : [e])) })

  function escreverHabilidade(dados: { nome: string; resumo: string } = { nome: '', resumo: '' }) {
    const chave = novaChave()
    cadastro.escrever({ chave, acao: 'passiva', ...dados })
    return chave
  }

  function adicionar(tipo: Adicao) {
    if (tipo === 'habilidade-nova') {
      return mudarEfeitos([...efeitos, { tipo: 'habilidade', habilidade: escreverHabilidade() }])
    }
    if (tipo === 'habilidade-pronta') return setProcurando(true)
    if (tipo in TITULOS) return setAbertos([...new Set([...abertos, tipo as Junto])])
    const efeito = efeitoNovo(tipo)
    if (efeito) return mudarEfeitos([...efeitos, efeito])
    const escolha = escolhaNova(tipo)
    if (escolha) aoMudar({ ...valor, escolhas: [...escolhas, escolha] })
  }

  const juntos = (Object.keys(TITULOS) as Junto[]).filter(
    (t) => abertos.includes(t) || efeitos.some((e) => e.tipo === t && ehJunto(e)),
  )
  const oferecer = (lista: readonly (readonly [Adicao, string])[]) => lista.filter(([t]) => !sem.includes(t))

  return (
    <div className="que-da">
      {juntos.map((tipo) => (
        <Peca
          key={tipo}
          titulo={TITULOS[tipo]}
          aoTirar={() => {
            setAbertos(abertos.filter((a) => a !== tipo))
            mudarEfeitos(efeitos.filter((e) => e.tipo !== tipo || !ehJunto(e)))
          }}
        >
          {abertos.includes(tipo) ? (
            <BlocoJunto tipo={tipo} efeitos={efeitos} aoMudar={mudarEfeitos} />
          ) : (
            <>
              <p>{resumoDoBloco(tipo, efeitos, cadastro.catalogo)}</p>
              <button type="button" className="mais-opcoes" onClick={() => setAbertos([...abertos, tipo])}>
                Mudar {TITULOS[tipo].toLowerCase()}
              </button>
            </>
          )}
        </Peca>
      ))}

      {efeitos.map((e, i) => {
        if (ehJunto(e) || e.tipo === 'deslocamento') return null
        if (e.tipo === 'habilidade') {
          return <Habilidade key={e.habilidade} chave={e.habilidade} aoTirar={() => trocar(i, null)} />
        }
        if (e.tipo === 'magia') {
          return (
            <MagiaDada
              key={`${i}-${efeitos.length}`}
              efeito={e}
              aoMudar={(novo, recurso) => {
                const outros = efeitos.flatMap((x, n) => {
                  if (n === i) return novo ? [limpo(novo)] : []
                  // A habilidade que contava os usos desta magia sai com ela.
                  const eraDela = x.tipo === 'habilidade' && x.habilidade === e.recurso
                  return eraDela && novo?.recurso !== e.recurso && cadastro.podeMudar(x.habilidade) ? [] : [x]
                })
                mudarEfeitos(recurso ? [...outros, { tipo: 'habilidade', habilidade: recurso }] : outros)
              }}
            />
          )
        }
        return (
          <OutroEfeito
            key={`${i}-${e.tipo}-${efeitos.length}`}
            efeito={e}
            aoMudar={(novo) => trocar(i, novo)}
            aoTirar={() => trocar(i, null)}
          />
        )
      })}

      {procurando && (
        <Peca titulo="Habilidade que já existe" aoTirar={() => setProcurando(false)}>
          <Procurar
            nome="Qual habilidade"
            opcoes={cadastro.catalogo.habilidades
              .filter((h) => !h.arquivado && !efeitos.some((e) => e.tipo === 'habilidade' && e.habilidade === h.chave))
              .map((h) => ({ chave: h.chave, nome: h.nome, detalhe: h.resumo.slice(0, 90) }))}
            aoEscolher={(habilidade) => {
              setProcurando(false)
              mudarEfeitos([...efeitos, { tipo: 'habilidade', habilidade }])
            }}
          />
        </Peca>
      )}

      {escolhas.map((e, i) => (
        <EscolhaDoJogador
          key={e.chave}
          escolha={e}
          aoMudar={(nova) => trocarEscolha(i, nova)}
          aoTirar={() => trocarEscolha(i, null)}
          escreverHabilidade={escreverHabilidade}
          comRecurso={(nova, recurso) =>
            aoMudar({
              efeitos: [
                ...efeitos.filter((x) => !(x.tipo === 'habilidade' && x.habilidade === e.recurso && e.recurso !== nova.recurso)),
                ...(recurso ? [{ tipo: 'habilidade' as const, habilidade: recurso }] : []),
              ],
              escolhas: escolhas.map((x, n) => (n === i ? limpo(nova) : x)),
            })
          }
        />
      ))}

      <label>
        Adicionar
        <select value="" onChange={(e) => adicionar(e.target.value as Adicao)}>
          <option value="">Escolha o que adicionar</option>
          <optgroup label="O personagem ganha">
            {oferecer(SEMPRE).map(([t, nome]) => <option key={t} value={t}>{nome}</option>)}
          </optgroup>
          <optgroup label="O jogador escolhe">
            {oferecer(ESCOLHER).map(([t, nome]) => <option key={t} value={t}>{nome}</option>)}
          </optgroup>
        </select>
      </label>
    </div>
  )
}

const DE_ARMAS = ['armaduras-leves', 'armaduras-medias', 'armaduras-pesadas', 'escudos', 'armas-simples', 'armas-marciais'] as const

function BlocoJunto({ tipo, efeitos, aoMudar }: {
  tipo: Junto
  efeitos: Efeito[]
  aoMudar: (efeitos: Efeito[]) => void
}) {
  const { catalogo } = useCadastro()
  const outros = efeitos.filter((e) => e.tipo !== tipo || !ehJunto(e))
  // Os do bloco vão para o começo, na ordem em que foram postos.
  const por = (novos: Efeito[]) => aoMudar([...novos, ...outros])

  if (tipo === 'atributo') {
    const bonus = new Map<string, number>()
    for (const e of efeitos) if (e.tipo === 'atributo' && ehJunto(e)) bonus.set(e.atributo, (bonus.get(e.atributo) ?? 0) + e.bonus)
    const mexer = (atributo: Atributo, passo: number) => {
      bonus.set(atributo, (bonus.get(atributo) ?? 0) + passo)
      por(atributos.flatMap(([a]) => (bonus.get(a) ? [{ tipo: 'atributo', atributo: a, bonus: bonus.get(a)! }] : [])))
    }
    return (
      <div className="passos">
        {atributos.map(([chave, nome]) => (
          <div key={chave} className="contador">
            {nome}
            <span>
              <button type="button" className="discreto" aria-label={`Diminuir ${nome}`} onClick={() => mexer(chave, -1)}>−</button>
              <output>{bonus.get(chave) ?? 0}</output>
              <button type="button" className="discreto" aria-label={`Aumentar ${nome}`} onClick={() => mexer(chave, 1)}>+</button>
            </span>
          </div>
        ))}
      </div>
    )
  }
  if (tipo === 'resistencia') {
    const deles = efeitos.filter((e) => e.tipo === 'resistencia')
    return (
      <Varios
        nome="Quais"
        opcoes={atributos}
        marcados={deles.map((e) => e.atributo)}
        aoMudar={(quais) => por(quais.map((a) =>
          deles.find((e) => e.atributo === a) ?? { tipo: 'resistencia', atributo: a as Atributo, habilidade: '' },
        ))}
      />
    )
  }
  if (tipo === 'idioma') {
    return (
      <Varios
        nome="Quais"
        opcoes={idiomas.map((i) => [i, i] as const)}
        marcados={efeitos.flatMap((e) => (e.tipo === 'idioma' ? [e.idioma] : []))}
        aoMudar={(quais) => por(quais.map((idioma) => ({ tipo: 'idioma', idioma })))}
      />
    )
  }
  if (tipo === 'magiaNaLista') {
    const tem = efeitos.flatMap((e) => (e.tipo === 'magiaNaLista' ? [e.magia] : []))
    const mudar = (magias: string[]) => por(magias.map((magia) => ({ tipo: 'magiaNaLista', magia })))
    return (
      <>
        <p className="suave">O jogador ainda precisa aprender ou preparar cada uma.</p>
        <Postos
          itens={tem.map((m) => ({ chave: m, nome: catalogo.magias.find((x) => x.chave === m)?.nome ?? m }))}
          aoTirar={(chave) => mudar(tem.filter((m) => m !== chave))}
        />
        <Procurar
          nome="Procurar magia"
          opcoes={catalogo.magias.filter((m) => m.circulo > 0 && !tem.includes(m.chave)).map((m) => ({ chave: m.chave, nome: m.nome, detalhe: `${m.circulo}º círculo` }))}
          aoEscolher={(chave) => mudar([...tem, chave])}
        />
      </>
    )
  }
  const tem = efeitos.flatMap((e) => (e.tipo === 'proficiencia' ? [e.em] : []))
  const mudar = (quais: string[]) => por([...new Set(quais)].map((em) => ({ tipo: 'proficiencia', em })))
  const listadas: string[] = [...Object.keys(pericias), ...DE_ARMAS]
  const equipaveis = catalogo.itens.filter(
    (i) => !i.arquivado && /^(armas-|ferramentas|instrumentos|jogos|veiculos)/.test(i.categoria) && !tem.includes(i.chave),
  )
  return (
    <>
      <Varios nome="Perícias" opcoes={Object.entries(pericias).map(([c, p]) => [c, p.nome] as const)} marcados={tem} aoMudar={mudar} />
      <Varios nome="Armaduras e armas" opcoes={DE_ARMAS.map((c) => [c, nomeDe(c, catalogo)] as const)} marcados={tem} aoMudar={mudar} />
      <Postos
        itens={tem.filter((t) => !listadas.includes(t)).map((t) => ({ chave: t, nome: nomeDe(t, catalogo) }))}
        aoTirar={(chave) => mudar(tem.filter((t) => t !== chave))}
      />
      <Procurar nome="Uma arma ou ferramenta certa" opcoes={equipaveis} aoEscolher={(chave) => mudar([...tem, chave])} />
    </>
  )
}

/** Uma magia que se ganha pronta: gastando espaço, ou com usos só dela. */
function MagiaDada({ efeito: e, aoMudar }: {
  efeito: Extract<Efeito, { tipo: 'magia' }>
  /** Com "recurso", entra junto a habilidade nova que conta os usos. */
  aoMudar: (efeito: Extract<Efeito, { tipo: 'magia' }> | null, recurso?: string) => void
}) {
  const cadastro = useCadastro()
  const { catalogo } = cadastro
  const magia = catalogo.magias.find((m) => m.chave === e.magia)
  const conta = e.recurso ? lerHabilidade(e.recurso, cadastro) : undefined
  const comoSai = !e.recurso ? '' : conta?.voltaNo === 'curto' ? 'curto' : 'longo'

  if (!magia) {
    return (
      <Peca titulo="Magia ou truque" aoTirar={() => aoMudar(null)}>
        <Procurar
          nome="Qual magia"
          opcoes={catalogo.magias.filter((m) => !m.arquivado).map((m) => ({
            chave: m.chave, nome: m.nome, detalhe: m.circulo === 0 ? 'Truque' : `${m.circulo}º círculo`,
          }))}
          aoEscolher={(chave) => aoMudar({ ...e, magia: chave })}
        />
      </Peca>
    )
  }
  function mudarComoSai(como: '' | 'longo' | 'curto') {
    if (como === '') return aoMudar({ ...e, recurso: undefined })
    if (conta && cadastro.podeMudar(conta.chave)) return cadastro.escrever({ ...conta, voltaNo: como })
    const chave = novaChave()
    cadastro.escrever({
      chave, nome: magia!.nome, resumo: `Conjura ${magia!.nome} sem gastar espaço de magia.`,
      acao: 'especial', usos: [{ nivel: e.nivel ?? 1, quantos: 1 }], voltaNo: como,
    })
    aoMudar({ ...e, recurso: chave }, chave)
  }
  return (
    <Peca titulo={`${magia.circulo === 0 ? 'Truque' : 'Magia'}: ${magia.nome}`} aoTirar={() => aoMudar(null)}>
      <div className="duas">
        <Numero
          nome="A partir do nível"
          valor={e.nivel ?? 1}
          aoMudar={(nivel) => {
            if (conta && cadastro.podeMudar(conta.chave) && conta.usos?.length === 1) {
              cadastro.escrever({ ...conta, usos: [{ ...conta.usos[0], nivel }] })
            }
            aoMudar({ ...e, nivel })
          }}
        />
        <Selecao
          nome="Conjura com"
          valor={e.atributo ?? ''}
          opcoes={[['', 'O da classe, se ela conjurar'], ...atributos]}
          aoMudar={(a: Atributo | '') => aoMudar({ ...e, atributo: a || undefined })}
        />
      </div>
      {magia.circulo > 0 && !e.noGrimorio && (
        <Selecao
          nome="Como sai"
          valor={comoSai}
          opcoes={[
            ['', 'Sempre pronta, gastando espaço de magia'],
            ['longo', 'Sem gastar espaço, 1 vez por descanso longo'],
            ['curto', 'Sem gastar espaço, 1 vez por descanso curto'],
          ]}
          aoMudar={mudarComoSai}
        />
      )}
      {conta && <p className="suave">Os usos ficam na habilidade {conta.nome}, mais abaixo.</p>}
    </Peca>
  )
}

function OutroEfeito({ efeito: e, aoMudar, aoTirar }: {
  efeito: Efeito
  aoMudar: (efeito: Efeito) => void
  aoTirar: () => void
}) {
  const { catalogo } = useCadastro()
  const peca = (titulo: string, campos: React.ReactNode) => <Peca titulo={titulo} aoTirar={aoTirar}>{campos}</Peca>
  switch (e.tipo) {
    case 'texto':
      return peca(e.nome || 'Traço', (
        <>
          <Texto nome="Nome do traço" valor={e.nome} aoMudar={(nome) => aoMudar({ ...e, nome })} />
          <Texto nome="O que faz" linhas={3} valor={e.texto} aoMudar={(texto) => aoMudar({ ...e, texto })} />
        </>
      ))
    case 'deslocamentoExtra':
      return peca('Mais deslocamento', (
        <>
          <Numero nome="Quantos metros a mais" valor={e.metros} aoMudar={(metros) => aoMudar({ ...e, metros })} />
          <Selecao
            nome="Quando vale"
            valor={e.semArmadura ? 'sem' : e.comPesada ? 'sempre' : 'leve'}
            opcoes={[['sempre', 'Sempre'], ['leve', 'Sem armadura pesada'], ['sem', 'Sem armadura e sem escudo']]}
            aoMudar={(q) => aoMudar({ ...e, semArmadura: q === 'sem' || undefined, comPesada: q === 'sempre' || undefined })}
          />
        </>
      ))
    case 'pvPorNivel':
      return peca('Mais vida por nível', <Numero nome="Quanto por nível" valor={e.bonus} aoMudar={(bonus) => aoMudar({ ...e, bonus })} />)
    case 'ca':
      return peca('CA sem armadura', (
        <>
          <Numero nome="Começa em" valor={e.base} aoMudar={(base) => aoMudar({ ...e, base })} />
          <Varios nome="Soma o modificador de" opcoes={atributos} marcados={e.somar} aoMudar={(somar) => aoMudar({ ...e, somar: somar as Atributo[] })} />
          <Marcar nome="Vale também com escudo" valor={!e.semEscudo} aoMudar={(vale) => aoMudar({ ...e, semEscudo: !vale || undefined })} />
        </>
      ))
    case 'iniciativa':
      return peca('Bônus na iniciativa', (
        <div className="duas">
          <Numero nome="Soma" valor={e.bonus} aoMudar={(n) => aoMudar({ ...e, bonus: Number.isNaN(n) ? undefined : n })} />
          <Selecao nome="E também" valor={e.atributo ?? ''} opcoes={[['', 'Nada mais'], ...atributos]} aoMudar={(a: Atributo | '') => aoMudar({ ...e, atributo: a || undefined })} />
        </div>
      ))
    case 'percepcaoPassiva':
      return peca('Percepção passiva', <Numero nome="Soma" valor={e.bonus} aoMudar={(bonus) => aoMudar({ ...e, bonus })} />)
    case 'somaNasResistencias':
      return peca('Soma em todas as resistências', <Selecao nome="O modificador de" valor={e.atributo} opcoes={atributos} aoMudar={(atributo: Atributo) => aoMudar({ ...e, atributo })} />)
    case 'desarmado':
      return peca('Dado do soco', <Texto nome="Dado" exemplo="1d4" maximo={5} valor={e.dado} aoMudar={(dado) => aoMudar({ ...e, dado })} />)
    case 'maisUsos': {
      const qual = catalogo.habilidades.find((h) => h.chave === e.habilidade)
      return peca(qual ? `Mais usos de ${qual.nome}` : 'Mais usos de uma habilidade', (
        <>
          {!qual && <Procurar nome="De qual habilidade" opcoes={catalogo.habilidades.filter((h) => h.usos && !h.arquivado)} aoEscolher={(habilidade) => aoMudar({ ...e, habilidade })} />}
          <Numero nome="Quantos usos a mais" valor={e.quantos} aoMudar={(quantos) => aoMudar({ ...e, quantos })} />
        </>
      ))
    }
    default: {
      // Os mais raros vêm de uma cópia, e dá para manter ou tirar.
      const { nome, texto } = descreverEfeito(e, catalogo)
      return peca(nome, <p className="suave">{texto}</p>)
    }
  }
}

export default QueDa
