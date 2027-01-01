import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import type { Conteudo, HabilidadeEscrita, TipoDeConteudo } from '../../../convex/dados/conteudo'
import { ESTA, NOMES_DOS_TIPOS, ehProvisoria, problemaDoConteudo } from '../../../convex/regras/conteudo'
import type { Catalogo } from '../../../convex/regras/ficha'
import { semAcento } from '../../../convex/regras/textos'
import { useTentar } from '../combate/useTentar'
import { CamposDaClasse, CamposDaSubclasse } from './CamposDaClasse'
import CamposDaMagia from './CamposDaMagia'
import { CamposDaRaca, CamposDoAntecedente, CamposDoTalento } from './CamposDeOrigem'
import CamposDoItem from './CamposDoItem'
import { ContextoDoCadastro, copiar, rascunho, soOsDados } from './cadastro'
import type { Cadastro, Linha } from './cadastro'
import { arrumar, comeco } from './comecos'
import { Marcar, Texto } from './pecas'

type Aberto = {
  nome: string
  resumo: string
  fonte: string
  visivel: boolean
  conteudo: Conteudo
  escritas: Record<string, HabilidadeEscrita>
}

function abrir(tipo: TipoDeConteudo, catalogo: Catalogo, modelo: Linha | undefined, editar: boolean): Aberto {
  if (!modelo) return { nome: '', resumo: '', fonte: '', visivel: true, conteudo: comeco(tipo), escritas: {} }
  const comuns = { resumo: modelo.resumo, visivel: !modelo.soDoMestre }
  if (editar) {
    return {
      ...comuns, nome: modelo.nome, fonte: modelo.fonte, escritas: {},
      conteudo: { tipo, dados: soOsDados(modelo) } as Conteudo,
    }
  }
  const { dados, escritas } = copiar(tipo, modelo, catalogo)
  return {
    ...comuns, nome: `${modelo.nome} (cópia)`.slice(0, 60), fonte: '', escritas,
    conteudo: { tipo, dados } as Conteudo,
  }
}

/** O que os jogadores podem fazer quando a marca está desligada. */
const ESCONDIDO: Record<TipoDeConteudo, string> = {
  itens: 'Só você vê. Para entregar, abra a ficha de alguém e adicione na mochila.',
  magias: 'Só você vê. Para entregar, abra a ficha de alguém e adicione nas magias.',
  talentos: 'Só você vê, até marcar esta opção.',
  antecedentes: 'Só você vê, até marcar esta opção.',
  racas: 'Só você vê, até marcar esta opção.',
  subclasses: 'Só você vê, até marcar esta opção.',
  classes: 'Só você vê, até marcar esta opção.',
}

/** Cria ou muda um cadastro. Nada vale antes de "Salvar". */
function Formulario({ campanhaId, tipo, catalogo, modelo, editar = false, aoFechar }: {
  campanhaId?: Id<'campanhas'>
  tipo: TipoDeConteudo
  catalogo: Catalogo
  modelo?: Linha
  editar?: boolean
  aoFechar: (salvo?: string) => void
}) {
  const salvar = useMutation(api.conteudo.salvar)
  const { erro, setErro, tentar } = useTentar()
  const guardadoEm = `cadastro:${campanhaId ?? 'livros'}:${tipo}:${editar ? modelo!._id : 'novo'}`
  // Um modelo escolhido agora vale mais que um rascunho antigo.
  const [antigo] = useState(() => (modelo && !editar ? null : rascunho.ler<Aberto>(guardadoEm)))
  const [voltou, setVoltou] = useState(!!antigo)
  const [vez, setVez] = useState(0)
  const [aberto, setAberto] = useState<Aberto>(() => antigo ?? abrir(tipo, catalogo, modelo, editar))
  const mexeu = useRef(!!antigo)
  const mudar = (mudanca: Partial<Aberto>) => {
    mexeu.current = true
    setAberto((atual) => ({ ...atual, ...mudanca }))
  }
  useEffect(() => {
    if (!mexeu.current) return
    const relogio = window.setTimeout(() => rascunho.guardar(guardadoEm, aberto), 400)
    // Quem recarrega ou fecha logo depois de digitar também não perde.
    const agora = () => rascunho.guardar(guardadoEm, aberto)
    window.addEventListener('pagehide', agora)
    return () => {
      window.clearTimeout(relogio)
      window.removeEventListener('pagehide', agora)
    }
  }, [aberto, guardadoEm])

  const { conteudo, escritas } = aberto
  const esta = editar ? modelo!.chave : ESTA
  const ehDoMestre = !!campanhaId
  const cadastro = useMemo((): Cadastro => {
    const comMagia = catalogo.classes
      .filter((c) => c.conjuracao && c.chave !== esta && !c.arquivado)
      .map((c) => ({ chave: c.chave, nome: c.nome }))
      .sort((a, b) => a.nome.localeCompare(b.nome))
    const propria = conteudo.tipo === 'classes' && conteudo.dados.conjuracao && !conteudo.dados.conjuracao.lista
    return {
      catalogo,
      escritas,
      escrever: (h) => {
        mexeu.current = true
        setAberto((atual) => ({ ...atual, escritas: { ...atual.escritas, [h.chave]: h } }))
      },
      podeMudar: (chave) => {
        if (ehProvisoria(chave)) return true
        if (!editar) return false
        const h = catalogo.habilidades.find((x) => x.chave === chave)
        return !!h && (h.dona === modelo!.chave || (!ehDoMestre && !h.dona))
      },
      listas: propria ? [{ chave: esta, nome: 'Esta classe' }, ...comMagia] : comMagia,
    }
  }, [catalogo, conteudo, escritas, editar, modelo, ehDoMestre, esta])

  const mudarDados = (dados: Conteudo['dados']) => mudar({ conteudo: { tipo, dados } as Conteudo })

  async function enviar() {
    const pronto = arrumar(conteudo)
    // Só as que ainda são citadas: uma tirada no meio do caminho não vai.
    const texto = JSON.stringify(pronto)
    const habilidades = Object.values(escritas).filter((h) => texto.includes(JSON.stringify(h.chave)))
    const problema = problemaDoConteudo(aberto.nome, aberto.resumo, pronto, habilidades)
    if (problema) return setErro(problema)
    const igual = (catalogo[tipo] as Linha[]).some((l) =>
      !l.arquivado && l._id !== (editar ? modelo!._id : '') && semAcento(l.nome) === semAcento(aberto.nome))
    if (igual && !window.confirm(`Já existe ${NOMES_DOS_TIPOS[tipo].um} com o nome ${aberto.nome.trim()}. Salvar assim mesmo?`)) return
    const deu = await tentar(() => salvar({
      campanhaId, id: editar ? modelo!._id : undefined, nome: aberto.nome, resumo: aberto.resumo,
      fonte: campanhaId ? undefined : aberto.fonte, soDoMestre: !aberto.visivel, conteudo: pronto, habilidades,
    }))
    if (!deu) return
    mexeu.current = false
    rascunho.guardar(guardadoEm, null)
    aoFechar(aberto.nome.trim())
  }

  function sair() {
    if (mexeu.current && !window.confirm('Sair sem salvar? O que você escreveu se perde.')) return
    mexeu.current = false
    rascunho.guardar(guardadoEm, null)
    aoFechar()
  }

  const { um } = NOMES_DOS_TIPOS[tipo]
  const comuns = { chave: esta, nome: aberto.nome }
  return (
    <ContextoDoCadastro value={cadastro}>
      <form
        className="cadastro"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void enviar()
        }}
      >
        <h2>{editar ? `Mudar ${um}` : NOMES_DOS_TIPOS[tipo].novo}</h2>
        {voltou && (
          <p className="recado-do-rascunho">
            Voltamos com o que você não tinha salvado.
            <button
              type="button"
              className="mais-opcoes"
              onClick={() => {
                rascunho.guardar(guardadoEm, null)
                mexeu.current = false
                setVoltou(false)
                setAberto(abrir(tipo, catalogo, modelo, editar))
                setVez(vez + 1)
              }}
            >
              Começar de novo
            </button>
          </p>
        )}
        {editar && (
          <p className="suave">
            {campanhaId ? 'Quem já usa na ficha recebe a mudança na hora. Se você tirar uma habilidade, ela some da ficha também.' : 'A mudança vale para todas as campanhas, e quem já usa na ficha recebe na hora.'}
          </p>
        )}
        <Texto nome="Nome" maximo={60} valor={aberto.nome} aoMudar={(nome) => mudar({ nome })} />
        <Texto
          nome={tipo === 'magias' || tipo === 'itens' ? 'O que faz' : 'Apresentação, em uma frase'}
          linhas={tipo === 'magias' ? 6 : tipo === 'itens' ? 4 : 2}
          valor={aberto.resumo}
          aoMudar={(resumo) => mudar({ resumo })}
        />
        {campanhaId ? (
          <>
            <Marcar nome="Os jogadores podem ver" valor={aberto.visivel} aoMudar={(visivel) => mudar({ visivel })} />
            <p className="suave">
              {aberto.visivel ? 'Aparece nas listas da campanha, e eles podem escolher.' : ESCONDIDO[tipo]}
            </p>
          </>
        ) : (
          <Texto nome="De qual livro" exemplo="Guia de Xanathar" maximo={60} valor={aberto.fonte} aoMudar={(fonte) => mudar({ fonte })} />
        )}

        <div key={vez} className="campos-do-tipo">
          {conteudo.tipo === 'itens' && <CamposDoItem dados={conteudo.dados} aoMudar={mudarDados} />}
          {conteudo.tipo === 'magias' && <CamposDaMagia dados={conteudo.dados} aoMudar={mudarDados} />}
          {conteudo.tipo === 'racas' && <CamposDaRaca dados={conteudo.dados} aoMudar={mudarDados} />}
          {conteudo.tipo === 'talentos' && <CamposDoTalento dados={conteudo.dados} aoMudar={mudarDados} />}
          {conteudo.tipo === 'antecedentes' && <CamposDoAntecedente dados={conteudo.dados} aoMudar={mudarDados} />}
          {conteudo.tipo === 'classes' && <CamposDaClasse {...comuns} dados={conteudo.dados} aoMudar={mudarDados} />}
          {conteudo.tipo === 'subclasses' && <CamposDaSubclasse {...comuns} dados={conteudo.dados} aoMudar={mudarDados} />}
        </div>

        <div className="salvar">
          {erro && <p className="aviso" role="alert">{erro}</p>}
          <div className="acoes">
            <button>Salvar</button>
            <button type="button" className="discreto" onClick={sair}>Cancelar</button>
          </div>
        </div>
      </form>
    </ContextoDoCadastro>
  )
}

export default Formulario
