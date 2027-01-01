import { juntar } from "./textos";

export const MAXIMO_DE_DOCUMENTOS = 100; // em cada campanha
export const ANEXOS_POR_DOCUMENTO = 10; // imagens e PDFs
export const BYTES_DO_PDF = 5_000_000;
export const TITULO_MAXIMO = 80;
export const TEXTO_MAXIMO = 10_000;

export type Pessoa = { id: string; nome: string; personagens: string[] };

/** "Nim (Bia)", ou só "Bia" para quem ainda não trouxe um personagem. */
export const nomeCompleto = ({ nome, personagens }: Pessoa) =>
  personagens.length > 0 ? `${juntar(personagens)} (${nome})` : nome;

/** Com quem o documento está, em uma linha. */
export function comQuem(pessoas: Pessoa[], com: { usuarioId: string }[]) {
  const quem = pessoas.filter((p) => com.some((c) => c.usuarioId === p.id));
  if (quem.length === 0) return "Guardado, só você vê";
  if (quem.length === pessoas.length && pessoas.length > 1) return "Com todo o grupo";
  return `Com ${juntar(quem.map((p) => (p.personagens.length > 0 ? juntar(p.personagens) : p.nome)))}`;
}
