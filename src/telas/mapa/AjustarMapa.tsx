import { useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { ajusteDaGrade, gradeDoAjuste, linhasDaGrade, quadradosDe } from '../../../convex/regras/mapa'
import type { Ajuste } from '../../../convex/regras/mapa'
import { useTentar } from '../combate/useTentar'
import Visor from './Visor'

type Dados = NonNullable<FunctionReturnType<typeof api.mapas.ver>>

function AjustarMapa({ mapaId, aoFechar }: { mapaId: Id<'mapas'>; aoFechar: () => void }) {
  const mapa = useQuery(api.mapas.ver, { mapaId })
  if (mapa === undefined) return <p>Carregando…</p>
  if (mapa === null) {
    return (
      <>
        <p>Este mapa não existe mais.</p>
        <button type="button" onClick={aoFechar}>Voltar</button>
      </>
    )
  }
  return <Aberto mapa={mapa} aoFechar={aoFechar} />
}

function Aberto({ mapa, aoFechar }: { mapa: Dados; aoFechar: () => void }) {
  const mudar = useMutation(api.mapas.mudar)
  const { erro, setErro, tentar } = useTentar()
  const [nome, setNome] = useState(mapa.nome)
  const [ajuste, setAjuste] = useState<Ajuste>(
    () => (mapa.grade ? ajusteDaGrade(mapa, mapa.grade) : { colunas: 0, tamanho: 0, x: 0, y: 0 }),
  )
  const [quantos, setQuantos] = useState(mapa.grade ? String(ajuste.colunas) : '')
  const grade = ajuste.colunas > 0 ? gradeDoAjuste(mapa, ajuste) : undefined
  const linhas = grade && linhasDaGrade(mapa, grade)
  const total = grade && quadradosDe(mapa, grade)

  function contar(texto: string) {
    setQuantos(texto)
    setErro('')
    const colunas = /^\d+$/.test(texto.trim()) ? Number(texto) : 0
    setAjuste({ ...ajuste, colunas: colunas <= 200 ? colunas : 0 })
  }

  async function salvar() {
    if (quantos.trim() !== '' && !grade) return setErro('Use um número inteiro de quadrados, de 1 a 200.')
    if (await tentar(() => mudar({ mapaId: mapa._id, nome, grade }))) aoFechar()
  }

  const controle = (rotulo: string, campo: 'tamanho' | 'x' | 'y', limite: number, passo: number) => {
    const levar = (valor: number) => {
      setAjuste({ ...ajuste, [campo]: Math.min(limite, Math.max(-limite, valor)) })
    }
    return (
      <div className="campo">
        <label htmlFor={`grid-${campo}`}>{rotulo}</label>
        <div className="controle-do-grid">
          <button type="button" className="discreto" aria-label={`${rotulo}: um pouco menos`} onClick={() => levar(ajuste[campo] - passo)}>−</button>
          <input
            id={`grid-${campo}`}
            type="range"
            min={-limite}
            max={limite}
            step="any"
            value={ajuste[campo]}
            onChange={(e) => levar(Number(e.target.value))}
          />
          <button type="button" className="discreto" aria-label={`${rotulo}: um pouco mais`} onClick={() => levar(ajuste[campo] + passo)}>+</button>
        </div>
      </div>
    )
  }

  return (
    <>
      <h1>Ajustar o mapa</h1>
      <div className="ajustar-mapa">
        <Visor url={mapa.url} nome={mapa.nome} medidas={mapa}>
          {linhas && (
            <g className="linhas-do-grid">
              {linhas.verticais.map((x) => <line key={`v${x}`} x1={x} x2={x} y1={0} y2={mapa.altura} />)}
              {linhas.horizontais.map((y) => <line key={`h${y}`} y1={y} y2={y} x1={0} x2={mapa.largura} />)}
            </g>
          )}
        </Visor>
        <form onSubmit={(e) => { e.preventDefault(); void salvar() }}>
          <label className="campo">
            Nome do mapa
            <input value={nome} maxLength={60} onChange={(e) => setNome(e.target.value)} />
          </label>
          <label className="campo">
            Quadrados na largura
            <input inputMode="numeric" value={quantos} onChange={(e) => contar(e.target.value)} />
          </label>
          {!grade && <p className="suave dica">Conte os quadrados de uma ponta à outra, sem a margem. Eles servem para encaixar as miniaturas. Se o mapa não tem quadrados, deixe em branco.</p>}
          {grade && (
            <>
              <p className="suave dica">Leve a primeira linha amarela até a primeira do mapa, com os controles de mover. Depois acerte a última pelo tamanho. As linhas só aparecem nesta tela.</p>
              {controle('Mover para os lados', 'x', 0.5, 0.01)}
              {controle('Mover para cima ou para baixo', 'y', 0.5, 0.01)}
              {controle('Tamanho dos quadrados', 'tamanho', 10, 0.05)}
              <p>{total!.colunas} por {total!.linhas} quadrados</p>
            </>
          )}
          <button type="submit">Salvar</button>
          <button type="button" className="discreto" onClick={aoFechar}>Voltar sem salvar</button>
          {erro && <p className="aviso" role="alert">{erro}</p>}
        </form>
      </div>
    </>
  )
}

export default AjustarMapa
