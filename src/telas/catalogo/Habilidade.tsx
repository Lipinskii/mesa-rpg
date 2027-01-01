import { useState } from 'react'
import type { HabilidadeEscrita } from '../../../convex/dados/conteudo'
import { ATRIBUTOS } from '../../../convex/regras/textos'
import type { Atributos } from '../../../convex/regras/atributos'
import { limpo, lerHabilidade, useCadastro } from './cadastro'
import { Marcar, Numero, Peca, Procurar, Selecao, Texto } from './pecas'

const ACOES = [
  ['passiva', 'Vale sempre, sem gastar nada'],
  ['acao', 'Gasta a ação'],
  ['bonus', 'Gasta a ação bônus'],
  ['reacao', 'Gasta a reação'],
  ['especial', 'Outro jeito, explicado no texto'],
] as const
const atributos = ATRIBUTOS.map(({ chave, nome }) => [chave, nome] as const)

/** Uma habilidade dentro de uma raça, classe ou talento. As de fora só aparecem para ler. */
function Habilidade({ chave, aoTirar }: { chave: string; aoTirar: () => void }) {
  const cadastro = useCadastro()
  const h = lerHabilidade(chave, cadastro)
  const [aberta, setAberta] = useState(() => !h?.nome)
  const [detalhes, setDetalhes] = useState(false)
  if (!h) {
    return <Peca titulo="Habilidade que não está mais no catálogo" aoTirar={aoTirar} />
  }
  const mudar = (mudanca: Partial<HabilidadeEscrita>) => cadastro.escrever(limpo({ ...h, ...mudanca }))
  const meu = cadastro.podeMudar(chave)

  if (!meu || !aberta) {
    return (
      <Peca titulo={h.nome || 'Habilidade nova'} aoTirar={aoTirar}>
        <p className="suave livre">{h.resumo}</p>
        {meu
          ? <button type="button" className="mais-opcoes" onClick={() => setAberta(true)}>Mudar {h.nome}</button>
          : <p className="suave">Já existe no app. Entra igual.</p>}
      </Peca>
    )
  }

  const usos = h.usos ?? []
  const mudarUso = (i: number, uso: Partial<(typeof usos)[number]>) =>
    mudar({ usos: usos.map((u, n) => (n === i ? { ...u, ...uso } : u)) })
  const cresce = h.porNivel ?? []
  const mudarValor = (i: number, valor: Partial<(typeof cresce)[number]>) =>
    mudar({ porNivel: cresce.map((u, n) => (n === i ? { ...u, ...valor } : u)) })
  const substituida = h.substitui && lerHabilidade(h.substitui, cadastro)

  return (
    <Peca titulo={h.nome || 'Habilidade nova'} aoTirar={aoTirar}>
      <Texto nome="Nome da habilidade" valor={h.nome} aoMudar={(nome) => mudar({ nome })} />
      <Texto nome="O que ela faz" linhas={4} valor={h.resumo} aoMudar={(resumo) => mudar({ resumo })} />
      <Selecao nome="Como se usa" valor={h.acao} opcoes={ACOES} aoMudar={(acao) => mudar({ acao })} />
      <Marcar
        nome="Tem um número de usos"
        valor={usos.length > 0}
        aoMudar={(tem) => mudar(tem
          ? { usos: [{ nivel: 1, quantos: 1 }], voltaNo: 'longo' }
          : { usos: undefined, voltaNo: undefined, usosSomam: undefined, voltaNoCurtoDesde: undefined })}
      />
      {usos.length > 0 && (
        <>
          {usos.map((u, i) => (
            <div key={`${i}-${usos.length}`} className="duas">
              <Numero nome="A partir do nível" valor={u.nivel} aoMudar={(nivel) => mudarUso(i, { nivel })} />
              {u.quantos === -1
                ? <p>Sem limite</p>
                : <Numero nome="Quantos usos" valor={u.quantos} aoMudar={(quantos) => mudarUso(i, { quantos })} />}
            </div>
          ))}
          <div className="acoes">
            <button type="button" className="discreto" onClick={() => mudar({ usos: [...usos, { nivel: NaN, quantos: NaN }] })}>
              Muda em outro nível
            </button>
            {usos.length > 1 && (
              <button type="button" className="discreto" onClick={() => mudar({ usos: usos.slice(0, -1) })}>Tirar o último</button>
            )}
          </div>
          <Selecao
            nome="Os usos voltam no"
            valor={h.voltaNo ?? 'longo'}
            opcoes={[['longo', 'Descanso longo'], ['curto', 'Descanso curto ou longo']]}
            aoMudar={(voltaNo) => mudar({ voltaNo })}
          />
        </>
      )}
      {!detalhes && (
        <button type="button" className="mais-opcoes" onClick={() => setDetalhes(true)}>
          Mais detalhes: CD, o que cresce com o nível
        </button>
      )}
      {detalhes && (
        <>
          {usos.length > 0 && (
            <Selecao
              nome="Soma aos usos o modificador de"
              valor={h.usosSomam ?? ''}
              opcoes={[['', 'Nenhum'], ...atributos]}
              aoMudar={(a: keyof Atributos | '') => mudar({ usosSomam: a || undefined })}
            />
          )}
          <Selecao
            nome="O alvo resiste contra uma CD de"
            valor={Array.isArray(h.cd) ? h.cd[0] : (h.cd ?? '')}
            opcoes={[['', 'Não tem CD'], ...atributos]}
            aoMudar={(a: keyof Atributos | '') => mudar({ cd: a || undefined })}
          />
          {h.cd && <p className="suave">A CD é 8 mais a proficiência e o modificador. O app calcula e mostra na ficha.</p>}
          <strong>O que cresce com o nível</strong>
          {cresce.map((c, i) => (
            <div key={`${i}-${cresce.length}`} className="duas">
              <Numero nome="A partir do nível" valor={c.nivel} aoMudar={(nivel) => mudarValor(i, { nivel })} />
              <Texto nome="Passa a ser" exemplo="2d6 de dano" maximo={60} valor={c.valor} aoMudar={(valor) => mudarValor(i, { valor })} />
            </div>
          ))}
          <div className="acoes">
            <button type="button" className="discreto" onClick={() => mudar({ porNivel: [...cresce, { nivel: cresce.length ? NaN : 1, valor: '' }] })}>
              Adicionar nível
            </button>
            {cresce.length > 0 && (
              <button type="button" className="discreto" onClick={() => mudar({ porNivel: cresce.length > 1 ? cresce.slice(0, -1) : undefined })}>
                Tirar o último
              </button>
            )}
          </div>
          {substituida ? (
            <p>
              Toma o lugar de {substituida.nome} na ficha.{' '}
              <button type="button" className="mais-opcoes" onClick={() => mudar({ substitui: undefined })}>Desfazer</button>
            </p>
          ) : (
            <Procurar
              nome="Toma o lugar de outra habilidade, se for uma versão melhor dela"
              opcoes={cadastro.catalogo.habilidades.filter((x) => x.chave !== chave)}
              aoEscolher={(substitui) => mudar({ substitui })}
            />
          )}
        </>
      )}
      {h.nome && h.resumo && (
        <button type="button" className="discreto" onClick={() => setAberta(false)}>Fechar</button>
      )}
    </Peca>
  )
}

export default Habilidade
