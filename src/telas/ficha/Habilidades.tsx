import { useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Catalogo, FichaMontada } from '../../../convex/regras/ficha'
import { criteriosDaForma } from '../../../convex/regras/formas'
import { habilidadesNaMesa } from '../../../convex/regras/habilidades'
import type { HabilidadeDaFicha } from '../../../convex/regras/habilidades'
import { mensagemDeErro } from '../../erros'
import AdicionarPoder from './AdicionarPoder'
import { ajustesDe } from '../../../convex/regras/ajustes'
import { Ajustes } from './Ajustes'
import AvisoDeRemovido from './AvisoDeRemovido'
import Contador from './Contador'
import type { Dados } from './Ficha'
import { ContadorDeExaustao } from './Exaustao'
import FormaSelvagem, { ResumoDaForma } from './FormaSelvagem'
import GastarVarios from './GastarVarios'
import { Grupo, Linha } from './Linha'
import { useRemovidos } from './useRemovidos'
import { ACOES } from './usos'

const VOLTA = { curto: 'curto ou longo', longo: 'longo' }

function Habilidades(props: { ficha: FichaMontada; dados: Dados; catalogo: Catalogo }) {
  const { ficha, dados, catalogo } = props
  const { personagem, visaoDoMestre } = dados
  const personagemId = personagem._id
  const mudarGasto = useMutation(api.poderes.mudarGasto)
  const remover = useMutation(api.poderes.removerHabilidade)
  const devolver = useMutation(api.poderes.devolverHabilidade)
  const removidos = useRemovidos()
  const [adicionando, setAdicionando] = useState(false)
  const [nosAnimais, setNosAnimais] = useState(false)
  const [aberta, setAberta] = useState('')
  const [erro, setErro] = useState('')

  const criterios = criteriosDaForma(ficha)
  if (nosAnimais && criterios) {
    return (
      <FormaSelvagem
        personagem={personagem}
        ficha={ficha}
        catalogo={catalogo}
        criterios={criterios}
        aoFechar={() => setNosAnimais(false)}
      />
    )
  }
  if (adicionando) {
    return (
      <AdicionarPoder
        tipo="habilidade"
        dados={dados}
        ficha={ficha}
        catalogo={catalogo}
        aoFechar={() => setAdicionando(false)}
      />
    )
  }

  async function tentar(acao: Promise<unknown>) {
    setErro('')
    try {
      await acao
      return true
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
      return false
    }
  }

  async function aoRemover(h: HabilidadeDaFicha) {
    const alvo = { personagemId, chave: h.chave }
    if (await tentar(remover(alvo))) {
      removidos.lembrar({ nome: h.nome, devolver: () => devolver(alvo) })
    }
  }

  const habilidades = habilidadesNaMesa(
    ficha,
    catalogo,
    dados.habilidades,
    personagem.habilidadesRemovidas,
  )
  // O que vem da classe primeiro: é o que mais se usa na mesa.
  const daFicha = [...new Set(ficha.partes.map((parte) => parte.origem))].reverse()
  const origens = [...new Set([...daFicha, ...habilidades.map((h) => h.origem)])]

  return (
    <>
      <AvisoDeRemovido removidos={removidos} />
      <button type="button" onClick={() => setAdicionando(true)}>Adicionar habilidade</button>
      {origens.map((origem) => {
        const desta = habilidades.filter((h) => h.origem === origem)
        if (desta.length === 0) return null
        return (
          <Grupo key={origem} titulo={origem === 'Outra' ? 'De outra fonte' : origem}>
            {desta.map((h) => {
              const gasto = h.usos ? (personagem.gastos?.[h.usos.recurso] ?? 0) : 0
              const resta = h.usos ? Math.max(0, h.usos.total - gasto) : 0
              return (
                <Linha
                  key={h.chave}
                  nome={h.nome}
                  lapis={
                    visaoDoMestre &&
                    !!h.usos &&
                    ajustesDe(personagem.ajustes, h.usos.recurso).length > 0
                  }
                  marca={visaoDoMestre && !!h.adicionada?.foraDasRegras}
                  detalhe={[
                    h.escolhido ?? (h.adicionada?.propria ? '' : ACOES[h.acao]),
                    h.adicionada?.propria && 'personalizado',
                  ]
                    .filter(Boolean)
                    .join(', ')}
                  direita={h.usos ? `${resta} de ${h.usos.total}` : undefined}
                  aberta={aberta === h.chave}
                  aoTocar={() => {
                    setAberta(aberta === h.chave ? '' : h.chave)
                    setErro('')
                  }}
                >
                  {h.escolhido && <p><strong>{h.escolhido}.</strong></p>}
                  {h.texto && <p className="livre">{h.texto}</p>}
                  {h.agora && criterios?.chave !== h.chave && <p><strong>No seu nível: {h.agora}.</strong></p>}
                  {criterios?.chave === h.chave && (
                    <ResumoDaForma
                      criterios={criterios}
                      quantos={personagem.formas?.length ?? 0}
                      aoAbrir={() => setNosAnimais(true)}
                    />
                  )}
                  {h.usos && (
                    <>
                      <Contador
                        nome="Usos"
                        resta={resta}
                        total={h.usos.total}
                        aoGastar={() =>
                          tentar(mudarGasto({ personagemId, recurso: h.usos!.recurso, quantos: 1 }))
                        }
                        aoDevolver={() =>
                          tentar(mudarGasto({ personagemId, recurso: h.usos!.recurso, quantos: -1 }))
                        }
                      />
                      {h.usos.total >= 10 && resta > 0 && (
                        <GastarVarios
                          resta={resta}
                          aoGastar={(quantos) =>
                            tentar(mudarGasto({ personagemId, recurso: h.usos!.recurso, quantos }))
                          }
                        />
                      )}
                      <p>Os usos voltam no descanso {VOLTA[h.usos.voltaNo]}.</p>
                      <Ajustes personagem={personagem} alvo={h.usos.recurso} />
                    </>
                  )}
                  <Dominadas chave={h.chave} ficha={ficha} dados={dados} tentar={tentar} />
                  {/sofre um nível de exaustão/.test(h.texto) && (
                    <ContadorDeExaustao personagem={personagem} />
                  )}
                  {h.adicionada?.foraDasRegras && <p><strong>{h.adicionada.foraDasRegras}</strong></p>}
                  {erro && <p role="alert"><strong>{erro}</strong></p>}
                  <button type="button" className="remover" onClick={() => aoRemover(h)}>
                    Remover da ficha
                  </button>
                </Linha>
              )
            })}
          </Grupo>
        )
      })}
      {habilidades.length === 0 && <p className="suave">Nenhuma habilidade na ficha.</p>}
    </>
  )
}

/** Trocar as magias de Dominar magia, depois de 8 horas de estudo. */
function Dominadas(props: {
  chave: string
  ficha: FichaMontada
  dados: Dados
  tentar: (acao: Promise<unknown>) => Promise<boolean>
}) {
  const { ficha, dados } = props
  const trocar = useMutation(api.poderes.trocarDominada)
  const escolhas = ficha.escolhas.filter(
    (e) => e.doGrimorio && !e.semprePronta && e.recurso === props.chave,
  )
  return escolhas.map((e) => (
    <label key={e.chave} className="campo-texto">
      {e.titulo}
      <select
        value={e.validas[0] ?? ''}
        onChange={(evento) =>
          props.tentar(
            trocar({
              personagemId: dados.personagem._id,
              escolha: e.chave,
              magia: evento.target.value,
            }),
          )
        }
      >
        {e.validas.length === 0 && <option value="">Escolha</option>}
        {e.opcoes
          .filter((o) => dados.magias.some((m) => m.magia === o.chave))
          .map((o) => (
            <option key={o.chave} value={o.chave}>{o.nome}</option>
          ))}
      </select>
    </label>
  ))
}

export default Habilidades
