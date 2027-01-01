import { useState } from 'react'
import type { DadosDe } from '../../../convex/dados/conteudo'
import type { Nivel } from '../../../convex/dados/tipos'
import { juntar, nomeDe } from '../../../convex/regras/textos'
import { lerHabilidade, useCadastro } from './cadastro'
import type { Cadastro } from './cadastro'
import Conjuracao from './Conjuracao'
import Equipamento from './Equipamento'
import { Dobra, Numero, Selecao, Texto, Varios } from './pecas'
import QueDa from './QueDa'
import { atributos } from './adicoes'
import type { Atributo } from './adicoes'

const DADOS = ['6', '8', '10', '12'].map((d) => [d, `d${d}`] as const)

/** "Ataque furtivo, Perícias da classe", para saber o que há sem abrir o nível. */
function resumoDoNivel({ efeitos, escolhas }: Nivel, cadastro: Cadastro) {
  const partes = [
    ...efeitos.flatMap((e) => {
      if (e.tipo === 'habilidade') return [lerHabilidade(e.habilidade, cadastro)?.nome || 'Habilidade nova']
      if (e.tipo === 'texto') return [e.nome]
      if (e.tipo === 'magia') return [nomeDaMagia(e.magia, cadastro)]
      return []
    }),
    ...escolhas.map((e) => e.titulo),
  ]
  const proficiencias = efeitos.filter((e) => e.tipo === 'proficiencia')
  if (proficiencias.length > 0) {
    partes.unshift(proficiencias.length > 2 ? `${proficiencias.length} proficiências` : juntar(proficiencias.map((p) => nomeDe(p.em, cadastro.catalogo))))
  }
  return partes.join(', ') || (efeitos.length > 0 ? 'Só números' : 'Nada ainda. Toque para adicionar.')
}
const nomeDaMagia = (chave: string, { catalogo }: Cadastro) => catalogo.magias.find((m) => m.chave === chave)?.nome ?? 'Magia'

function Niveis({ niveis, aoMudar, aoTirar }: {
  niveis: Nivel[]
  aoMudar: (niveis: Nivel[]) => void
  aoTirar?: (nivel: number) => void
}) {
  const cadastro = useCadastro()
  const [aberto, setAberto] = useState(() => (aoTirar && niveis.every((n) => n.efeitos.length + n.escolhas.length === 0) ? (niveis[0]?.nivel ?? 0) : 0))
  return (
    <div className="niveis">
      {niveis.map((n, i) => (
        <Dobra
          key={n.nivel}
          nome={`Nível ${n.nivel}`}
          detalhe={resumoDoNivel(n, cadastro)}
          aberta={aberto === n.nivel}
          aoTocar={() => setAberto(aberto === n.nivel ? 0 : n.nivel)}
        >
          {n.espacos && <p className="suave">Espaços de magia, do 1º círculo em diante: {n.espacos.join(', ')}.</p>}
          <QueDa valor={n} aoMudar={(queDa) => aoMudar(niveis.map((x, k) => (k === i ? { ...x, ...queDa } : x)))} />
          {aoTirar && <button type="button" className="mais-opcoes" onClick={() => aoTirar(n.nivel)}>Tirar o nível {n.nivel}</button>}
        </Dobra>
      ))}
    </div>
  )
}

export function CamposDaClasse({ dados: d, chave, nome, aoMudar }: {
  dados: DadosDe<'classes'>
  chave: string
  nome: string
  aoMudar: (dados: DadosDe<'classes'>) => void
}) {
  const daSubclasse = d.niveis.flatMap((n) => n.escolhas.filter((e) => e.tipo === 'subclasse').map((e) => ({ nivel: n.nivel, titulo: e.titulo })))[0]
  const mudarSubclasse = (nivel: number, titulo: string) => aoMudar({
    ...d,
    niveis: d.niveis.map((n) => {
      const outras = n.escolhas.filter((e) => e.tipo !== 'subclasse')
      return { ...n, escolhas: n.nivel === nivel ? [...outras, { chave: 'subclasse', titulo, tipo: 'subclasse', quantas: 1 }] : outras }
    }),
  })
  const ouro = d.ouroInicial
  return (
    <>
      <Selecao nome="Dado de vida" valor={String(d.dadoDeVida)} opcoes={DADOS} aoMudar={(x: string) => aoMudar({ ...d, dadoDeVida: Number(x) })} />
      <Varios nome="Resistências: marque duas" opcoes={atributos} marcados={d.resistencias} aoMudar={(r) => aoMudar({ ...d, resistencias: r as Atributo[] })} />
      <Varios nome="Atributos que mais importam" opcoes={atributos} marcados={d.principais ?? []} aoMudar={(p) => aoMudar({ ...d, principais: p as Atributo[] })} />

      <h3>Magias</h3>
      <Conjuracao dados={d} chave={chave} nome={nome} aoMudar={(novos) => aoMudar({ ...d, ...novos })} />

      <h3>Subclasse</h3>
      <Selecao
        nome="Em que nível se escolhe"
        valor={daSubclasse ? String(daSubclasse.nivel) : ''}
        opcoes={[['', 'Não tem subclasses'], ...Array.from({ length: 10 }, (_, i) => [String(i + 1), `Nível ${i + 1}`] as const)]}
        aoMudar={(n: string) => mudarSubclasse(Number(n), daSubclasse?.titulo ?? 'Subclasse')}
      />
      {daSubclasse && <Texto nome="Como ela se chama" exemplo="Arquétipo marcial" valor={daSubclasse.titulo} aoMudar={(t) => mudarSubclasse(daSubclasse.nivel, t)} />}
      {daSubclasse && <p className="suave">As subclasses se cadastram à parte, em Subclasses, depois de salvar esta classe. As do modelo não vêm junto.</p>}

      <h3>Níveis</h3>
      <p className="suave">
        Ponha no nível 1 as proficiências e a escolha de perícias. Os níveis 4, 8, 12, 16 e 19 já dão atributo ou talento.
      </p>
      <Niveis niveis={d.niveis} aoMudar={(niveis) => aoMudar({ ...d, niveis })} />

      <h3>Equipamento inicial</h3>
      <div className="tres-campos">
        <Numero nome="Dados de ouro" valor={ouro.dados} aoMudar={(dados) => aoMudar({ ...d, ouroInicial: { ...ouro, dados } })} />
        <Numero nome="Faces" valor={ouro.faces} aoMudar={(faces) => aoMudar({ ...d, ouroInicial: { ...ouro, faces } })} />
        <Numero nome="Vezes" valor={ouro.vezes} aoMudar={(vezes) => aoMudar({ ...d, ouroInicial: { ...ouro, vezes } })} />
      </div>
      <p className="suave">O ouro é para quem preferir comprar em vez de receber o equipamento abaixo.</p>
      <Equipamento grupos={d.equipamento} aoMudar={(equipamento) => aoMudar({ ...d, equipamento })} />
    </>
  )
}

export function CamposDaSubclasse({ dados: d, chave, nome, aoMudar }: {
  dados: DadosDe<'subclasses'>
  chave: string
  nome: string
  aoMudar: (dados: DadosDe<'subclasses'>) => void
}) {
  const { catalogo } = useCadastro()
  const classe = catalogo.classes.find((c) => c.chave === d.classe)
  const inicio = classe?.niveis.find((n) => n.escolhas.some((e) => e.tipo === 'subclasse'))?.nivel
  const faltam = Array.from({ length: 20 }, (_, i) => i + 1)
    .filter((n) => n >= (inicio ?? 1) && !d.niveis.some((x) => x.nivel === n))

  function mudarClasse(nova: string) {
    const vazios = d.niveis.every((n) => n.efeitos.length === 0 && n.escolhas.length === 0)
    // Começa com os mesmos níveis das outras subclasses da classe.
    const irma = catalogo.subclasses.find((s) => s.classe === nova && s.chave !== chave && !s.conjuracao)
    aoMudar({
      ...d, classe: nova,
      niveis: vazios && irma
        ? irma.niveis.filter((n) => n.efeitos.length + n.escolhas.length > 0).map(({ nivel }) => ({ nivel, efeitos: [], escolhas: [] }))
        : d.niveis,
    })
  }
  return (
    <>
      <Selecao
        nome="De qual classe"
        valor={d.classe}
        opcoes={[['', 'Escolha a classe'], ...catalogo.classes.filter((c) => !c.arquivado || c.chave === d.classe).map((c) => [c.chave, c.nome] as const)]}
        aoMudar={mudarClasse}
      />
      {classe && (
        <p className={inicio ? 'suave' : 'aviso'}>
          {inicio ? `Quem é ${classe.nome.toLowerCase()} escolhe a subclasse no nível ${inicio}.` : 'Esta classe não escolhe subclasse em nenhum nível. Mude isso no cadastro dela.'}
        </p>
      )}
      {classe && !classe.conjuracao && (
        <Conjuracao daSubclasse dados={d} chave={chave} nome={nome} aoMudar={(novos) => aoMudar({ ...d, ...novos })} />
      )}
      {classe && (
        <>
          <h3>O que ela dá em cada nível</h3>
          <Niveis
            niveis={d.niveis}
            aoMudar={(niveis) => aoMudar({ ...d, niveis })}
            aoTirar={(nivel) => aoMudar({ ...d, niveis: d.niveis.filter((n) => n.nivel !== nivel) })}
          />
          {faltam.length > 0 && (
            <Selecao
              nome="Adicionar um nível"
              valor=""
              opcoes={[['', 'Escolha o nível'], ...faltam.map((n) => [String(n), `Nível ${n}`] as const)]}
              aoMudar={(n: string) => n && aoMudar({
                ...d, niveis: [...d.niveis, { nivel: Number(n), efeitos: [], escolhas: [] }].sort((a, b) => a.nivel - b.nivel),
              })}
            />
          )}
        </>
      )}
    </>
  )
}
