import type { DadosDaCriatura } from '../../../convex/dados/tipos'
import { pericias } from '../../../convex/dados/pericias'
import { linhaDoAtaque, modificador, textoDoDeslocamento } from '../../../convex/regras/criaturas'
import { ATRIBUTOS, comSinal, nomeDoAtributo } from '../../../convex/regras/textos'
import './criaturas.css'

/** Os números e os poderes, sem o nome. */
function FichaDaCriatura({ criatura: c, semVida }: { criatura: DadosDaCriatura; semVida?: boolean }) {
  const bonus = (de: Record<string, number> | undefined, nome: (chave: string) => string) =>
    Object.entries(de ?? {}).map(([chave, n]) => `${nome(chave)} ${comSinal(n)}`).join(', ')
  const linhas = [
    ['Deslocamento', textoDoDeslocamento(c.deslocamento)],
    ['Perícias', bonus(c.pericias, (p) => pericias[p]?.nome ?? p)],
    ['Resistências', bonus(c.resistencias, nomeDoAtributo)],
    ['Sentidos', [c.sentidos, `Percepção passiva ${c.percepcaoPassiva}`].filter(Boolean).join(', ')],
  ].filter(([, texto]) => texto)

  return (
    <div className="ficha-da-criatura">
      <p>
        <strong>CA {c.ca}</strong>
        {!semVida && <>, <strong>{c.pv} PV</strong>{c.dadosDeVida && ` (${c.dadosDeVida})`}</>}
      </p>
      <div className="atributos-da-criatura">
        {ATRIBUTOS.map(({ chave, nome }) => (
          <span key={chave}>
            <span title={nome}>{nome.slice(0, 3)}</span>
            <strong>{comSinal(modificador(c.atributos[chave]))}</strong>
          </span>
        ))}
      </div>
      {linhas.map(([nome, texto]) => <p key={nome}><strong>{nome}:</strong> {texto}</p>)}
      {c.defesas && <p>{c.defesas}</p>}
      {c.acoes.map((a, i) => (
        <p key={i}>
          <strong>{a.nome}{a.reacao && ' (reação)'}.</strong> {linhaDoAtaque(a)}
          {linhaDoAtaque(a) && a.texto && '. '}{a.texto}
        </p>
      ))}
      {c.tracos?.map((t, i) => <p key={i}><strong>{t.nome}.</strong> {t.texto}</p>)}
    </div>
  )
}

export default FichaDaCriatura
