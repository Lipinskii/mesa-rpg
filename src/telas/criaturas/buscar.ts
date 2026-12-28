const semAcento = (texto: string) =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

/** Procura sem ligar para acentos. Quem começa com a busca vem primeiro. */
export function buscar<C extends { nome: string }>(lista: C[], busca: string): C[] {
  const alvo = semAcento(busca)
  if (!alvo) return lista
  const comeca = (c: C) => semAcento(c.nome).startsWith(alvo)
  return lista
    .filter((c) => semAcento(c.nome).includes(alvo))
    .sort((a, b) => Number(comeca(b)) - Number(comeca(a)))
}
