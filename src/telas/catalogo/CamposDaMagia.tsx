import type { DadosDe } from '../../../convex/dados/conteudo'
import { nomeDaEscola, nomeDoDano } from '../../../convex/regras/textos'
import { limpo, useCadastro } from './cadastro'
import { TIPOS_DE_DANO } from './listas'
import { Marcar, Numero, Selecao, Texto, Varios } from './pecas'
import { atributos } from './adicoes'
import type { Atributo } from './adicoes'

type Dados = DadosDe<'magias'>
const ESCOLAS: Dados['escola'][] = [
  'abjuracao', 'adivinhacao', 'conjuracao', 'encantamento', 'evocacao', 'ilusao', 'necromancia', 'transmutacao',
]
/** Os truques crescem nestes níveis: 1d8, 2d8, 3d8 e 4d8. */
const CRESCE = [1, 5, 11, 17]
const crescer = (dados: string) => {
  const [quantos, faces] = dados.trim().toLowerCase().split('d')
  return CRESCE.map((nivel, i) => ({
    nivel, dados: faces && Number(quantos) ? `${Number(quantos) * (i + 1)}d${faces}` : dados.trim().toLowerCase(),
  }))
}
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

function CamposDaMagia({ dados: d, aoMudar }: { dados: Dados; aoMudar: (dados: Dados) => void }) {
  const { listas } = useCadastro()
  const mudar = (mudanca: Partial<Dados>) => aoMudar(limpo({ ...d, ...mudanca }))
  const c = d.componentes
  const mudarComponente = (mudanca: Partial<Dados['componentes']>) => mudar({ componentes: limpo({ ...c, ...mudanca }) })
  const ataque = d.ataque

  return (
    <>
      <div className="duas">
        <Selecao
          nome="Círculo"
          valor={String(d.circulo)}
          opcoes={[['0', 'Truque'], ...Array.from({ length: 9 }, (_, i) => [String(i + 1), `${i + 1}º círculo`] as const)]}
          aoMudar={(n: string) => mudar({ circulo: Number(n), ...(n !== '0' && { ataque: undefined }) })}
        />
        <Selecao nome="Escola" valor={d.escola} opcoes={ESCOLAS.map((e) => [e, maiuscula(nomeDaEscola(e))] as const)} aoMudar={(escola) => mudar({ escola })} />
      </div>
      <div className="duas">
        <Texto nome="Tempo" exemplo="1 ação" valor={d.tempo} aoMudar={(tempo) => mudar({ tempo })} />
        <Texto nome="Alcance" exemplo="18 m" valor={d.alcance} aoMudar={(alcance) => mudar({ alcance })} />
      </div>
      <Texto nome="Duração" exemplo="Instantânea" valor={d.duracao} aoMudar={(duracao) => mudar({ duracao })} />
      <Marcar nome="Pede concentração" valor={!!d.concentracao} aoMudar={(s) => mudar({ concentracao: s || undefined })} />
      <Marcar nome="Pode ser ritual" valor={!!d.ritual} aoMudar={(s) => mudar({ ritual: s || undefined })} />
      <strong>Componentes</strong>
      <Marcar nome="Verbal: precisa falar" valor={!!c.verbal} aoMudar={(s) => mudarComponente({ verbal: s || undefined })} />
      <Marcar nome="Somático: precisa de uma mão livre" valor={!!c.somatico} aoMudar={(s) => mudarComponente({ somatico: s || undefined })} />
      <Texto
        nome="Material, se houver"
        maximo={300}
        exemplo="um pouco de enxofre"
        valor={c.material ?? ''}
        aoMudar={(m) => mudarComponente(m.trim() ? { material: m } : { material: undefined, precoDoMaterial: undefined, consomeMaterial: undefined })}
      />
      {c.material && (
        <>
          <Numero
            nome="Preço do material em PO, se tiver"
            valor={c.precoDoMaterial === undefined ? undefined : c.precoDoMaterial / 100}
            aoMudar={(n) => mudarComponente({ precoDoMaterial: Number.isNaN(n) ? undefined : Math.round(n * 100) })}
          />
          <Marcar nome="A magia gasta o material" valor={!!c.consomeMaterial} aoMudar={(s) => mudarComponente({ consomeMaterial: s || undefined })} />
        </>
      )}
      <Varios nome="Quem aprende" opcoes={listas.map((l) => [l.chave, l.nome] as const)} marcados={d.classes} aoMudar={(classes) => mudar({ classes })} />
      {d.circulo > 0 && (
        <Texto nome="Com um espaço maior, se mudar algo" linhas={2} valor={d.emNivelMaior ?? ''} aoMudar={(t) => mudar({ emNivelMaior: t || undefined })} />
      )}
      {d.circulo === 0 && (
        <Marcar
          nome="Causa dano: aparece junto dos ataques na ficha"
          valor={!!ataque}
          aoMudar={(s) => mudar({ ataque: s ? { dano: crescer('1d8'), tipo: 'fogo' } : undefined })}
        />
      )}
      {ataque && (
        <>
          <div className="duas">
            <Texto nome="Dano no nível 1" exemplo="1d8" maximo={6} valor={ataque.dano[0]?.dados ?? ''} aoMudar={(t) => mudar({ ataque: { ...ataque, dano: crescer(t) } })} />
            <Selecao nome="Tipo de dano" valor={ataque.tipo} opcoes={TIPOS_DE_DANO.map((t) => [t, maiuscula(nomeDoDano(t))] as const)} aoMudar={(tipo: string) => mudar({ ataque: { ...ataque, tipo } })} />
          </div>
          <p className="suave">{ataque.dano.map((x) => `${x.dados} no nível ${x.nivel}`).join(', ')}.</p>
          <Selecao
            nome="Como acerta"
            valor={ataque.resiste ?? ''}
            opcoes={[['', 'Você rola o ataque'], ...atributos.map(([a, nome]) => [a, `O alvo resiste com ${nome}`] as const)]}
            aoMudar={(a: Atributo | '') => mudar({ ataque: limpo({ ...ataque, resiste: a || undefined }) })}
          />
          <Marcar nome="É de perto, como um toque" valor={!!ataque.corpo} aoMudar={(s) => mudar({ ataque: limpo({ ...ataque, corpo: s || undefined }) })} />
        </>
      )}
    </>
  )
}

export default CamposDaMagia
