import { useEffect, useRef, useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Catalogo, EscolhaPronta } from '../../../convex/regras/ficha'
import { calcularSubida, metodoDecidido } from '../../../convex/regras/nivel'
import type { MetodoPv } from '../../../convex/regras/nivel'
import { recursoDaMagia } from '../../../convex/regras/magias'
import { mediaDoDado } from '../../../convex/regras/pv'
import { comSinal, lerInteiro } from '../../../convex/regras/textos'
import { mensagemDeErro } from '../../erros'
import EscolherMagias from '../criacao/EscolherMagias'
import EscolherMelhoria from '../criacao/EscolherMelhoria'
import EscolherTroca from '../criacao/EscolherTroca'
import { Bloco, Cartao, EscolherAlguns } from '../criacao/pecas'
import type { Dados } from './Ficha'

/** O que o nível traz, e só as perguntas que o jogador precisa responder. */
function SubirNivel(props: {
  dados: Dados
  catalogo: Catalogo
  aoFechar: () => void
  aoSubir: (nivel: number) => void
}) {
  const { catalogo } = props
  const { personagem, visaoDoMestre, jogador } = props.dados
  const personagemId = personagem._id
  const subir = useMutation(api.niveis.subir)
  const voltar = useMutation(api.niveis.voltar)
  const [respostas, setRespostas] = useState<Record<string, string[]>>({})
  const [metodo, setMetodo] = useState<MetodoPv | undefined>()
  const [dado, setDado] = useState('')
  const [voltando, setVoltando] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const titulo = useRef<HTMLHeadingElement>(null)
  // De onde a tela partiu: se a ficha subir em outra janela, esta não sobe de novo.
  const [de] = useState(personagem.nivel)

  useEffect(() => {
    window.scrollTo(0, 0)
    titulo.current?.focus({ preventScroll: true })
  }, [])

  const pedido = {
    respostas,
    metodoPv: metodo,
    dado: dado.trim() ? lerInteiro(dado) : undefined,
  }
  const previa = calcularSubida(personagem, catalogo, pedido)
  const decidido = metodoDecidido(personagem)
  const { metodoPv, dadoDeVida } = previa
  const { pvExtraPorNivel } = previa.depois
  const constituicao = comSinal(previa.depois.mod('constituicao'))
  const responder = (chave: string, resposta: string[]) => {
    setRespostas({ ...respostas, [chave]: resposta })
    setErro('')
  }

  async function tentar(acao: Promise<unknown>, nivel: number) {
    setOcupado(true)
    setErro('')
    try {
      await acao
      props.aoSubir(nivel)
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
      setOcupado(false)
    }
  }

  function confirmar() {
    if (previa.problema) return setErro(previa.problema)
    const { dado: saiu, ...resto } = pedido
    void tentar(
      subir({ personagemId, de, ...resto, dado: metodoPv === 'rolagem' ? saiu : undefined }),
      de + 1,
    )
  }

  if (personagem.nivel !== de && !ocupado) {
    return (
      <div className="criacao">
        <p role="status">Esta ficha mudou para o nível {personagem.nivel} em outra janela.</p>
        <button type="button" onClick={props.aoFechar}>Voltar para a ficha</button>
      </div>
    )
  }

  // O que já entrou na ficha por outro caminho, como uma magia copiada para o grimório.
  const naFicha = new Set(
    props.dados.magias.filter((m) => !recursoDaMagia(m, previa.antes)).map((m) => m.magia),
  )
  const novasNoGrimorio = previa.novas.flatMap((e) =>
    e.tipo === 'magia' && !e.doGrimorio ? e.validas : [],
  )
  const doGrimorio = (escolha: EscolhaPronta): EscolhaPronta => ({
    ...escolha,
    opcoes: escolha.opcoes.filter((o) => naFicha.has(o.chave) || novasNoGrimorio.includes(o.chave)),
  })
  const semRepetir = (escolha: EscolhaPronta): EscolhaPronta => ({
    ...escolha,
    opcoes: escolha.opcoes.map((o) =>
      naFicha.has(o.chave) && !escolha.validas.includes(o.chave) && !o.jaTem
        ? { ...o, jaTem: 'ficha' }
        : o,
    ),
  })
  const novas = previa.novas.map((e) =>
    e.doGrimorio
      ? doGrimorio(e)
      : ['magia', 'truque', 'troca'].includes(e.tipo)
        ? semRepetir(e)
        : e,
  )
  // As assinaturas do mago saem do grimório, que ainda pode crescer neste nível.
  novas.sort((a, b) => Number(!!a.doGrimorio) - Number(!!b.doGrimorio))

  const noMaximo = personagem.nivel >= previa.maximo
  return (
    <div className="criacao">
      <div>
        <button type="button" className="texto" onClick={props.aoFechar}>Voltar para a ficha</button>
        <h1 ref={titulo} tabIndex={-1}>
          {noMaximo ? `Nível ${personagem.nivel}` : `Subir para o nível ${previa.nivel}`}
        </h1>
        <p className="suave">
          {personagem.nome}, {previa.antes.classe?.nome}
          {visaoDoMestre && `, de ${jogador}`}
        </p>
      </div>

      {noMaximo ? (
        <p>Este é o nível mais alto que a classe tem no app.</p>
      ) : (
        <>
          {previa.ganhos.length > 0 && (
            <Bloco titulo="Você ganha">
              <ul className="ganhos">
                {previa.ganhos.map((ganho) => (
                  <li key={ganho.nome}>
                    <strong>{ganho.nome}</strong>
                    <span>{ganho.detalhe}</span>
                  </li>
                ))}
              </ul>
            </Bloco>
          )}

          <Bloco titulo="Pontos de vida">
            {!decidido && (
              <>
                <div className="opcoes">
                  <Cartao
                    nome="Média fixa"
                    detalhe={`${mediaDoDado(dadoDeVida)} por nível, mais a Constituição.`}
                    ativo={metodoPv === 'media'}
                    aoTocar={() => setMetodo('media')}
                  />
                  <Cartao
                    nome="Rolar o dado"
                    detalhe={`Role 1d${dadoDeVida} na mesa a cada nível, mais a Constituição.`}
                    ativo={metodoPv === 'rolagem'}
                    aoTocar={() => setMetodo('rolagem')}
                  />
                </div>
                <p className="suave">
                  É a primeira subida: a escolha vale para todos os próximos níveis. Depois, só o
                  mestre pode mudar.
                </p>
              </>
            )}
            {metodoPv === 'rolagem' && (
              <>
                <label className="campo-texto">
                  Role 1d{dadoDeVida} na mesa e digite o resultado
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={3}
                    value={dado}
                    onChange={(evento) => {
                      setDado(evento.target.value)
                      setErro('')
                    }}
                  />
                </label>
                <p className="suave">
                  O app soma a Constituição ({constituicao})
                  {pvExtraPorNivel > 0 && ` e mais ${pvExtraPorNivel} de ${previa.depois.origemDoPvExtra}`}.
                </p>
              </>
            )}
            {decidido === 'media' && (
              <p>
                Você usa a média: {mediaDoDado(dadoDeVida)} do d{dadoDeVida} e {constituicao} de
                Constituição
                {pvExtraPorNivel > 0 && `, e mais ${pvExtraPorNivel} de ${previa.depois.origemDoPvExtra}`}.
              </p>
            )}
          </Bloco>

          {novas.map((escolha) =>
            escolha.tipo === 'troca' ? (
              (escolha.saem ?? []).length > 0 && (
                <EscolherTroca
                  key={escolha.chave}
                  escolha={escolha}
                  resposta={respostas[escolha.chave] ?? []}
                  catalogo={catalogo}
                  ritual={previa.depois.conjuracao?.ritual}
                  aoEscolher={(resposta) => responder(escolha.chave, resposta)}
                />
              )
            ) : escolha.tipo === 'magia' ? (
              <EscolherMagias
                ritual={previa.depois.conjuracao?.ritual}
                key={escolha.chave}
                titulo={escolha.titulo}
                vazia={
                  escolha.doGrimorio
                    ? 'O seu grimório não tem outra magia deste círculo. Escolha uma entre as novas, acima.'
                    : undefined
                }
                quantas={escolha.quantas}
                marcadas={escolha.validas}
                livres={escolha.escolas && { escolas: escolha.escolas, vagas: 0 }}
                opcoes={escolha.opcoes}
                catalogo={catalogo}
                aoMudar={(resposta) => responder(escolha.chave, resposta)}
              />
            ) : escolha.tipo === 'melhoria' ? (
              <EscolherMelhoria
                key={escolha.chave}
                escolha={escolha}
                resposta={respostas[escolha.chave] ?? []}
                catalogo={catalogo}
                comAjuste={personagem.ajustes?.some((a) => a.alvo.startsWith('atributo:'))}
                aoEscolher={(resposta) => responder(escolha.chave, resposta)}
              />
            ) : (
              <EscolherAlguns
                key={escolha.chave}
                escolha={escolha}
                aoEscolher={(resposta) => responder(escolha.chave, resposta)}
              />
            ),
          )}

          {previa.mudancas.length > 0 && (
            <Bloco titulo="O que muda">
              <dl className="resumo">
                {previa.mudancas.map((m) => (
                  <div key={m.nome}>
                    <dt>{m.nome}</dt>
                    <dd>{m.de} → {m.para}</dd>
                  </div>
                ))}
              </dl>
            </Bloco>
          )}

          <div className="rodape">
            {erro ? (
              <p className="aviso" role="alert">{erro}</p>
            ) : (
              previa.problema && <p className="aviso">{previa.problema}</p>
            )}
            <button type="button" disabled={ocupado} onClick={confirmar}>
              Confirmar nível {previa.nivel}
            </button>
          </div>
        </>
      )}

      {personagem.nivel > 1 && (
        <Bloco>
          {!voltando ? (
            <button type="button" className="texto" onClick={() => setVoltando(true)}>
              Subiu errado? Voltar ao nível {personagem.nivel - 1}
            </button>
          ) : (
            <div className="caixa-aviso confirmar">
              <strong>Voltar ao nível {personagem.nivel - 1}?</strong>
              <span>
                O que o nível {personagem.nivel} deu sai da ficha: PV, habilidades, magias e as
                escolhas dele. Ao subir de novo, você escolhe outra vez.
              </span>
              <button
                type="button"
                className="perigo cheio"
                disabled={ocupado}
                onClick={() => tentar(voltar({ personagemId, de }), de - 1)}
              >
                Voltar ao nível {personagem.nivel - 1}
              </button>
              <button type="button" className="neutro" onClick={() => setVoltando(false)}>
                Cancelar
              </button>
            </div>
          )}
          {noMaximo && erro && <p className="aviso" role="alert">{erro}</p>}
        </Bloco>
      )}
    </div>
  )
}

export default SubirNivel
