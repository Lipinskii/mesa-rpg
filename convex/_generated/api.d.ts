/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as ajustes from "../ajustes.js";
import type * as anotacoes from "../anotacoes.js";
import type * as apoio from "../apoio.js";
import type * as apoioDoCombate from "../apoioDoCombate.js";
import type * as apoioDoConteudo from "../apoioDoConteudo.js";
import type * as apoioDosCompanheiros from "../apoioDosCompanheiros.js";
import type * as auth from "../auth.js";
import type * as campanhas from "../campanhas.js";
import type * as catalogo from "../catalogo.js";
import type * as codigo from "../codigo.js";
import type * as combate from "../combate.js";
import type * as companheiros from "../companheiros.js";
import type * as contas from "../contas.js";
import type * as conteudo from "../conteudo.js";
import type * as criaturas from "../criaturas.js";
import type * as dados_antecedentes from "../dados/antecedentes.js";
import type * as dados_categorias from "../dados/categorias.js";
import type * as dados_classes from "../dados/classes.js";
import type * as dados_classesMagicas from "../dados/classesMagicas.js";
import type * as dados_classesMarciais from "../dados/classesMarciais.js";
import type * as dados_combate from "../dados/combate.js";
import type * as dados_companheiros from "../dados/companheiros.js";
import type * as dados_conteudo from "../dados/conteudo.js";
import type * as dados_criaturas_animais from "../dados/criaturas/animais.js";
import type * as dados_criaturas_index from "../dados/criaturas/index.js";
import type * as dados_criaturas_monstros from "../dados/criaturas/monstros.js";
import type * as dados_desenho from "../dados/desenho.js";
import type * as dados_ferramentas from "../dados/ferramentas.js";
import type * as dados_habilidades from "../dados/habilidades.js";
import type * as dados_habilidadesMagicas from "../dados/habilidadesMagicas.js";
import type * as dados_habilidadesMarciais from "../dados/habilidadesMarciais.js";
import type * as dados_idiomas from "../dados/idiomas.js";
import type * as dados_itens from "../dados/itens.js";
import type * as dados_itensGerais from "../dados/itensGerais.js";
import type * as dados_itensMagicos from "../dados/itensMagicos.js";
import type * as dados_livroDoJogador_habilidades from "../dados/livroDoJogador/habilidades.js";
import type * as dados_livroDoJogador_index from "../dados/livroDoJogador/index.js";
import type * as dados_livroDoJogador_magias from "../dados/livroDoJogador/magias.js";
import type * as dados_livroDoJogador_origens from "../dados/livroDoJogador/origens.js";
import type * as dados_livroDoJogador_subclasses from "../dados/livroDoJogador/subclasses.js";
import type * as dados_livroDoJogador_talentos from "../dados/livroDoJogador/talentos.js";
import type * as dados_magias from "../dados/magias.js";
import type * as dados_magiasAltas from "../dados/magiasAltas.js";
import type * as dados_magiasDeClasses from "../dados/magiasDeClasses.js";
import type * as dados_magiasDeClassesAltas from "../dados/magiasDeClassesAltas.js";
import type * as dados_mapa from "../dados/mapa.js";
import type * as dados_moldes from "../dados/moldes.js";
import type * as dados_pericias from "../dados/pericias.js";
import type * as dados_personagem from "../dados/personagem.js";
import type * as dados_racas from "../dados/racas.js";
import type * as dados_talentos from "../dados/talentos.js";
import type * as dados_tipos from "../dados/tipos.js";
import type * as descansos from "../descansos.js";
import type * as desenhos from "../desenhos.js";
import type * as documentos from "../documentos.js";
import type * as estados from "../estados.js";
import type * as fichas from "../fichas.js";
import type * as formas from "../formas.js";
import type * as linhasDaFicha from "../linhasDaFicha.js";
import type * as mapas from "../mapas.js";
import type * as mochila from "../mochila.js";
import type * as niveis from "../niveis.js";
import type * as permissoes from "../permissoes.js";
import type * as personagens from "../personagens.js";
import type * as poderes from "../poderes.js";
import type * as regras_ajustes from "../regras/ajustes.js";
import type * as regras_atributos from "../regras/atributos.js";
import type * as regras_combate from "../regras/combate.js";
import type * as regras_companheiros from "../regras/companheiros.js";
import type * as regras_conjuracao from "../regras/conjuracao.js";
import type * as regras_conteudo from "../regras/conteudo.js";
import type * as regras_criaturas from "../regras/criaturas.js";
import type * as regras_descanso from "../regras/descanso.js";
import type * as regras_desenho from "../regras/desenho.js";
import type * as regras_documentos from "../regras/documentos.js";
import type * as regras_estados from "../regras/estados.js";
import type * as regras_exaustao from "../regras/exaustao.js";
import type * as regras_exemplos from "../regras/exemplos.js";
import type * as regras_ficha from "../regras/ficha.js";
import type * as regras_formas from "../regras/formas.js";
import type * as regras_habilidades from "../regras/habilidades.js";
import type * as regras_magias from "../regras/magias.js";
import type * as regras_mapa from "../regras/mapa.js";
import type * as regras_melhorias from "../regras/melhorias.js";
import type * as regras_mesa from "../regras/mesa.js";
import type * as regras_moedas from "../regras/moedas.js";
import type * as regras_nivel from "../regras/nivel.js";
import type * as regras_opcoes from "../regras/opcoes.js";
import type * as regras_pv from "../regras/pv.js";
import type * as regras_textos from "../regras/textos.js";
import type * as regras_trocas from "../regras/trocas.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  ajustes: typeof ajustes;
  anotacoes: typeof anotacoes;
  apoio: typeof apoio;
  apoioDoCombate: typeof apoioDoCombate;
  apoioDoConteudo: typeof apoioDoConteudo;
  apoioDosCompanheiros: typeof apoioDosCompanheiros;
  auth: typeof auth;
  campanhas: typeof campanhas;
  catalogo: typeof catalogo;
  codigo: typeof codigo;
  combate: typeof combate;
  companheiros: typeof companheiros;
  contas: typeof contas;
  conteudo: typeof conteudo;
  criaturas: typeof criaturas;
  "dados/antecedentes": typeof dados_antecedentes;
  "dados/categorias": typeof dados_categorias;
  "dados/classes": typeof dados_classes;
  "dados/classesMagicas": typeof dados_classesMagicas;
  "dados/classesMarciais": typeof dados_classesMarciais;
  "dados/combate": typeof dados_combate;
  "dados/companheiros": typeof dados_companheiros;
  "dados/conteudo": typeof dados_conteudo;
  "dados/criaturas/animais": typeof dados_criaturas_animais;
  "dados/criaturas/index": typeof dados_criaturas_index;
  "dados/criaturas/monstros": typeof dados_criaturas_monstros;
  "dados/desenho": typeof dados_desenho;
  "dados/ferramentas": typeof dados_ferramentas;
  "dados/habilidades": typeof dados_habilidades;
  "dados/habilidadesMagicas": typeof dados_habilidadesMagicas;
  "dados/habilidadesMarciais": typeof dados_habilidadesMarciais;
  "dados/idiomas": typeof dados_idiomas;
  "dados/itens": typeof dados_itens;
  "dados/itensGerais": typeof dados_itensGerais;
  "dados/itensMagicos": typeof dados_itensMagicos;
  "dados/livroDoJogador/habilidades": typeof dados_livroDoJogador_habilidades;
  "dados/livroDoJogador/index": typeof dados_livroDoJogador_index;
  "dados/livroDoJogador/magias": typeof dados_livroDoJogador_magias;
  "dados/livroDoJogador/origens": typeof dados_livroDoJogador_origens;
  "dados/livroDoJogador/subclasses": typeof dados_livroDoJogador_subclasses;
  "dados/livroDoJogador/talentos": typeof dados_livroDoJogador_talentos;
  "dados/magias": typeof dados_magias;
  "dados/magiasAltas": typeof dados_magiasAltas;
  "dados/magiasDeClasses": typeof dados_magiasDeClasses;
  "dados/magiasDeClassesAltas": typeof dados_magiasDeClassesAltas;
  "dados/mapa": typeof dados_mapa;
  "dados/moldes": typeof dados_moldes;
  "dados/pericias": typeof dados_pericias;
  "dados/personagem": typeof dados_personagem;
  "dados/racas": typeof dados_racas;
  "dados/talentos": typeof dados_talentos;
  "dados/tipos": typeof dados_tipos;
  descansos: typeof descansos;
  desenhos: typeof desenhos;
  documentos: typeof documentos;
  estados: typeof estados;
  fichas: typeof fichas;
  formas: typeof formas;
  linhasDaFicha: typeof linhasDaFicha;
  mapas: typeof mapas;
  mochila: typeof mochila;
  niveis: typeof niveis;
  permissoes: typeof permissoes;
  personagens: typeof personagens;
  poderes: typeof poderes;
  "regras/ajustes": typeof regras_ajustes;
  "regras/atributos": typeof regras_atributos;
  "regras/combate": typeof regras_combate;
  "regras/companheiros": typeof regras_companheiros;
  "regras/conjuracao": typeof regras_conjuracao;
  "regras/conteudo": typeof regras_conteudo;
  "regras/criaturas": typeof regras_criaturas;
  "regras/descanso": typeof regras_descanso;
  "regras/desenho": typeof regras_desenho;
  "regras/documentos": typeof regras_documentos;
  "regras/estados": typeof regras_estados;
  "regras/exaustao": typeof regras_exaustao;
  "regras/exemplos": typeof regras_exemplos;
  "regras/ficha": typeof regras_ficha;
  "regras/formas": typeof regras_formas;
  "regras/habilidades": typeof regras_habilidades;
  "regras/magias": typeof regras_magias;
  "regras/mapa": typeof regras_mapa;
  "regras/melhorias": typeof regras_melhorias;
  "regras/mesa": typeof regras_mesa;
  "regras/moedas": typeof regras_moedas;
  "regras/nivel": typeof regras_nivel;
  "regras/opcoes": typeof regras_opcoes;
  "regras/pv": typeof regras_pv;
  "regras/textos": typeof regras_textos;
  "regras/trocas": typeof regras_trocas;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  auth: import("@convex-dev/auth/_generated/component.js").ComponentApi<"auth">;
  authGoogle: import("@convex-dev/auth/components/google/_generated/component.js").ComponentApi<"authGoogle">;
  authPassword: import("@convex-dev/auth/components/password/_generated/component.js").ComponentApi<"authPassword">;
  authUsername: import("@convex-dev/auth/components/username/_generated/component.js").ComponentApi<"authUsername">;
};
