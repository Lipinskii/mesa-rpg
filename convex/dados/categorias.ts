type Categoria = { chave: string; nome: string; resumo: string; mae?: string };

export const categorias: Categoria[] = [
  { chave: "armas", nome: "Armas", resumo: "" },
  { chave: "armas-simples", nome: "Armas simples", resumo: "", mae: "armas" },
  { chave: "armas-simples-corpo", nome: "Simples, corpo a corpo", resumo: "", mae: "armas-simples" },
  { chave: "armas-simples-distancia", nome: "Simples, à distância", resumo: "", mae: "armas-simples" },
  { chave: "armas-marciais", nome: "Armas marciais", resumo: "", mae: "armas" },
  { chave: "armas-marciais-corpo", nome: "Marciais, corpo a corpo", resumo: "", mae: "armas-marciais" },
  { chave: "armas-marciais-distancia", nome: "Marciais, à distância", resumo: "", mae: "armas-marciais" },

  { chave: "protecao", nome: "Armaduras e escudos", resumo: "" },
  { chave: "armaduras-leves", nome: "Armaduras leves", resumo: "", mae: "protecao" },
  { chave: "armaduras-medias", nome: "Armaduras médias", resumo: "", mae: "protecao" },
  { chave: "armaduras-pesadas", nome: "Armaduras pesadas", resumo: "", mae: "protecao" },
  { chave: "escudos", nome: "Escudos", resumo: "", mae: "protecao" },

  { chave: "itens-magicos", nome: "Itens mágicos", resumo: "" },

  { chave: "equipamento", nome: "Equipamento", resumo: "" },
  { chave: "geral", nome: "Equipamento geral", resumo: "", mae: "equipamento" },
  { chave: "municao", nome: "Munição", resumo: "", mae: "equipamento" },
  { chave: "ferramentas", nome: "Ferramentas", resumo: "", mae: "equipamento" },
  { chave: "ferramentas-de-artesao", nome: "Ferramentas de artesão", resumo: "", mae: "ferramentas" },
  { chave: "instrumentos", nome: "Instrumentos musicais", resumo: "", mae: "ferramentas" },
  { chave: "jogos", nome: "Jogos", resumo: "", mae: "ferramentas" },
  { chave: "veiculos", nome: "Veículos e montarias", resumo: "", mae: "equipamento" },
  { chave: "veiculos-terrestres", nome: "Veículos terrestres", resumo: "", mae: "veiculos" },
  { chave: "veiculos-aquaticos", nome: "Veículos aquáticos", resumo: "", mae: "veiculos" },
  { chave: "montarias", nome: "Montarias", resumo: "", mae: "veiculos" },
  { chave: "pacotes", nome: "Pacotes", resumo: "", mae: "equipamento" },
  { chave: "focos", nome: "Focos e componentes", resumo: "", mae: "equipamento" },
  { chave: "focos-arcanos", nome: "Focos arcanos", resumo: "", mae: "focos" },
  { chave: "simbolos-sagrados", nome: "Símbolos sagrados", resumo: "", mae: "focos" },
  { chave: "focos-druidicos", nome: "Focos druídicos", resumo: "", mae: "focos" },
];

/** A categoria pedida e todas as que ficam dentro dela. */
export function comSubcategorias(chave: string): string[] {
  const filhas = categorias.filter((c) => c.mae === chave);
  return [chave, ...filhas.flatMap((filha) => comSubcategorias(filha.chave))];
}
