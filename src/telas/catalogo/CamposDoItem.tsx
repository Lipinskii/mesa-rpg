import type { DadosDe } from '../../../convex/dados/conteudo'
import { nomeDaCategoria, nomeDoDano } from '../../../convex/regras/textos'
import { limpo, useCadastro } from './cadastro'
import { Marcar, Numero, Postos, Procurar, Selecao, Texto, Varios } from './pecas'
import { atributos } from './adicoes'
import type { Atributo } from './adicoes'
import { TIPOS_DE_DANO } from './listas'

type Dados = DadosDe<'itens'>
type Propriedade = NonNullable<Dados['propriedades']>[number]
const PROPRIEDADES: [Propriedade, string][] = [
  ['acuidade', 'Acuidade'], ['leve', 'Leve'], ['pesada', 'Pesada'], ['duas-maos', 'Duas mãos'],
  ['versatil', 'Versátil'], ['alcance', 'Alcance longo'], ['arremesso', 'Arremesso'], ['municao', 'Munição'],
  ['recarga', 'Recarga'], ['especial', 'Especial'],
]
const RARIDADES = ['comum', 'incomum', 'raro', 'muito raro', 'lendário', 'artefato']
/** Quanto de Destreza cada tipo de armadura deixa somar. Na leve, tudo. */
const DESTREZA: Record<string, number> = { 'armaduras-medias': 2, 'armaduras-pesadas': 0 }

function CamposDoItem({ dados: d, aoMudar }: { dados: Dados; aoMudar: (dados: Dados) => void }) {
  const { catalogo } = useCadastro()
  const mudar = (mudanca: Partial<Dados>) => aoMudar(limpo({ ...d, ...mudanca }))
  const ehArma = d.categoria.startsWith('armas-')
  const ehArmadura = d.categoria.startsWith('armaduras-')
  const ehEscudo = d.categoria === 'escudos'
  const ehMagico = d.categoria === 'itens-magicos'
  const propriedades = d.propriedades ?? []
  const temAlcance = propriedades.some((p) => p === 'arremesso' || p === 'municao')
  // Só as que não têm outras dentro.
  const finais = catalogo.categorias.filter((c) => !catalogo.categorias.some((x) => x.mae === c.chave))

  function mudarCategoria(categoria: string) {
    const arma = categoria.startsWith('armas-')
    const armadura = categoria.startsWith('armaduras-')
    mudar({
      categoria,
      // Some o que não serve mais, para não ficar guardado sem aparecer.
      ...(!arma && { dano: undefined, base: undefined, propriedades: undefined, alcance: undefined, municao: undefined }),
      ...(arma && !d.dano && { dano: { dados: '', tipo: 'corte' } }),
      ca: armadura
        ? limpo({ base: d.ca && 'base' in d.ca ? d.ca.base : NaN, maximoDestreza: DESTREZA[categoria] })
        : categoria === 'escudos' ? { bonus: d.ca && 'bonus' in d.ca ? d.ca.bonus : 2 } : undefined,
      ...(!armadura && { forcaMinima: undefined, atrapalhaFurtividade: undefined, metal: undefined }),
      ...(categoria !== 'itens-magicos' && { vestivel: undefined, bonus: undefined, atributos: undefined }),
      ...(!arma && !armadura && categoria !== 'escudos' && { magico: undefined }),
    })
  }
  const fixo = Object.entries(d.atributos ?? {})[0]
  const dano = d.dano ?? { dados: '', tipo: 'corte' }

  return (
    <>
      <Selecao
        nome="Categoria"
        valor={d.categoria}
        opcoes={finais.map((c) => [c.chave, nomeDaCategoria(c.chave, catalogo)] as const)}
        aoMudar={mudarCategoria}
      />
      <div className="duas">
        <Numero nome="Preço em PO" valor={d.preco / 100} aoMudar={(n) => mudar({ preco: Number.isNaN(n) ? 0 : Math.round(n * 100) })} />
        <Numero nome="Peso em kg" valor={d.peso} aoMudar={(n) => mudar({ peso: Number.isNaN(n) ? 0 : n })} />
      </div>

      {ehArma && (
        <>
          <div className="duas">
            <Texto nome="Dano" exemplo="1d8" maximo={10} valor={dano.dados} aoMudar={(dados) => mudar({ dano: { ...dano, dados: dados.trim().toLowerCase() } })} />
            <Selecao nome="Tipo de dano" valor={dano.tipo} opcoes={TIPOS_DE_DANO.map((t) => [t, nomeDoDano(t)] as const)} aoMudar={(tipo: string) => mudar({ dano: { ...dano, tipo } })} />
          </div>
          <Selecao
            nome="Conta como qual arma, para a proficiência"
            valor={d.base ?? ''}
            opcoes={[['', 'Só pelo grupo dela'], ...catalogo.itens
              .filter((i) => i.categoria.startsWith('armas-') && !i.campanhaId && !i.base && !i.arquivado && !i.raridade)
              .map((i) => [i.chave, i.nome] as const)]}
            aoMudar={(b: string) => mudar({ base: b || undefined })}
          />
          <Varios
            nome="Propriedades"
            opcoes={PROPRIEDADES}
            marcados={propriedades}
            aoMudar={(quais) => {
              const novas = quais as Propriedade[]
              const comAlcance = novas.some((p) => p === 'arremesso' || p === 'municao')
              mudar({
                propriedades: novas,
                dano: limpo({ ...dano, versatil: novas.includes('versatil') ? (dano.versatil ?? '') : undefined }),
                alcance: comAlcance ? (d.alcance ?? { normal: NaN, longo: NaN }) : undefined,
                municao: novas.includes('municao') ? d.municao : undefined,
              })
            }}
          />
          {propriedades.includes('versatil') && (
            <Texto nome="Dano com as duas mãos" exemplo="1d10" maximo={10} valor={dano.versatil ?? ''} aoMudar={(versatil) => mudar({ dano: { ...dano, versatil: versatil.trim().toLowerCase() } })} />
          )}
          {temAlcance && (
            <div className="duas">
              <Numero nome="Alcance em metros" exemplo="24" valor={d.alcance?.normal} aoMudar={(normal) => mudar({ alcance: { longo: NaN, ...d.alcance, normal } })} />
              <Numero nome="Alcance longo" exemplo="96" valor={d.alcance?.longo} aoMudar={(longo) => mudar({ alcance: { normal: NaN, ...d.alcance, longo } })} />
            </div>
          )}
          {propriedades.includes('municao') && (
            <Selecao
              nome="O que ela dispara"
              valor={d.municao ?? ''}
              opcoes={[['', 'Não marcar'], ...catalogo.itens.filter((i) => i.categoria === 'municao').map((i) => [i.chave, i.nome] as const)]}
              aoMudar={(m: string) => mudar({ municao: m || undefined })}
            />
          )}
        </>
      )}

      {ehArmadura && d.ca && 'base' in d.ca && (
        <>
          <Numero nome="CA, sem a Destreza" exemplo="14" valor={d.ca.base} aoMudar={(base) => mudar({ ca: { ...d.ca, base } as Dados['ca'] })} />
          <p className="suave">
            {d.categoria === 'armaduras-leves' ? 'A Destreza soma inteira.' : d.categoria === 'armaduras-medias' ? 'A Destreza soma até 2.' : 'A Destreza não soma.'}
          </p>
          <Marcar nome="Desvantagem em Furtividade" valor={!!d.atrapalhaFurtividade} aoMudar={(s) => mudar({ atrapalhaFurtividade: s || undefined })} />
          <Marcar nome="É de metal" valor={!!d.metal} aoMudar={(s) => mudar({ metal: s || undefined })} />
          <Numero nome="Força mínima, se pedir" valor={d.forcaMinima} aoMudar={(n) => mudar({ forcaMinima: Number.isNaN(n) ? undefined : n })} />
        </>
      )}
      {ehEscudo && d.ca && 'bonus' in d.ca && (
        <Numero nome="Quanto soma na CA" valor={d.ca.bonus} aoMudar={(bonus) => mudar({ ca: { bonus } })} />
      )}
      {(ehArma || ehArmadura || ehEscudo) && (
        <>
          <Selecao
            nome="Bônus mágico"
            valor={d.magico ? String(d.magico) : ''}
            opcoes={[['', 'Nenhum'], ['1', '+1'], ['2', '+2'], ['3', '+3']]}
            aoMudar={(m: string) => mudar({ magico: Number(m) || undefined })}
          />
          {d.magico && <p className="suave">O +{d.magico} aparece sozinho depois do nome.</p>}
        </>
      )}

      {ehMagico && (
        <Marcar
          nome="É de vestir, como capa, anel ou botas"
          valor={!!d.vestivel}
          aoMudar={(s) => mudar({ vestivel: s || undefined, bonus: s ? d.bonus : undefined, atributos: s ? d.atributos : undefined })}
        />
      )}
      {ehMagico && d.vestivel && (
        <>
          <div className="duas">
            <Numero nome="Soma na CA" valor={d.bonus?.ca ?? 0} aoMudar={(n) => mudar({ bonus: limpo({ ...d.bonus, ca: n || undefined }) })} />
            <Numero nome="Soma nas resistências" valor={d.bonus?.resistencias ?? 0} aoMudar={(n) => mudar({ bonus: limpo({ ...d.bonus, resistencias: n || undefined }) })} />
          </div>
          <div className="duas">
            <Selecao
              nome="Fixa um atributo"
              valor={(fixo?.[0] ?? '') as Atributo | ''}
              opcoes={[['', 'Nenhum'], ...atributos]}
              aoMudar={(a: Atributo | '') => mudar({ atributos: a ? { [a]: fixo?.[1] ?? 19 } : undefined })}
            />
            {fixo && <Numero nome="Passa a valer" valor={fixo[1]} aoMudar={(n) => mudar({ atributos: { [fixo[0]]: n } })} />}
          </div>
          <Marcar
            nome="Só soma sem armadura e sem escudo"
            valor={!!d.bonus?.semArmaduraNemEscudo}
            aoMudar={(s) => mudar({ bonus: limpo({ ...d.bonus, semArmaduraNemEscudo: s || undefined }) })}
          />
        </>
      )}
      {(ehMagico || d.magico || d.raridade) && (
        <Selecao
          nome="Raridade"
          valor={d.raridade ?? ''}
          opcoes={[['', 'Não dizer'], ...RARIDADES.map((r) => [r, r.charAt(0).toUpperCase() + r.slice(1)] as const)]}
          aoMudar={(r: string) => mudar({ raridade: r || undefined })}
        />
      )}
      <Marcar nome="Precisa de sintonia" valor={!!d.sintonia} aoMudar={(s) => mudar({ sintonia: s || undefined })} />

      <Marcar
        nome="Tem cargas"
        valor={!!d.cargas}
        aoMudar={(s) => mudar({ cargas: s ? { total: NaN, voltam: '' } : undefined })}
      />
      {d.cargas && (
        <div className="duas">
          <Numero nome="Quantas cargas" valor={d.cargas.total} aoMudar={(total) => mudar({ cargas: { ...d.cargas!, total } })} />
          <Texto nome="Como voltam" exemplo="1d6 + 1 ao amanhecer" valor={d.cargas.voltam} aoMudar={(voltam) => mudar({ cargas: { ...d.cargas!, voltam } })} />
        </div>
      )}
      {(d.cargas || d.magias) && (
        <>
          <strong>Magias que ele lança</strong>
          <Postos
            itens={(d.magias ?? []).map((m) => ({ chave: m, nome: catalogo.magias.find((x) => x.chave === m)?.nome ?? m }))}
            aoTirar={(chave) => mudar({
              magias: d.magias!.filter((m) => m !== chave),
              custos: Object.fromEntries(Object.entries(d.custos ?? {}).filter(([m]) => m !== chave)),
            })}
          />
          {d.cargas && (d.magias ?? []).map((m) => (
            <Numero
              key={m}
              nome={`Cargas para ${catalogo.magias.find((x) => x.chave === m)?.nome ?? m}`}
              valor={d.custos?.[m]?.cargas ?? 1}
              aoMudar={(cargas) => mudar({ custos: { ...d.custos, [m]: { ...d.custos?.[m], cargas } } })}
            />
          ))}
          <Procurar nome="Procurar magia" opcoes={catalogo.magias.filter((m) => !d.magias?.includes(m.chave))} aoEscolher={(m) => mudar({ magias: [...(d.magias ?? []), m] })} />
          <Marcar nome="Só quem conjura magias consegue usar" valor={!!d.soConjurador} aoMudar={(s) => mudar({ soConjurador: s || undefined })} />
        </>
      )}
      {d.categoria === 'pacotes' && (
        <ListaDeItens titulo="O que vem dentro" itens={d.conteudo ?? []} aoMudar={(conteudo) => mudar({ conteudo })} />
      )}
    </>
  )
}

/** Itens com a quantidade de cada um. */
export function ListaDeItens(props: {
  titulo: string
  itens: { item: string; quantidade: number }[]
  aoMudar: (itens: { item: string; quantidade: number }[]) => void
}) {
  const { catalogo } = useCadastro()
  const { itens, aoMudar } = props
  const nomeDo = (chave: string) => catalogo.itens.find((i) => i.chave === chave)?.nome ?? chave
  return (
    <div className="campo">
      <strong>{props.titulo}</strong>
      {itens.map(({ item, quantidade }, i) => (
        <div key={item} className="item-e-quantia">
          <Numero nome={nomeDo(item)} valor={quantidade} aoMudar={(n) => aoMudar(itens.map((x, k) => (k === i ? { item, quantidade: n } : x)))} />
          <button type="button" className="discreto" aria-label={`Tirar ${nomeDo(item)}`} onClick={() => aoMudar(itens.filter((_, k) => k !== i))}>×</button>
        </div>
      ))}
      <Procurar
        nome="Procurar item"
        opcoes={catalogo.itens.filter((x) => !x.arquivado && !itens.some((i) => i.item === x.chave))}
        aoEscolher={(item) => aoMudar([...itens, { item, quantidade: 1 }])}
      />
    </div>
  )
}

export default CamposDoItem
