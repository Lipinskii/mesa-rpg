/** O que se cadastra pela tela do catálogo, cada tipo com os seus campos. */
import { v } from "convex/values";
import type { Infer } from "convex/values";
import {
  camposDaClasse,
  camposDaHabilidade,
  camposDaMagia,
  camposDaSubclasse,
  camposDoAntecedente,
  camposDoItem,
  camposDoTalento,
  vEfeito,
  vEscolha,
} from "./tipos";

export const vTipoDeConteudo = v.union(
  v.literal("itens"),
  v.literal("magias"),
  v.literal("talentos"),
  v.literal("antecedentes"),
  v.literal("racas"),
  v.literal("subclasses"),
  v.literal("classes"),
);

export const vConteudo = v.union(
  v.object({ tipo: v.literal("itens"), dados: v.object(camposDoItem) }),
  v.object({ tipo: v.literal("magias"), dados: v.object(camposDaMagia) }),
  v.object({ tipo: v.literal("talentos"), dados: v.object(camposDoTalento) }),
  v.object({ tipo: v.literal("antecedentes"), dados: v.object(camposDoAntecedente) }),
  v.object({
    tipo: v.literal("racas"),
    dados: v.object({
      racaMae: v.optional(v.string()),
      efeitos: v.array(vEfeito),
      escolhas: v.array(vEscolha),
    }),
  }),
  v.object({ tipo: v.literal("subclasses"), dados: v.object(camposDaSubclasse) }),
  v.object({ tipo: v.literal("classes"), dados: v.object(camposDaClasse) }),
);

/** Uma habilidade escrita junto com o que a dá, como a de uma raça. */
export const vHabilidadeEscrita = v.object({
  chave: v.string(),
  nome: v.string(),
  resumo: v.string(),
  ...camposDaHabilidade,
});

export type TipoDeConteudo = Infer<typeof vTipoDeConteudo>;
export type Conteudo = Infer<typeof vConteudo>;
export type DadosDe<T extends TipoDeConteudo> = Extract<Conteudo, { tipo: T }>["dados"];
export type HabilidadeEscrita = Infer<typeof vHabilidadeEscrita>;
