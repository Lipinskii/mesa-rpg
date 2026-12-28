const semAcento = (texto: string) =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

/** Procura sem ligar para acentos. O nome exato vem primeiro, e depois quem começa com a busca. */
export function buscar<C extends { nome: string }>(lista: C[], busca: string): C[] {
  const alvo = semAcento(busca)
  if (!alvo) return lista
  const nota = (c: C) => {
    const nome = semAcento(c.nome)
    return nome === alvo ? 2 : nome.startsWith(alvo) ? 1 : 0
  }
  return lista
    .filter((c) => semAcento(c.nome).includes(alvo))
    .sort((a, b) => nota(b) - nota(a))
}
