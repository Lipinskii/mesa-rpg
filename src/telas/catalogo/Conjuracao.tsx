import { useState } from 'react'
import type { DadosDe } from '../../../convex/dados/conteudo'
import { ESTA } from '../../../convex/regras/conteudo'
import { APRENDE, QUANTOS_TRUQUES, RITMOS, comConjuracao, lerConjuracao } from '../../../convex/regras/conjuracao'
import type { Aprende, Ritmo } from '../../../convex/regras/conjuracao'
import { limpo, useCadastro } from './cadastro'
import { Marcar, Peca, Postos, Procurar, Selecao } from './pecas'
import { atributos } from './adicoes'
import type { Atributo } from './adicoes'

type Dados = Pick<DadosDe<'classes'>, 'niveis' | 'conjuracao'>
type Dela = NonNullable<Dados['conjuracao']>
const SO_DELA = 'so-dela'

/** Como a classe ou a subclasse conjura. Os espaços e as magias de cada nível saem daqui. */
function Conjuracao({ dados, chave, nome, daSubclasse, aoMudar }: {
  dados: Dados
  /** A chave da própria classe, ou a provisória, enquanto ela não foi salva. */
  chave: string
  nome: string
  daSubclasse?: boolean
  aoMudar: (dados: Dados) => void
}) {
  const { catalogo, listas } = useCadastro()
  const c = dados.conjuracao
  const propria = !!c && (!c.lista || c.lista === chave)
  const daLista = propria ? chave : (c?.lista ?? 'mago')
  const [atual, setAtual] = useState(() => c && lerConjuracao(dados.niveis, daLista, c))
  const outras = listas.filter((l) => l.chave !== chave && l.chave !== ESTA)
  const nomeDaLista = (lista: string) =>
    (lista === chave ? nome.trim() || 'sua lista' : listas.find((l) => l.chave === lista)?.nome ?? 'magia').toLowerCase()

  function montar(conjura: Dela, como: { ritmo: Ritmo; aprende: Aprende; truques: number }) {
    const lista = !conjura.lista ? chave : conjura.lista
    setAtual(como)
    aoMudar({
      conjuracao: limpo({
        ...conjura,
        prepara: como.aprende === 'prepara' || como.aprende === 'grimorio',
        grimorio: como.aprende === 'grimorio' || undefined,
        pacto: como.ritmo === 'pacto' || undefined,
        metade: como.ritmo === 'meio' || como.ritmo === 'meio-cedo' || undefined,
      }),
      niveis: comConjuracao(dados.niveis, { ...como, lista, nomeDaLista: nomeDaLista(lista) }),
    })
  }
  const padrao = daSubclasse
    ? { ritmo: 'terco', aprende: 'terco', truques: 2 } as const
    : { ritmo: 'completo', aprende: 'prepara', truques: 3 } as const
  const como = atual ?? padrao
  const magias = c?.magias ?? []

  return (
    <>
      <Marcar
        nome={daSubclasse ? 'Passa a conjurar magias por causa dela' : 'Conjura magias'}
        valor={!!c}
        aoMudar={(sim) => {
          if (sim) return montar({ atributo: 'inteligencia', prepara: true, lista: 'mago' }, padrao)
          setAtual(undefined)
          aoMudar({ conjuracao: undefined, niveis: comConjuracao(dados.niveis, null) })
        }}
      />
      {c && (
        <Peca titulo="Como conjura">
          <Selecao nome="Conjura com" valor={c.atributo} opcoes={atributos} aoMudar={(atributo: Atributo) => aoMudar({ ...dados, conjuracao: { ...c, atributo } })} />
          <Selecao
            nome="Espaços de magia"
            valor={atual ? como.ritmo : ''}
            opcoes={[...(atual ? [] : [['', 'Como está nos níveis'] as const]), ...(Object.entries(RITMOS) as [Ritmo, string][])]}
            aoMudar={(ritmo) => ritmo && montar(c, { ...como, ritmo })}
          />
          <Selecao
            nome="Como aprende as magias"
            valor={atual ? como.aprende : ''}
            opcoes={[...(atual ? [] : [['', 'Como está nos níveis'] as const]), ...(Object.entries(APRENDE) as [Aprende, { nome: string }][]).map(([a, x]) => [a, x.nome] as const)]}
            aoMudar={(aprende) => aprende && montar(c, { ...como, aprende })}
          />
          <Selecao
            nome="Truques no começo"
            valor={atual ? String(como.truques) : ''}
            opcoes={[...(atual ? [] : [['', 'Como está nos níveis'] as const]), ...QUANTOS_TRUQUES.map((n) => [String(n), n === 0 ? 'Nenhum' : String(n)] as const)]}
            aoMudar={(n: string) => n && montar(c, { ...como, truques: Number(n) })}
          />
          {como.truques > 0 && <p className="suave">Ganha mais um truque nos níveis 4 e 10.</p>}
          <Selecao
            nome="De qual lista"
            valor={propria ? SO_DELA : daLista}
            opcoes={[...outras.map((l) => [l.chave, `A de ${l.nome}`] as const), ...(daSubclasse ? [] : [[SO_DELA, 'Uma lista só dela'] as const])]}
            aoMudar={(l: string) => montar(l === SO_DELA ? { ...c, lista: undefined, magias } : { ...c, lista: l, magias: undefined }, como)}
          />
          {propria && !daSubclasse && (
            <>
              <p className="suave">
                {magias.length === 0 ? 'A lista está vazia. Comece copiando a de outra classe, ou procure uma a uma.' : `${magias.length} magias na lista, contando os truques.`}
              </p>
              <Selecao
                nome="Copiar a lista de"
                valor=""
                opcoes={[['', 'Escolha uma classe'], ...outras.map((l) => [l.chave, l.nome] as const)]}
                aoMudar={(l: string) => aoMudar({
                  ...dados,
                  conjuracao: { ...c, magias: [...new Set([...magias, ...catalogo.magias.filter((m) => m.classes.includes(l)).map((m) => m.chave)])] },
                })}
              />
              <Procurar
                nome="Procurar magia"
                opcoes={catalogo.magias.filter((m) => !m.arquivado && !magias.includes(m.chave)).map((m) => ({ chave: m.chave, nome: m.nome, detalhe: m.circulo === 0 ? 'Truque' : `${m.circulo}º círculo` }))}
                aoEscolher={(m) => aoMudar({ ...dados, conjuracao: { ...c, magias: [...magias, m] } })}
              />
              <div className="rolagem">
                <Postos
                  itens={magias.map((m) => ({ chave: m, nome: catalogo.magias.find((x) => x.chave === m)?.nome ?? m })).sort((a, b) => a.nome.localeCompare(b.nome))}
                  aoTirar={(m) => aoMudar({ ...dados, conjuracao: { ...c, magias: magias.filter((x) => x !== m) } })}
                />
              </div>
            </>
          )}
          <Marcar nome="Conjura rituais sem gastar espaço" valor={!!c.ritual} aoMudar={(s) => aoMudar({ ...dados, conjuracao: limpo({ ...c, ritual: s || undefined }) })} />
          <Selecao
            nome="Foco para conjurar"
            valor={c.foco ?? ''}
            opcoes={[
              ['', 'Só a bolsa de componentes'], ['focos-arcanos', 'Foco arcano'], ['simbolos-sagrados', 'Símbolo sagrado'],
              ['focos-druidicos', 'Foco druídico'], ['instrumentos', 'Instrumento musical'], ['ferramentas-de-artesao', 'Ferramentas de artesão'],
            ]}
            aoMudar={(f: string) => aoMudar({ ...dados, conjuracao: limpo({ ...c, foco: f || undefined }) })}
          />
        </Peca>
      )}
    </>
  )
}

export default Conjuracao
