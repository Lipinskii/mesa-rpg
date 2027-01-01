import { useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { quadradosDe } from '../../../convex/regras/mapa'
import { useTentar } from '../combate/useTentar'
import AjustarMapa from './AjustarMapa'
import DesenharNoMapa from './DesenharNoMapa'
import EnviarMapa from './EnviarMapa'
import MapaDaMesa from './MapaDaMesa'
import MapaEmBranco from './MapaEmBranco'

/** O mestre escolhe o que vai para a mesa e cuida dos mapas guardados. */
function DoMestre({ campanhaId }: { campanhaId: Id<'campanhas'> }) {
  const mapas = useQuery(api.mapas.listar, { campanhaId })
  const daMesa = useQuery(api.mapas.daMesa, { campanhaId })
  const miniaturas = useQuery(api.mapas.miniaturas, { campanhaId })
  const mostrarNaTv = useMutation(api.mapas.mostrarNaTv)
  const naTv = useQuery(api.documentos.naTv, { campanhaId })
  const tirarDaTv = useMutation(api.documentos.mostrarNaTv)
  const porNaMesa = useMutation(api.mapas.porNaMesa)
  const apagar = useMutation(api.mapas.apagar)
  const [ajustando, setAjustando] = useState<Id<'mapas'> | null>(null)
  const [desenhando, setDesenhando] = useState<Id<'mapas'> | null>(null)
  const limparDesenhos = useMutation(api.desenhos.limpar)
  const { erro, tentar } = useTentar()

  if (mapas === undefined || daMesa === undefined) return <p>Carregando…</p>
  if (ajustando) return <AjustarMapa mapaId={ajustando} aoFechar={() => setAjustando(null)} />
  if (desenhando) return <DesenharNoMapa mapaId={desenhando} aoFechar={() => setDesenhando(null)} />

  return (
    <>
      <h1>Mapas</h1>
      <a href={`/campanha/${campanhaId}/tv`} target="_blank" rel="noreferrer" className="botao">Abrir na TV</a>
      {naTv && (
        <section className="cartao">
          <p>A TV está mostrando uma imagem de <strong>{naTv.titulo}</strong> no lugar do mapa.</p>
          <button type="button" onClick={() => tentar(() => tirarDaTv({ campanhaId }))}>Voltar a TV para o mapa</button>
        </section>
      )}

      {daMesa ? (
        <section className="cartao">
          <span className="suave">Na mesa agora</span>
          <h2>{daMesa.nome}</h2>
          <label className="marcar">
            <input
              type="checkbox"
              checked={miniaturas?.naTv ?? true}
              onChange={(e) => tentar(() => mostrarNaTv({ campanhaId, ligadas: e.target.checked }))}
            />
            Mostrar as miniaturas na TV
          </label>
          <MapaDaMesa key={daMesa._id} campanhaId={campanhaId} mapa={daMesa} mestre />
          {miniaturas && !miniaturas.combate && (
            <p className="suave dica">As miniaturas aparecem quando há um combate aberto.</p>
          )}
          <button type="button" className="discreto" onClick={() => tentar(() => porNaMesa({ campanhaId }))}>
            Parar de mostrar o mapa
          </button>
        </section>
      ) : <p>Nenhum mapa na mesa. Os jogadores só veem o mapa depois que você mostrar.</p>}
      {erro && <p className="aviso" role="alert">{erro}</p>}

      <EnviarMapa campanhaId={campanhaId} aoEnviar={setAjustando} />
      <MapaEmBranco campanhaId={campanhaId} aoCriar={setDesenhando} />

      {mapas.length > 0 && <h2>Mapas guardados</h2>}
      <ul className="lista-de-mapas">
        {mapas.map((mapa) => {
          const grid = mapa.grade && quadradosDe(mapa, mapa.grade)
          return (
            <li key={mapa._id}>
              <img src={mapa.miniatura} alt="" />
              <div>
                <strong>{mapa.nome}</strong>
                <span className="suave">{grid ? `${grid.colunas} por ${grid.linhas} quadrados` : 'Grid não ajustado'}{mapa.desenhado && ', com desenhos'}</span>
                <div className="acoes-do-mapa">
                  {mapa.naMesa
                    ? <span className="estado">Na mesa</span>
                    : <button type="button" onClick={() => tentar(() => porNaMesa({ campanhaId, mapaId: mapa._id }))}>Mostrar</button>}
                  <button type="button" className="discreto" onClick={() => setAjustando(mapa._id)}>Ajustar</button>
                  {!mapa.naMesa && <button type="button" className="discreto" onClick={() => setDesenhando(mapa._id)}>Desenhar</button>}
                  {mapa.desenhado && (
                    <button
                      type="button"
                      className="discreto"
                      onClick={() => {
                        if (window.confirm(`Apagar todos os desenhos de "${mapa.nome}"? O mapa continua. Não dá para desfazer.`)) {
                          void tentar(() => limparDesenhos({ mapaId: mapa._id, deTodos: true }))
                        }
                      }}
                    >
                      Limpar desenhos
                    </button>
                  )}
                  <button
                    type="button"
                    className="perigo"
                    onClick={() => {
                      if (window.confirm(`Apagar o mapa "${mapa.nome}"? Não dá para desfazer.`)) {
                        void tentar(() => apagar({ mapaId: mapa._id }))
                      }
                    }}
                  >
                    Apagar
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}

export default DoMestre
