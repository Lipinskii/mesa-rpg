import type { DadosDe } from '../../../convex/dados/conteudo'
import { nomeDe } from '../../../convex/regras/textos'
import { limpo, useCadastro } from './cadastro'
import { ListaDeItens } from './CamposDoItem'
import Equipamento from './Equipamento'
import { Marcar, Numero, Selecao } from './pecas'
import QueDa from './QueDa'
import { atributos } from './adicoes'
import type { Adicao, Atributo } from './adicoes'

type Props<T extends 'racas' | 'talentos' | 'antecedentes'> = {
  dados: DadosDe<T>
  aoMudar: (dados: DadosDe<T>) => void
}

export function CamposDaRaca({ dados: d, aoMudar }: Props<'racas'>) {
  const { catalogo } = useCadastro()
  const maes = catalogo.racas.filter((r) => !r.racaMae && !r.arquivado)
  const deslocamento = d.efeitos.find((e) => e.tipo === 'deslocamento')
  return (
    <>
      <Selecao
        nome="É uma raça ou uma sub-raça?"
        valor={d.racaMae ?? ''}
        opcoes={[['', 'Uma raça'], ...maes.map((r) => [r.chave, `Sub-raça de ${r.nome}`] as const)]}
        aoMudar={(m: string) => aoMudar(limpo({
          ...d, racaMae: m || undefined,
          efeitos: m ? d.efeitos.filter((e) => e.tipo !== 'deslocamento') : d.efeitos,
        }))}
      />
      {d.racaMae
        ? (
          <p className="suave">
            Ganha tudo da raça principal, mais o que estiver aqui.
            {catalogo.racas.find((r) => r.chave === d.racaMae)?.soDoMestre && ' A principal está escondida dos jogadores, então esta também não aparece para eles.'}
          </p>
        )
        : (
          <Numero
            nome="Deslocamento em metros"
            exemplo="9"
            valor={deslocamento?.metros}
            aoMudar={(metros) => aoMudar({
              ...d, efeitos: [{ tipo: 'deslocamento', metros }, ...d.efeitos.filter((e) => e.tipo !== 'deslocamento')],
            })}
          />
        )}
      <h3>O que ela dá</h3>
      <QueDa sem={['melhoria', 'magiaNaLista']} valor={d} aoMudar={(queDa) => aoMudar({ ...d, ...queDa })} />
    </>
  )
}

const ARMADURAS = ['armaduras-leves', 'armaduras-medias', 'armaduras-pesadas', 'escudos', 'armas-marciais']

export function CamposDoTalento({ dados: d, aoMudar }: Props<'talentos'>) {
  const { catalogo } = useCadastro()
  const r = d.requisito
  const pede = !r ? '' : r.conjurador ? 'conjurador' : r.proficiencia ? 'proficiencia' : 'atributo'
  const sem: Adicao[] = ['melhoria', 'talento', 'magiaNaLista']
  return (
    <>
      <Selecao
        nome="O que ele pede"
        valor={pede}
        opcoes={[
          ['', 'Nada'], ['atributo', 'Um mínimo em um atributo'], ['proficiencia', 'Uma proficiência'],
          ['conjurador', 'Saber conjurar alguma magia'],
        ]}
        aoMudar={(p) => aoMudar(limpo({
          ...d,
          requisito: p === 'atributo' ? { atributo: 'forca', minimo: 13 }
            : p === 'proficiencia' ? { proficiencia: 'armaduras-leves' }
            : p === 'conjurador' ? { conjurador: true } : undefined,
        }))}
      />
      {pede === 'atributo' && r && (
        <div className="duas">
          <Selecao nome="Atributo" valor={r.atributo ?? 'forca'} opcoes={atributos} aoMudar={(atributo: Atributo) => aoMudar({ ...d, requisito: { ...r, atributo } })} />
          <Numero nome="Mínimo" valor={r.minimo} aoMudar={(minimo) => aoMudar({ ...d, requisito: { ...r, minimo } })} />
          <Selecao nome="Ou, no lugar dele" valor={r.ou ?? ''} opcoes={[['', 'Nenhum'], ...atributos]} aoMudar={(ou: Atributo | '') => aoMudar({ ...d, requisito: limpo({ ...r, ou: ou || undefined }) })} />
        </div>
      )}
      {pede === 'proficiencia' && r && (
        <Selecao nome="Proficiência em" valor={r.proficiencia ?? ''} opcoes={ARMADURAS.map((c) => [c, nomeDe(c, catalogo)] as const)} aoMudar={(proficiencia: string) => aoMudar({ ...d, requisito: { proficiencia } })} />
      )}
      {pede && <p className="suave">Quem não cumpre ainda pode pegar, com um aviso na ficha.</p>}
      <Marcar nome="Dá para pegar mais de uma vez" valor={!!d.repete} aoMudar={(s) => aoMudar(limpo({ ...d, repete: s || undefined }))} />
      <h3>O que ele dá</h3>
      <QueDa sem={sem} valor={d} aoMudar={(queDa) => aoMudar({ ...d, ...queDa })} />
    </>
  )
}

export function CamposDoAntecedente({ dados: d, aoMudar }: Props<'antecedentes'>) {
  return (
    <>
      <Numero nome="Ouro no começo, em PO" exemplo="15" valor={d.ouro} aoMudar={(ouro) => aoMudar({ ...d, ouro })} />
      <h3>O que ele dá</h3>
      <p className="suave">Costuma ser duas perícias, dois idiomas ou ferramentas, e uma habilidade.</p>
      <QueDa sem={['melhoria', 'magiaNaLista', 'pvPorNivel', 'ca', 'desarmado', 'especializacao']} valor={d} aoMudar={(queDa) => aoMudar({ ...d, ...queDa })} />
      <h3>Equipamento</h3>
      <ListaDeItens titulo="Todos recebem" itens={d.itens} aoMudar={(itens) => aoMudar({ ...d, itens })} />
      <Equipamento grupos={d.equipamento ?? []} aoMudar={(equipamento) => aoMudar(limpo({ ...d, equipamento: equipamento.length > 0 ? equipamento : undefined }))} />
    </>
  )
}
