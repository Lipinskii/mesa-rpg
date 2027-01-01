import { Component } from 'react'
import type { ReactNode } from 'react'
import { mensagemDeErro } from './erros'

/** Quando uma tela quebra, como ao perder o papel de mestre com ela aberta, explica em vez de sumir. */
class Barreira extends Component<{ children: ReactNode }, { erro: unknown }> {
  state = { erro: null }

  static getDerivedStateFromError(erro: unknown) {
    return { erro }
  }

  render() {
    if (this.state.erro === null) return this.props.children
    return (
      <main>
        <h1>Mesa de RPG</h1>
        <p className="aviso" role="alert">{mensagemDeErro(this.state.erro)}</p>
        <button onClick={() => window.location.assign('/')}>Voltar para o início</button>
      </main>
    )
  }
}

export default Barreira
