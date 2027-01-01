import { useQuery } from 'convex/react'
import { Link } from 'react-router'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'
import { vidaDeAgora } from '../../convex/regras/formas'
import { montarFicha } from '../../convex/regras/ficha'
import { numerosDaMesa } from '../../convex/regras/mesa'
import Lapis from './ficha/Lapis'
import Triangulo from './ficha/Triangulo'
import { ESTADOS } from './estados'
import { useCatalogo } from './useCatalogo'

/** O que o mestre vê: vida, CA e percepção passiva de todos, ao vivo. */
export function FichasParaOMestre({ campanhaId }: { campanhaId: Id<'campanhas'> }) {
  const fichas = useQuery(api.fichas.daCampanha, { campanhaId })
  const catalogo = useCatalogo({ campanhaId, grupo: true })
  if (!fichas || !catalogo) return <p>Carregando…</p>

  return (
    <>
      <h2>Personagens</h2>
      {fichas.length === 0 && (
        <p className="suave">
          Nenhuma ficha pronta ainda. Cada jogador traz a sua por esta mesma tela.
        </p>
      )}
      <div className="tela-do-mestre">
        {fichas.map(({ personagem, jogador, itens, foraDasRegras, temAjuste }) => {
          const ficha = montarFicha(personagem, catalogo)
          const numeros = numerosDaMesa(personagem, ficha, itens, catalogo)
          const vida = vidaDeAgora(personagem, ficha.pv ?? 1)
          const temporarios = personagem.pvTemporario ?? 0
          return (
            <Link key={personagem._id} to={`/personagem/${personagem._id}`} className="cartao">
              <strong>
                {personagem.nome} {(foraDasRegras || ficha.talentosForaDasRegras.length > 0) && <Triangulo />} {temAjuste && <Lapis />}
              </strong>
              <span className="suave">
                {[ficha.raca?.nome, ficha.classe?.nome, `nível ${personagem.nivel}`]
                  .filter(Boolean)
                  .join(', ')}
              </span>
              <span className="suave">{jogador}</span>
              <span className="numeros-do-grupo">
                <span>
                  <strong>
                    {vida.pv} / {vida.maximo}
                  </strong>
                  <span className="suave">
                    {vida.forma ? `PV, ${vida.forma}` : temporarios > 0 ? `PV, + ${temporarios} temp.` : 'Pontos de vida'}
                  </span>
                </span>
                <span>
                  <strong>{numeros.ca.valor}</strong>
                  <span className="suave">CA</span>
                </span>
                <span>
                  <strong>{numeros.percepcaoPassiva}</strong>
                  <span className="suave">Percepção passiva</span>
                </span>
              </span>
            </Link>
          )
        })}
      </div>
    </>
  )
}

/** O que cada jogador vê dos outros: só o estado, sem números. */
export function Grupo({ campanhaId }: { campanhaId: Id<'campanhas'> }) {
  const grupo = useQuery(api.fichas.grupo, { campanhaId })
  if (!grupo || grupo.length === 0) return null
  return (
    <>
      <h2>Grupo</h2>
      <ul>
        {grupo.map((p) => (
          <li key={p.id} className="do-grupo">
            <span>
              <strong>{p.nome}</strong>
              <span className="suave">{[p.raca, p.classe, `nível ${p.nivel}`].filter(Boolean).join(', ')}</span>
            </span>
            <span className={`estado ${p.estado}`}>{ESTADOS[p.estado]}</span>
          </li>
        ))}
      </ul>
    </>
  )
}
