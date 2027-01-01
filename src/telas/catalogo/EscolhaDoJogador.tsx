import { useState } from 'react'
import type { Escolha } from '../../../convex/dados/tipos'
import { juntar, nomeDaOpcao, nomeDe } from '../../../convex/regras/textos'
import { lerHabilidade, novaChave, useCadastro } from './cadastro'
import Habilidade from './Habilidade'
import { Marcar, Numero, Peca, Procurar, Selecao, Texto, Varios } from './pecas'
import { atributos, jeitoDaOpcao, todasAsPericias, umDestes } from './adicoes'

const CATEGORIAS = [
  ['ferramentas', 'Ferramentas, todas'],
  ['ferramentas-de-artesao', 'De artesão'],
  ['instrumentos', 'Instrumentos'],
  ['jogos', 'Jogos'],
  ['veiculos', 'Veículos'],
  ['armas', 'Armas, todas'],
  ['armas-simples', 'Armas simples'],
  ['armas-marciais', 'Armas marciais'],
] as const
const CIRCULOS = [['', 'Até o que ele já conjura'] as const,
  ...Array.from({ length: 9 }, (_, i) => [String(i + 1), `Só do ${i + 1}º`] as const)]

/** Algo que o jogador decide ao criar a ficha ou ao subir de nível. */
function EscolhaDoJogador({ escolha: e, aoMudar, aoTirar, escreverHabilidade, comRecurso }: {
  escolha: Escolha
  aoMudar: (escolha: Escolha) => void
  aoTirar: () => void
  escreverHabilidade: () => string
  /** Troca a escolha e põe junto a habilidade que conta os usos. */
  comRecurso: (escolha: Escolha, recurso?: string) => void
}) {
  const cadastro = useCadastro()
  const { catalogo, listas } = cadastro
  const [pronta, setPronta] = useState(false)
  const jeito = e.tipo === 'opcao' ? jeitoDaOpcao(e) : null
  const semNumero = ['melhoria', 'subclasse', 'troca'].includes(e.tipo)
  const opcoes = e.opcoes ?? []
  const conta = e.recurso ? lerHabilidade(e.recurso, cadastro) : undefined

  function mudarComoSai(como: string) {
    if (!como) return comRecurso({ ...e, recurso: undefined })
    if (conta && cadastro.podeMudar(conta.chave)) {
      return cadastro.escrever({ ...conta, voltaNo: como as 'curto' | 'longo' })
    }
    const chave = novaChave()
    cadastro.escrever({
      chave, nome: e.titulo, resumo: 'Conjura a magia escolhida sem gastar espaço de magia.',
      acao: 'especial', usos: [{ nivel: 1, quantos: 1 }], voltaNo: como as 'curto' | 'longo',
    })
    comRecurso({ ...e, recurso: chave }, chave)
  }

  return (
    <Peca titulo={`Escolha: ${e.titulo || 'sem título'}`} aoTirar={aoTirar}>
      {e.tipo === 'troca'
        ? <p className="suave">Ao chegar neste nível, o jogador pode trocar uma do que já conhece.</p>
        : <Texto nome="O que o jogador lê" maximo={120} valor={e.titulo} aoMudar={(titulo) => aoMudar({ ...e, titulo })} />}
      {!semNumero && <Numero nome="Quantas ele escolhe" valor={e.quantas} aoMudar={(quantas) => aoMudar({ ...e, quantas })} />}

      {e.tipo === 'pericia' && !e.categorias && (
        <>
          <Varios nome="Entre quais perícias" opcoes={todasAsPericias} marcados={opcoes} aoMudar={(novas) => aoMudar({ ...e, opcoes: novas })} />
          <div className="acoes">
            <button type="button" className="discreto" onClick={() => aoMudar({ ...e, opcoes: todasAsPericias.map(([p]) => p) })}>Marcar todas</button>
            <button type="button" className="discreto" onClick={() => aoMudar({ ...e, opcoes: [] })}>Desmarcar todas</button>
          </div>
        </>
      )}
      {e.tipo === 'ferramenta' && (
        <>
          {opcoes.length > 0 && <p className="suave">Inclui {juntar(opcoes.map((o) => nomeDe(o, catalogo)))}.</p>}
          <Varios nome="Entre quais itens" opcoes={CATEGORIAS} marcados={e.categorias ?? []} aoMudar={(categorias) => aoMudar({ ...e, categorias })} />
        </>
      )}
      {(e.tipo === 'truque' || e.tipo === 'magia') && !e.doGrimorio && (
        <Selecao
          nome="Da lista de"
          valor={e.classe ?? ''}
          opcoes={[['', 'Qualquer classe'], ...listas.map((l) => [l.chave, l.nome] as const)]}
          aoMudar={(classe: string) => aoMudar({ ...e, classe: classe || undefined })}
        />
      )}
      {e.tipo === 'magia' && !e.doGrimorio && (
        <>
          <Selecao
            nome="De qual círculo"
            valor={e.circulo ? String(e.circulo) : ''}
            opcoes={CIRCULOS}
            aoMudar={(c: string) => aoMudar({ ...e, circulo: Number(c) || undefined })}
          />
          <Marcar nome="Só as que são rituais" valor={!!e.soRituais} aoMudar={(sim) => aoMudar({ ...e, soRituais: sim || undefined })} />
          <Selecao
            nome="Como sai"
            valor={!e.recurso ? '' : conta?.voltaNo === 'curto' ? 'curto' : 'longo'}
            opcoes={[
              ['', 'Gastando espaço de magia'],
              ['longo', 'Sem gastar espaço, 1 vez por descanso longo'],
              ['curto', 'Sem gastar espaço, 1 vez por descanso curto'],
            ]}
            aoMudar={mudarComoSai}
          />
        </>
      )}

      {jeito === 'atributos' && (
        <>
          <Varios
            nome="Entre quais"
            opcoes={atributos}
            marcados={opcoes}
            aoMudar={(quais) => aoMudar({ ...e, ...umDestes(quais, bonusDe(e)) })}
          />
          <Numero nome="Quanto sobe" valor={bonusDe(e)} aoMudar={(n) => aoMudar({ ...e, ...umDestes(opcoes, n) })} />
        </>
      )}
      {jeito === 'habilidades' && (
        <>
          {opcoes.map((o) => (
            <Habilidade key={o} chave={o} aoTirar={() => aoMudar({ ...e, opcoes: opcoes.filter((x) => x !== o) })} />
          ))}
          {pronta && (
            <Procurar
              nome="Qual habilidade"
              opcoes={catalogo.habilidades.filter((h) => !h.arquivado && !opcoes.includes(h.chave)).map((h) => ({ chave: h.chave, nome: h.nome, detalhe: h.resumo.slice(0, 90) }))}
              aoEscolher={(chave) => {
                setPronta(false)
                aoMudar({ ...e, opcoes: [...opcoes, chave] })
              }}
            />
          )}
          <div className="acoes">
            <button type="button" className="discreto" onClick={() => aoMudar({ ...e, opcoes: [...opcoes, escreverHabilidade()] })}>Escrever uma opção</button>
            <button type="button" className="discreto" onClick={() => setPronta(!pronta)}>Usar uma que já existe</button>
          </div>
        </>
      )}
      {jeito === 'outro' && (
        <p className="suave">
          Opções: {juntar(opcoes.map((o) => e.nomes?.[o]?.nome ?? lerHabilidade(o, cadastro)?.nome ?? nomeDaOpcao(o)))}.
          {' '}Esta veio pronta do modelo: dá para manter ou tirar.
        </p>
      )}
    </Peca>
  )
}

function bonusDe(e: Escolha) {
  const efeito = Object.values(e.efeitosPorOpcao ?? {})[0]?.[0]
  return efeito?.tipo === 'atributo' ? efeito.bonus : 1
}

export default EscolhaDoJogador
