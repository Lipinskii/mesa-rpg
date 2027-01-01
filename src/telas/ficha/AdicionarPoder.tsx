import { useRef, useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Catalogo, FichaMontada } from '../../../convex/regras/ficha'
import {
  habilidadesDaFicha,
  habilidadesNaMesa,
  motivoDaHabilidade,
  origemNoCatalogo,
} from '../../../convex/regras/habilidades'
import { FONTES, motivoDaMagia, recursoDaMagia } from '../../../convex/regras/magias'
import { combina, lerInteiro } from '../../../convex/regras/textos'
import { naLista } from '../useCatalogo'
import { mensagemDeErro } from '../../erros'
import type { Dados } from './Ficha'
import Triangulo from './Triangulo'
import { ACOES } from './usos'

type Props = {
  tipo: 'magia' | 'habilidade'
  dados: Dados
  ficha: FichaMontada
  catalogo: Catalogo
  aoFechar: () => void
}
type Opcao = {
  chave: string
  nome: string
  resumo: string
  detalhe: string
  grupo: string
  ordem: number
  motivo: string
  /** Era da própria ficha e foi tirada: basta devolver. */
  devolver?: boolean
}

function AdicionarPoder(props: Props) {
  const ehMagia = props.tipo === 'magia'
  const [modo, setModo] = useState<'lista' | 'personalizado'>('lista')
  const [recado, setRecado] = useState('')
  const trocar = (novo: typeof modo) => {
    setModo(novo)
    setRecado('')
  }

  return (
    <section className="adicionar">
      <div className="topo-fixo">
        <div>
          <h2>{ehMagia ? 'Adicionar magia' : 'Adicionar habilidade'}</h2>
          <button type="button" onClick={props.aoFechar}>Voltar</button>
        </div>
        {recado && <p role="status">{recado}</p>}
      </div>
      <div className="modos" role="group" aria-label="De onde vem">
        <button type="button" aria-pressed={modo === 'lista'} onClick={() => trocar('lista')}>
          Da lista
        </button>
        <button
          type="button"
          aria-pressed={modo === 'personalizado'}
          onClick={() => trocar('personalizado')}
        >
          Personalizado
        </button>
      </div>
      {modo === 'lista' ? (
        <DaLista {...props} aoEntrar={setRecado} />
      ) : (
        <Personalizado
          {...props}
          aoEntrar={(texto) => {
            setRecado(texto)
            setModo('lista')
          }}
        />
      )}
    </section>
  )
}

/** O que ainda não está na ficha, com o motivo quando foge das regras. */
function opcoesDe({ tipo, dados, ficha, catalogo }: Props): Opcao[] {
  if (tipo === 'magia') {
    return catalogo.magias
      .filter(naLista(dados.ehMestre))
      // A que veio da raça, com usos próprios, ainda pode ser aprendida pela classe.
      .filter(
        (m) => !dados.magias.some((minha) => minha.magia === m.chave && !recursoDaMagia(minha, ficha)),
      )
      .map((m) => ({
        chave: m.chave,
        nome: m.nome,
        resumo: m.resumo,
        detalhe: [
          `${m.tempo}, ${m.alcance.charAt(0).toLowerCase()}${m.alcance.slice(1)}`,
          m.concentracao && 'concentração',
          m.ritual && ficha.conjuracao?.ritual && 'ritual',
          m.soDoMestre && 'escondida dos jogadores',
        ]
          .filter(Boolean)
          .join(', '),
        grupo: m.circulo === 0 ? 'Truques' : `${m.circulo}º círculo`,
        ordem: m.circulo,
        motivo: motivoDaMagia(m, ficha, catalogo, dados.magias),
      }))
  }
  const minhas = habilidadesNaMesa(
    ficha,
    catalogo,
    [],
    dados.personagem.habilidadesRemovidas,
  ).map((h) => h.chave)
  const removidas = dados.personagem.habilidadesRemovidas ?? []
  const tiradas = habilidadesDaFicha(ficha, catalogo)
    .filter((h) => removidas.includes(h.chave))
    .map((h) => ({
      chave: h.chave,
      nome: h.nome,
      resumo: h.texto,
      detalhe: h.origem,
      grupo: 'Tiradas da ficha',
      ordem: -1,
      motivo: '',
      devolver: true,
    }))
  const doCatalogo = catalogo.habilidades
    .filter(
      (h) =>
        naLista(dados.ehMestre)(h) &&
        !minhas.includes(h.chave) &&
        // Já está na ficha, dentro de outra que tomou o lugar dela.
        !ficha.partes.some((parte) =>
          parte.efeitos.some(
            (e) => e.tipo === 'habilidade' && e.habilidade === h.chave && !ficha.soComExtras.has(h.chave),
          ),
        ) &&
        !removidas.includes(h.chave) &&
        !dados.habilidades.some((x) => x.habilidade === h.chave),
    )
    .map((h) => {
      const origem = origemNoCatalogo(h.chave, catalogo, ficha)
      return {
        chave: h.chave,
        nome: h.nome,
        resumo: h.resumo,
        detalhe: [origem && `Nível ${origem.nivel}`, ACOES[h.acao].toLowerCase()]
          .filter(Boolean)
          .join(', '),
        grupo: origem?.nome ?? 'Outras',
        ordem: origem?.nivel ?? 99,
        motivo: motivoDaHabilidade(h.chave, ficha, catalogo),
      }
    })
  return [...tiradas, ...doCatalogo]
}

function DaLista(props: Props & { aoEntrar: (recado: string) => void }) {
  const ehMagia = props.tipo === 'magia'
  const personagemId = props.dados.personagem._id
  const adicionarMagia = useMutation(api.poderes.adicionarMagia)
  const adicionarHabilidade = useMutation(api.poderes.adicionarHabilidade)
  const devolver = useMutation(api.poderes.devolverHabilidade)
  const ultimoToque = useRef(-Infinity)
  const [busca, setBusca] = useState('')
  const [todas, setTodas] = useState(false)
  const [fonte, setFonte] = useState('Outra')
  const [erro, setErro] = useState('')

  const opcoes = opcoesDe(props)
  const achadas = opcoes
    .filter((o) => (todas || !o.motivo) && combina(o.nome, busca))
    .sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome))
  const grupos = [...new Set(achadas.map((o) => o.grupo))]
  const prepara = ehMagia && (props.ficha.conjuracao?.limite ?? 0) > 0

  async function adicionar(opcao: Opcao, momento: number) {
    // Ao adicionar, a lista sobe: um toque duplo acertaria a opção seguinte.
    if (momento - ultimoToque.current < 700) return
    ultimoToque.current = momento
    setErro('')
    try {
      if (ehMagia) await adicionarMagia({ personagemId, magia: opcao.chave, fonte })
      else if (opcao.devolver) await devolver({ personagemId, chave: opcao.chave })
      else await adicionarHabilidade({ personagemId, habilidade: opcao.chave, fonte })
      props.aoEntrar(`${opcao.nome} entrou na ficha.`)
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
    }
  }

  function explicacao() {
    if (achadas.length > 0) {
      if (props.ficha.conjuracao?.grimorio && ehMagia) {
        return 'As de mago entram no grimório. Copiar uma magia achada leva 2 horas e 50 PO por círculo: desconte o ouro na Mochila.'
      }
      if (prepara) return 'As da sua classe entram na ficha, e você marca as do dia em "Trocar magias preparadas".'
      return ''
    }
    if (busca.trim()) return 'Nada encontrado com esse nome.'
    if (ehMagia && !props.ficha.conjuracao) {
      return 'Sua classe não dá magias. Marque a opção acima para ver as outras.'
    }
    const { conjuracao } = props.ficha
    if (ehMagia && conjuracao && !conjuracao.prepara) {
      return `Você já conhece as ${conjuracao.totalConhecidas} magias da sua classe neste nível. Ao subir, aprende mais ou troca uma. Marque a opção acima para adicionar outra mesmo assim.`
    }
    return 'Você já tem todas as da sua classe e nível. Marque a opção acima para ver as outras.'
  }

  return (
    <>
      <label>
        Buscar
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </label>
      <label className="marcar">
        <input type="checkbox" checked={todas} onChange={(e) => setTodas(e.target.checked)} />
        Mostrar de outras classes e níveis
      </label>
      {todas && <EscolherFonte fonte={fonte} aoMudar={setFonte} />}
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {explicacao() && <p className="suave">{explicacao()}</p>}
      {grupos.map((grupo) => (
        <div key={grupo} className="grupo">
          <h3>{grupo}</h3>
          {achadas
            .filter((o) => o.grupo === grupo)
            .map((o) => (
              <div key={o.chave} className="oferta">
                <div>
                  <span>
                    <strong>{o.nome}</strong>
                    <span className="suave">{o.detalhe}</span>
                  </span>
                  {!o.motivo && (
                    <button
                      type="button"
                      aria-label={`Adicionar ${o.nome}`}
                      onClick={(e) => adicionar(o, e.timeStamp)}
                    >
                      Adicionar
                    </button>
                  )}
                </div>
                <p className="suave livre">{o.resumo}</p>
                {o.motivo && (
                  <>
                    <p className="motivo"><Triangulo /> {o.motivo}</p>
                    <button
                      type="button"
                      className="contorno"
                      aria-label={`Adicionar ${o.nome} mesmo assim`}
                      onClick={(e) => adicionar(o, e.timeStamp)}
                    >
                      Adicionar mesmo assim
                    </button>
                  </>
                )}
              </div>
            ))}
        </div>
      ))}
    </>
  )
}

function EscolherFonte(props: { fonte: string; aoMudar: (fonte: string) => void }) {
  return (
    <label>
      De onde vem
      <select value={props.fonte} onChange={(e) => props.aoMudar(e.target.value)}>
        {FONTES.map((fonte) => <option key={fonte}>{fonte}</option>)}
      </select>
    </label>
  )
}

function Personalizado(props: Props & { aoEntrar: (recado: string) => void }) {
  const ehMagia = props.tipo === 'magia'
  const personagemId = props.dados.personagem._id
  const adicionarMagia = useMutation(api.poderes.adicionarMagiaPropria)
  const adicionarHabilidade = useMutation(api.poderes.adicionarHabilidadePropria)
  const [nome, setNome] = useState('')
  const [fonte, setFonte] = useState('Outra')
  const [resumo, setResumo] = useState('')
  const [usos, setUsos] = useState('')
  const [voltaNo, setVoltaNo] = useState<'curto' | 'longo'>('longo')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  async function salvar(evento: React.SubmitEvent) {
    evento.preventDefault()
    const quantos = lerInteiro(usos)
    if (usos.trim() && !(quantos >= 1)) {
      setErro('Os usos são um número inteiro, como 2. Deixe em branco se não houver limite.')
      return
    }
    setSalvando(true)
    setErro('')
    try {
      if (ehMagia) await adicionarMagia({ personagemId, fonte, magia: { nome, resumo } })
      else {
        await adicionarHabilidade({
          personagemId,
          fonte,
          habilidade: { nome, resumo, ...(usos.trim() && { usos: quantos, voltaNo }) },
        })
      }
      props.aoEntrar(`${nome.trim()} entrou na ficha.`)
    } catch (motivo) {
      setErro(mensagemDeErro(motivo))
      setSalvando(false)
    }
  }

  return (
    <form className="grupo" onSubmit={salvar} noValidate>
      <label>
        {ehMagia ? 'Nome da magia' : 'Nome da habilidade'}
        <input
          type="text"
          maxLength={60}
          autoComplete="off"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
        />
      </label>
      <EscolherFonte fonte={fonte} aoMudar={setFonte} />
      <label>
        O que faz
        <textarea rows={4} maxLength={1000} value={resumo} onChange={(e) => setResumo(e.target.value)} />
      </label>
      {!ehMagia && (
        <div className="duas">
          <label>
            Usos, se houver
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={3}
              value={usos}
              onChange={(e) => setUsos(e.target.value)}
            />
          </label>
          <label>
            Voltam no
            <select
              value={voltaNo}
              onChange={(e) => setVoltaNo(e.target.value === 'curto' ? 'curto' : 'longo')}
            >
              <option value="longo">Descanso longo</option>
              <option value="curto">Descanso curto</option>
            </select>
          </label>
        </div>
      )}
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <button disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar'}</button>
    </form>
  )
}

export default AdicionarPoder
