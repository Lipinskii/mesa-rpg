/** Como cada formulário abre quando se cria do zero. */
import type { Conteudo, TipoDeConteudo } from '../../../convex/dados/conteudo'
import { melhoria } from '../../../convex/dados/moldes'
import { novaChave } from './cadastro'

export function comeco(tipo: TipoDeConteudo): Conteudo {
  switch (tipo) {
    case 'itens':
      return { tipo, dados: { categoria: 'itens-magicos', preco: 0, peso: 0 } }
    case 'magias':
      return {
        tipo,
        dados: {
          circulo: 1, escola: 'evocacao', tempo: '1 ação', alcance: '18 m', duracao: 'Instantânea',
          componentes: { verbal: true, somatico: true }, classes: [],
        },
      }
    case 'talentos':
      return { tipo, dados: { efeitos: [], escolhas: [] } }
    case 'antecedentes':
      return { tipo, dados: { ouro: 10, efeitos: [], escolhas: [], itens: [] } }
    case 'racas':
      return { tipo, dados: { efeitos: [{ tipo: 'deslocamento', metros: 9 }, { tipo: 'idioma', idioma: 'Comum' }], escolhas: [] } }
    case 'subclasses':
      return { tipo, dados: { classe: '', niveis: [] } }
    case 'classes':
      return {
        tipo,
        dados: {
          dadoDeVida: 8, resistencias: [], principais: [], ouroInicial: { dados: 5, faces: 4, vezes: 10 },
          equipamento: [],
          niveis: Array.from({ length: 20 }, (_, i) => i + 1).map((nivel) => ({
            nivel,
            efeitos: [],
            escolhas: [
              ...(nivel === 1
                ? [{
                    chave: novaChave(), titulo: 'Perícias da classe', tipo: 'pericia' as const, quantas: 2,
                    opcoes: [] as string[],
                  }]
                : []),
              ...([4, 8, 12, 16, 19].includes(nivel) ? [melhoria(nivel)] : []),
            ],
          })),
        },
      }
  }
}

/** Arruma o que o formulário deixou pela metade, sem mudar o que a pessoa escreveu. */
export function arrumar(conteudo: Conteudo): Conteudo {
  const comNome = <T extends { nome?: string }>(grupos: T[]) =>
    grupos.map((g) => (g.nome !== undefined && !g.nome.trim() ? { ...g, nome: 'Equipamento' } : g))
  if (conteudo.tipo === 'classes') {
    return { ...conteudo, dados: { ...conteudo.dados, equipamento: comNome(conteudo.dados.equipamento) } }
  }
  if (conteudo.tipo === 'antecedentes' && conteudo.dados.equipamento) {
    return { ...conteudo, dados: { ...conteudo.dados, equipamento: comNome(conteudo.dados.equipamento) } }
  }
  if (conteudo.tipo === 'subclasses') {
    const niveis = conteudo.dados.niveis.filter((n) => n.efeitos.length + n.escolhas.length > 0 || n.espacos)
    return { ...conteudo, dados: { ...conteudo.dados, niveis } }
  }
  return conteudo
}
