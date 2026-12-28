/**
 * Animais, das regras gratuitas (SRD 5.1), com textos resumidos.
 * Os números vieram direto de lá. Os textos são nossos.
 */
import type { Criatura } from "../tipos";

export const animais: Criatura[] = [
  {
    chave: "vulture", nome: "Abutre", resumo: "Animal, médio, desafio 0.",
    tipo: "animal", tamanho: "Médio", nd: 0, ca: 10, pv: 5, dadosDeVida: "1d8 + 1", percepcaoPassiva: 13,
    deslocamento: { andar: 3, voar: 15 },
    atributos: { forca: 7, destreza: 10, constituicao: 13, inteligencia: 2, sabedoria: 12, carisma: 4 },
    pericias: { percepcao: 3 },
    tracos: [
      { nome: "Visão e olfato apurados", texto: "Vantagem em Percepção pela visão ou pelo cheiro." },
      { nome: "Táticas de bando", texto: "Tem vantagem para atacar alguém que esteja a até 1,5 m de um aliado seu em condições de lutar." },
    ],
    acoes: [
      { nome: "Bico", acerto: 2, alcance: "1,5 m", dano: "1d4", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "giant-vulture", nome: "Abutre gigante", resumo: "Animal, grande, desafio 1.",
    tipo: "animal", tamanho: "Grande", nd: 1, ca: 10, pv: 22, dadosDeVida: "3d10 + 6", percepcaoPassiva: 13,
    deslocamento: { andar: 3, voar: 18 },
    atributos: { forca: 15, destreza: 10, constituicao: 15, inteligencia: 6, sabedoria: 12, carisma: 7 },
    pericias: { percepcao: 3 },
    tracos: [
      { nome: "Visão e olfato apurados", texto: "Vantagem em Percepção pela visão ou pelo cheiro." },
      { nome: "Táticas de bando", texto: "Tem vantagem para atacar alguém que esteja a até 1,5 m de um aliado seu em condições de lutar." },
    ],
    acoes: [
      { nome: "Ataque múltiplo", texto: "Um bico e uma garra." },
      { nome: "Bico", acerto: 4, alcance: "1,5 m", dano: "2d4 + 2", tipoDeDano: "perfuração" },
      { nome: "Garras", acerto: 4, alcance: "1,5 m", dano: "2d6 + 2", tipoDeDano: "corte" },
    ],
  },
  {
    chave: "elk", nome: "Alce", resumo: "Animal, grande, desafio 1/4.",
    tipo: "animal", tamanho: "Grande", nd: 0.25, ca: 10, pv: 13, dadosDeVida: "2d10 + 2", percepcaoPassiva: 10,
    deslocamento: { andar: 15 },
    atributos: { forca: 16, destreza: 10, constituicao: 12, inteligencia: 2, sabedoria: 10, carisma: 6 },
    tracos: [
      { nome: "Investida", texto: "Se andar 6 m em linha reta e acertar a cabeçada no mesmo turno, causa mais 2d6. O alvo resiste com Força (CD 13) ou é derrubado." },
    ],
    acoes: [
      { nome: "Cabeçada", acerto: 5, alcance: "1,5 m", dano: "1d6 + 3", tipoDeDano: "concussão" },
      { nome: "Cascos", acerto: 5, alcance: "1,5 m", dano: "2d4 + 3", tipoDeDano: "concussão", texto: "Só contra quem está derrubado." },
    ],
  },
  {
    chave: "giant-elk", nome: "Alce gigante", resumo: "Animal, enorme, desafio 2.",
    tipo: "animal", tamanho: "Enorme", nd: 2, ca: 14, pv: 42, dadosDeVida: "5d12 + 10", percepcaoPassiva: 14,
    deslocamento: { andar: 18 },
    atributos: { forca: 19, destreza: 16, constituicao: 14, inteligencia: 7, sabedoria: 14, carisma: 10 },
    pericias: { percepcao: 4 },
    tracos: [
      { nome: "Investida", texto: "Se andar 6 m em linha reta e acertar a cabeçada no mesmo turno, causa mais 2d6. O alvo resiste com Força (CD 14) ou é derrubado." },
    ],
    acoes: [
      { nome: "Cabeçada", acerto: 6, alcance: "3 m", dano: "2d6 + 4", tipoDeDano: "concussão" },
      { nome: "Cascos", acerto: 6, alcance: "1,5 m", dano: "4d8 + 4", tipoDeDano: "concussão", texto: "Só contra quem está derrubado." },
    ],
  },
  {
    chave: "spider", nome: "Aranha", resumo: "Animal, miúdo, desafio 0.",
    tipo: "animal", tamanho: "Miúdo", nd: 0, ca: 12, pv: 1, dadosDeVida: "1d4 − 1", percepcaoPassiva: 12,
    deslocamento: { andar: 6, escalar: 6 },
    atributos: { forca: 2, destreza: 14, constituicao: 8, inteligencia: 1, sabedoria: 10, carisma: 2 },
    pericias: { furtividade: 4 },
    sentidos: "visão no escuro 9 m",
    tracos: [
      { nome: "Andar nas paredes", texto: "Sobe em qualquer superfície, até no teto, sem teste." },
      { nome: "Sentir a teia", texto: "Encostado em uma teia, sabe onde está quem toca nela." },
      { nome: "Andar na teia", texto: "Teias não atrapalham o seu movimento." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 4, alcance: "1,5 m", dano: "1", tipoDeDano: "perfuração", texto: "O alvo resiste com Constituição (CD 9) ou sofre mais 1d4 de veneno." },
    ],
  },
  {
    chave: "giant-spider", nome: "Aranha gigante", resumo: "Animal, grande, desafio 1.",
    tipo: "animal", tamanho: "Grande", nd: 1, ca: 14, pv: 26, dadosDeVida: "4d10 + 4", percepcaoPassiva: 10,
    deslocamento: { andar: 9, escalar: 9 },
    atributos: { forca: 14, destreza: 16, constituicao: 12, inteligencia: 2, sabedoria: 11, carisma: 4 },
    pericias: { furtividade: 7 },
    sentidos: "percepção às cegas 3 m, visão no escuro 18 m",
    tracos: [
      { nome: "Andar nas paredes", texto: "Sobe em qualquer superfície, até no teto, sem teste." },
      { nome: "Sentir a teia", texto: "Encostado em uma teia, sabe onde está quem toca nela." },
      { nome: "Andar na teia", texto: "Teias não atrapalham o seu movimento." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 5, alcance: "1,5 m", dano: "1d8 + 3", tipoDeDano: "perfuração", texto: "O alvo resiste com Constituição (CD 11) ou sofre mais 2d8 de veneno. Se resistir, metade. Se isso o levar a 0 PV, fica estável, mas envenenado e paralisado por 1 hora." },
      { nome: "Teia", acerto: 5, alcance: "9/18 m", texto: "O alvo fica impedido. Com a ação, ele se solta com Força, CD 12. A teia tem CA 10 e 5 PV, e queima fácil. Depois de usar, role 1d6 no começo de cada turno: volta com 5 ou 6." },
    ],
  },
  {
    chave: "giant-wolf-spider", nome: "Aranha-lobo gigante", resumo: "Animal, médio, desafio 1/4.",
    tipo: "animal", tamanho: "Médio", nd: 0.25, ca: 13, pv: 11, dadosDeVida: "2d8 + 2", percepcaoPassiva: 13,
    deslocamento: { andar: 12, escalar: 12 },
    atributos: { forca: 12, destreza: 16, constituicao: 13, inteligencia: 3, sabedoria: 12, carisma: 4 },
    pericias: { percepcao: 3, furtividade: 7 },
    sentidos: "percepção às cegas 3 m, visão no escuro 18 m",
    tracos: [
      { nome: "Andar nas paredes", texto: "Sobe em qualquer superfície, até no teto, sem teste." },
      { nome: "Sentir a teia", texto: "Encostado em uma teia, sabe onde está quem toca nela." },
      { nome: "Andar na teia", texto: "Teias não atrapalham o seu movimento." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 3, alcance: "1,5 m", dano: "1d6 + 1", tipoDeDano: "perfuração", texto: "O alvo resiste com Constituição (CD 11) ou sofre mais 2d6 de veneno. Se resistir, metade. Se isso o levar a 0 PV, fica estável, mas envenenado e paralisado por 1 hora." },
    ],
  },
  {
    chave: "baboon", nome: "Babuíno", resumo: "Animal, pequeno, desafio 0.",
    tipo: "animal", tamanho: "Pequeno", nd: 0, ca: 12, pv: 3, dadosDeVida: "1d6", percepcaoPassiva: 11,
    deslocamento: { andar: 9, escalar: 9 },
    atributos: { forca: 8, destreza: 14, constituicao: 11, inteligencia: 4, sabedoria: 12, carisma: 6 },
    tracos: [
      { nome: "Táticas de bando", texto: "Tem vantagem para atacar alguém que esteja a até 1,5 m de um aliado seu em condições de lutar." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 1, alcance: "1,5 m", dano: "1d4 − 1", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "giant-fire-beetle", nome: "Besouro de fogo gigante", resumo: "Animal, pequeno, desafio 0.",
    tipo: "animal", tamanho: "Pequeno", nd: 0, ca: 13, pv: 4, dadosDeVida: "1d6 + 1", percepcaoPassiva: 8,
    deslocamento: { andar: 9 },
    atributos: { forca: 8, destreza: 10, constituicao: 12, inteligencia: 1, sabedoria: 7, carisma: 3 },
    sentidos: "percepção às cegas 9 m",
    tracos: [
      { nome: "Luz própria", texto: "Ilumina à sua volta, com penumbra logo depois." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 1, alcance: "1,5 m", dano: "1d6 − 1", tipoDeDano: "corte" },
    ],
  },
  {
    chave: "axe-beak", nome: "Bico-de-machado", resumo: "Animal, grande, desafio 1/4.",
    tipo: "animal", tamanho: "Grande", nd: 0.25, ca: 11, pv: 19, dadosDeVida: "3d10 + 3", percepcaoPassiva: 10,
    deslocamento: { andar: 15 },
    atributos: { forca: 14, destreza: 12, constituicao: 12, inteligencia: 2, sabedoria: 10, carisma: 5 },
    acoes: [
      { nome: "Bico", acerto: 4, alcance: "1,5 m", dano: "1d8 + 2", tipoDeDano: "corte" },
    ],
  },
  {
    chave: "goat", nome: "Bode", resumo: "Animal, médio, desafio 0.",
    tipo: "animal", tamanho: "Médio", nd: 0, ca: 10, pv: 4, dadosDeVida: "1d8", percepcaoPassiva: 10,
    deslocamento: { andar: 12 },
    atributos: { forca: 12, destreza: 10, constituicao: 11, inteligencia: 2, sabedoria: 10, carisma: 5 },
    tracos: [
      { nome: "Investida", texto: "Se andar 6 m em linha reta e acertar a cabeçada no mesmo turno, causa mais 1d4. O alvo resiste com Força (CD 10) ou é derrubado." },
      { nome: "Passo firme", texto: "Vantagem para resistir a ser derrubado, com Força ou Destreza." },
    ],
    acoes: [
      { nome: "Cabeçada", acerto: 3, alcance: "1,5 m", dano: "1d4 + 1", tipoDeDano: "concussão" },
    ],
  },
  {
    chave: "giant-goat", nome: "Bode gigante", resumo: "Animal, grande, desafio 1/2.",
    tipo: "animal", tamanho: "Grande", nd: 0.5, ca: 11, pv: 19, dadosDeVida: "3d10 + 3", percepcaoPassiva: 11,
    deslocamento: { andar: 12 },
    atributos: { forca: 17, destreza: 11, constituicao: 12, inteligencia: 3, sabedoria: 12, carisma: 6 },
    tracos: [
      { nome: "Investida", texto: "Se andar 6 m em linha reta e acertar a cabeçada no mesmo turno, causa mais 2d4. O alvo resiste com Força (CD 13) ou é derrubado." },
      { nome: "Passo firme", texto: "Vantagem para resistir a ser derrubado, com Força ou Destreza." },
    ],
    acoes: [
      { nome: "Cabeçada", acerto: 5, alcance: "1,5 m", dano: "2d4 + 3", tipoDeDano: "concussão" },
    ],
  },
  {
    chave: "camel", nome: "Camelo", resumo: "Animal, grande, desafio 1/8.",
    tipo: "animal", tamanho: "Grande", nd: 0.125, ca: 9, pv: 15, dadosDeVida: "2d10 + 4", percepcaoPassiva: 9,
    deslocamento: { andar: 15 },
    atributos: { forca: 16, destreza: 8, constituicao: 14, inteligencia: 2, sabedoria: 8, carisma: 5 },
    acoes: [
      { nome: "Mordida", acerto: 5, alcance: "1,5 m", dano: "1d4", tipoDeDano: "concussão" },
    ],
  },
  {
    chave: "crab", nome: "Caranguejo", resumo: "Animal, miúdo, desafio 0.",
    tipo: "animal", tamanho: "Miúdo", nd: 0, ca: 11, pv: 2, dadosDeVida: "1d4", percepcaoPassiva: 9,
    deslocamento: { andar: 6, nadar: 6 },
    atributos: { forca: 2, destreza: 11, constituicao: 10, inteligencia: 1, sabedoria: 8, carisma: 2 },
    pericias: { furtividade: 2 },
    sentidos: "percepção às cegas 9 m",
    tracos: [
      { nome: "Anfíbio", texto: "Respira no ar e na água." },
    ],
    acoes: [
      { nome: "Garra", acerto: 0, alcance: "1,5 m", dano: "1", tipoDeDano: "concussão" },
    ],
  },
  {
    chave: "giant-crab", nome: "Caranguejo gigante", resumo: "Animal, médio, desafio 1/8.",
    tipo: "animal", tamanho: "Médio", nd: 0.125, ca: 15, pv: 13, dadosDeVida: "3d8", percepcaoPassiva: 9,
    deslocamento: { andar: 9, nadar: 9 },
    atributos: { forca: 13, destreza: 15, constituicao: 11, inteligencia: 1, sabedoria: 9, carisma: 3 },
    pericias: { furtividade: 4 },
    sentidos: "percepção às cegas 9 m",
    tracos: [
      { nome: "Anfíbio", texto: "Respira no ar e na água." },
    ],
    acoes: [
      { nome: "Garra", acerto: 3, alcance: "1,5 m", dano: "1d6 + 1", tipoDeDano: "concussão", texto: "O alvo fica agarrado (CD 11 para escapar)." },
    ],
  },
  {
    chave: "warhorse", nome: "Cavalo de guerra", resumo: "Animal, grande, desafio 1/2.",
    tipo: "animal", tamanho: "Grande", nd: 0.5, ca: 11, pv: 19, dadosDeVida: "3d10 + 3", percepcaoPassiva: 11,
    deslocamento: { andar: 18 },
    atributos: { forca: 18, destreza: 12, constituicao: 13, inteligencia: 2, sabedoria: 12, carisma: 7 },
    tracos: [
      { nome: "Investida atropeladora", texto: "Se andar 6 m em linha reta e acertar os cascos no mesmo turno, o alvo resiste com Força (CD 14) ou é derrubado. Se cair, dá para usar os cascos com a ação bônus." },
    ],
    acoes: [
      { nome: "Cascos", acerto: 6, alcance: "1,5 m", dano: "2d6 + 4", tipoDeDano: "concussão" },
    ],
  },
  {
    chave: "riding-horse", nome: "Cavalo de montaria", resumo: "Animal, grande, desafio 1/4.",
    tipo: "animal", tamanho: "Grande", nd: 0.25, ca: 10, pv: 13, dadosDeVida: "2d10 + 2", percepcaoPassiva: 10,
    deslocamento: { andar: 18 },
    atributos: { forca: 16, destreza: 10, constituicao: 12, inteligencia: 2, sabedoria: 11, carisma: 7 },
    acoes: [
      { nome: "Cascos", acerto: 5, alcance: "1,5 m", dano: "2d4 + 3", tipoDeDano: "concussão" },
    ],
  },
  {
    chave: "draft-horse", nome: "Cavalo de tração", resumo: "Animal, grande, desafio 1/4.",
    tipo: "animal", tamanho: "Grande", nd: 0.25, ca: 10, pv: 19, dadosDeVida: "3d10 + 3", percepcaoPassiva: 10,
    deslocamento: { andar: 12 },
    atributos: { forca: 18, destreza: 10, constituicao: 12, inteligencia: 2, sabedoria: 11, carisma: 7 },
    acoes: [
      { nome: "Cascos", acerto: 6, alcance: "1,5 m", dano: "2d4 + 4", tipoDeDano: "concussão" },
    ],
  },
  {
    chave: "sea-horse", nome: "Cavalo-marinho", resumo: "Animal, miúdo, desafio 0.",
    tipo: "animal", tamanho: "Miúdo", nd: 0, ca: 11, pv: 1, dadosDeVida: "1d4 − 1", percepcaoPassiva: 10,
    deslocamento: { andar: 0, nadar: 6 },
    atributos: { forca: 1, destreza: 12, constituicao: 8, inteligencia: 1, sabedoria: 10, carisma: 2 },
    tracos: [
      { nome: "Só respira na água", texto: "Não respira fora da água." },
    ],
    acoes: [
    ],
  },
  {
    chave: "giant-sea-horse", nome: "Cavalo-marinho gigante", resumo: "Animal, grande, desafio 1/2.",
    tipo: "animal", tamanho: "Grande", nd: 0.5, ca: 13, pv: 16, dadosDeVida: "3d10", percepcaoPassiva: 11,
    deslocamento: { andar: 0, nadar: 12 },
    atributos: { forca: 12, destreza: 15, constituicao: 11, inteligencia: 2, sabedoria: 12, carisma: 5 },
    tracos: [
      { nome: "Investida", texto: "Se andar 6 m em linha reta e acertar a cabeçada no mesmo turno, causa mais 2d6. O alvo resiste com Força (CD 11) ou é derrubado." },
      { nome: "Só respira na água", texto: "Não respira fora da água." },
    ],
    acoes: [
      { nome: "Cabeçada", acerto: 3, alcance: "1,5 m", dano: "1d6 + 1", tipoDeDano: "concussão" },
    ],
  },
  {
    chave: "giant-centipede", nome: "Centopeia gigante", resumo: "Animal, pequeno, desafio 1/4.",
    tipo: "animal", tamanho: "Pequeno", nd: 0.25, ca: 13, pv: 4, dadosDeVida: "1d6 + 1", percepcaoPassiva: 8,
    deslocamento: { andar: 9, escalar: 9 },
    atributos: { forca: 5, destreza: 14, constituicao: 12, inteligencia: 1, sabedoria: 7, carisma: 3 },
    sentidos: "percepção às cegas 9 m",
    acoes: [
      { nome: "Mordida", acerto: 4, alcance: "1,5 m", dano: "1d4 + 2", tipoDeDano: "perfuração", texto: "O alvo resiste com Constituição (CD 11) ou sofre mais 3d6 de veneno. Se isso o levar a 0 PV, fica estável, mas envenenado e paralisado por 1 hora." },
    ],
  },
  {
    chave: "deer", nome: "Cervo", resumo: "Animal, médio, desafio 0.",
    tipo: "animal", tamanho: "Médio", nd: 0, ca: 13, pv: 4, dadosDeVida: "1d8", percepcaoPassiva: 12,
    deslocamento: { andar: 15 },
    atributos: { forca: 11, destreza: 16, constituicao: 11, inteligencia: 2, sabedoria: 14, carisma: 5 },
    acoes: [
      { nome: "Mordida", acerto: 2, alcance: "1,5 m", dano: "1d4", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "jackal", nome: "Chacal", resumo: "Animal, pequeno, desafio 0.",
    tipo: "animal", tamanho: "Pequeno", nd: 0, ca: 12, pv: 3, dadosDeVida: "1d6", percepcaoPassiva: 13,
    deslocamento: { andar: 12 },
    atributos: { forca: 8, destreza: 15, constituicao: 11, inteligencia: 3, sabedoria: 12, carisma: 6 },
    pericias: { percepcao: 3 },
    tracos: [
      { nome: "Audição e olfato apurados", texto: "Vantagem em Percepção pela audição ou pelo cheiro." },
      { nome: "Táticas de bando", texto: "Tem vantagem para atacar alguém que esteja a até 1,5 m de um aliado seu em condições de lutar." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 1, alcance: "1,5 m", dano: "1d4 − 1", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "poisonous-snake", nome: "Cobra venenosa", resumo: "Animal, miúdo, desafio 1/8.",
    tipo: "animal", tamanho: "Miúdo", nd: 0.125, ca: 13, pv: 2, dadosDeVida: "1d4", percepcaoPassiva: 10,
    deslocamento: { andar: 9, nadar: 9 },
    atributos: { forca: 2, destreza: 16, constituicao: 11, inteligencia: 1, sabedoria: 10, carisma: 3 },
    sentidos: "percepção às cegas 3 m",
    acoes: [
      { nome: "Mordida", acerto: 5, alcance: "1,5 m", dano: "1", tipoDeDano: "perfuração", texto: "O alvo resiste com Constituição (CD 10) ou sofre mais 2d4 de veneno. Se resistir, metade." },
    ],
  },
  {
    chave: "giant-poisonous-snake", nome: "Cobra venenosa gigante", resumo: "Animal, médio, desafio 1/4.",
    tipo: "animal", tamanho: "Médio", nd: 0.25, ca: 14, pv: 11, dadosDeVida: "2d8 + 2", percepcaoPassiva: 12,
    deslocamento: { andar: 9, nadar: 9 },
    atributos: { forca: 10, destreza: 18, constituicao: 13, inteligencia: 2, sabedoria: 10, carisma: 3 },
    pericias: { percepcao: 2 },
    sentidos: "percepção às cegas 3 m",
    acoes: [
      { nome: "Mordida", acerto: 6, alcance: "3 m", dano: "1d4 + 4", tipoDeDano: "perfuração", texto: "O alvo resiste com Constituição (CD 11) ou sofre mais 3d6 de veneno. Se resistir, metade." },
    ],
  },
  {
    chave: "flying-snake", nome: "Cobra voadora", resumo: "Animal, miúdo, desafio 1/8.",
    tipo: "animal", tamanho: "Miúdo", nd: 0.125, ca: 14, pv: 5, dadosDeVida: "2d4", percepcaoPassiva: 11,
    deslocamento: { andar: 9, voar: 18, nadar: 9 },
    atributos: { forca: 4, destreza: 18, constituicao: 11, inteligencia: 2, sabedoria: 12, carisma: 5 },
    sentidos: "percepção às cegas 3 m",
    tracos: [
      { nome: "Voo rasante", texto: "Ao sair voando do alcance de um inimigo, não sofre ataque de oportunidade." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 6, alcance: "1,5 m", dano: "1", tipoDeDano: "perfuração", texto: "Mais 3d4 de veneno." },
    ],
  },
  {
    chave: "owl", nome: "Coruja", resumo: "Animal, miúdo, desafio 0.",
    tipo: "animal", tamanho: "Miúdo", nd: 0, ca: 11, pv: 1, dadosDeVida: "1d4 − 1", percepcaoPassiva: 13,
    deslocamento: { andar: 1.5, voar: 18 },
    atributos: { forca: 3, destreza: 13, constituicao: 8, inteligencia: 2, sabedoria: 12, carisma: 7 },
    pericias: { percepcao: 3, furtividade: 3 },
    sentidos: "visão no escuro 36 m",
    tracos: [
      { nome: "Voo rasante", texto: "Ao sair voando do alcance de um inimigo, não sofre ataque de oportunidade." },
      { nome: "Audição e visão apuradas", texto: "Vantagem em Percepção pela audição ou pela visão." },
    ],
    acoes: [
      { nome: "Garras", acerto: 3, alcance: "1,5 m", dano: "1", tipoDeDano: "corte" },
    ],
  },
  {
    chave: "giant-owl", nome: "Coruja gigante", resumo: "Animal, grande, desafio 1/4.",
    tipo: "animal", tamanho: "Grande", nd: 0.25, ca: 12, pv: 19, dadosDeVida: "3d10 + 3", percepcaoPassiva: 15,
    deslocamento: { andar: 1.5, voar: 18 },
    atributos: { forca: 13, destreza: 15, constituicao: 12, inteligencia: 8, sabedoria: 13, carisma: 10 },
    pericias: { percepcao: 5, furtividade: 4 },
    sentidos: "visão no escuro 36 m",
    tracos: [
      { nome: "Voo rasante", texto: "Ao sair voando do alcance de um inimigo, não sofre ataque de oportunidade." },
      { nome: "Audição e visão apuradas", texto: "Vantagem em Percepção pela audição ou pela visão." },
    ],
    acoes: [
      { nome: "Garras", acerto: 3, alcance: "1,5 m", dano: "2d6 + 1", tipoDeDano: "corte" },
    ],
  },
  {
    chave: "raven", nome: "Corvo", resumo: "Animal, miúdo, desafio 0.",
    tipo: "animal", tamanho: "Miúdo", nd: 0, ca: 12, pv: 1, dadosDeVida: "1d4 − 1", percepcaoPassiva: 13,
    deslocamento: { andar: 3, voar: 15 },
    atributos: { forca: 2, destreza: 14, constituicao: 8, inteligencia: 2, sabedoria: 12, carisma: 6 },
    pericias: { percepcao: 3 },
    tracos: [
      { nome: "Imitar sons", texto: "Repete sons simples, como um sussurro ou um choro. Quem ouve percebe com Intuição, CD 10." },
    ],
    acoes: [
      { nome: "Bico", acerto: 4, alcance: "1,5 m", dano: "1", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "crocodile", nome: "Crocodilo", resumo: "Animal, grande, desafio 1/2.",
    tipo: "animal", tamanho: "Grande", nd: 0.5, ca: 12, pv: 19, dadosDeVida: "3d10 + 3", percepcaoPassiva: 10,
    deslocamento: { andar: 6, nadar: 6 },
    atributos: { forca: 15, destreza: 10, constituicao: 13, inteligencia: 2, sabedoria: 10, carisma: 5 },
    pericias: { furtividade: 2 },
    tracos: [
      { nome: "Prender a respiração", texto: "Aguenta 15 minutos sem respirar." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 4, alcance: "1,5 m", dano: "1d10 + 2", tipoDeDano: "perfuração", texto: "O alvo fica agarrado e impedido (CD 12 para escapar), e enquanto isso este ataque não serve em outro." },
    ],
  },
  {
    chave: "giant-crocodile", nome: "Crocodilo gigante", resumo: "Animal, enorme, desafio 5.",
    tipo: "animal", tamanho: "Enorme", nd: 5, ca: 14, pv: 85, dadosDeVida: "9d12 + 27", percepcaoPassiva: 10,
    deslocamento: { andar: 9, nadar: 15 },
    atributos: { forca: 21, destreza: 9, constituicao: 17, inteligencia: 2, sabedoria: 10, carisma: 7 },
    pericias: { furtividade: 5 },
    tracos: [
      { nome: "Prender a respiração", texto: "Aguenta 30 minutos sem respirar." },
    ],
    acoes: [
      { nome: "Ataque múltiplo", texto: "Uma mordida e uma cauda." },
      { nome: "Mordida", acerto: 8, alcance: "1,5 m", dano: "3d10 + 5", tipoDeDano: "perfuração", texto: "O alvo fica agarrado e impedido (CD 16 para escapar), e enquanto isso este ataque não serve em outro." },
      { nome: "Cauda", acerto: 8, alcance: "3 m", dano: "2d8 + 5", tipoDeDano: "concussão", texto: "O alvo resiste com Força (CD 16) ou é derrubado." },
    ],
  },
  {
    chave: "weasel", nome: "Doninha", resumo: "Animal, miúdo, desafio 0.",
    tipo: "animal", tamanho: "Miúdo", nd: 0, ca: 13, pv: 1, dadosDeVida: "1d4 − 1", percepcaoPassiva: 13,
    deslocamento: { andar: 9 },
    atributos: { forca: 3, destreza: 16, constituicao: 8, inteligencia: 2, sabedoria: 12, carisma: 3 },
    pericias: { percepcao: 3, furtividade: 5 },
    tracos: [
      { nome: "Audição e olfato apurados", texto: "Vantagem em Percepção pela audição ou pelo cheiro." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 5, alcance: "1,5 m", dano: "1", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "giant-weasel", nome: "Doninha gigante", resumo: "Animal, médio, desafio 1/8.",
    tipo: "animal", tamanho: "Médio", nd: 0.125, ca: 13, pv: 9, dadosDeVida: "2d8", percepcaoPassiva: 13,
    deslocamento: { andar: 12 },
    atributos: { forca: 11, destreza: 16, constituicao: 10, inteligencia: 4, sabedoria: 12, carisma: 5 },
    pericias: { percepcao: 3, furtividade: 5 },
    sentidos: "visão no escuro 18 m",
    tracos: [
      { nome: "Audição e olfato apurados", texto: "Vantagem em Percepção pela audição ou pelo cheiro." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 5, alcance: "1,5 m", dano: "1d4 + 3", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "elephant", nome: "Elefante", resumo: "Animal, enorme, desafio 4.",
    tipo: "animal", tamanho: "Enorme", nd: 4, ca: 12, pv: 76, dadosDeVida: "8d12 + 24", percepcaoPassiva: 10,
    deslocamento: { andar: 12 },
    atributos: { forca: 22, destreza: 9, constituicao: 17, inteligencia: 3, sabedoria: 11, carisma: 6 },
    tracos: [
      { nome: "Investida atropeladora", texto: "Se andar 6 m em linha reta e acertar a chifrada no mesmo turno, o alvo resiste com Força (CD 12) ou é derrubado. Se cair, dá para pisotear com a ação bônus." },
    ],
    acoes: [
      { nome: "Chifrada", acerto: 8, alcance: "1,5 m", dano: "3d8 + 6", tipoDeDano: "perfuração" },
      { nome: "Pisão", acerto: 8, alcance: "1,5 m", dano: "3d10 + 6", tipoDeDano: "concussão", texto: "Só contra quem está derrubado." },
    ],
  },
  {
    chave: "swarm-of-spiders", nome: "Enxame de aranhas", resumo: "Enxame de animais, médio, desafio 1/2.",
    tipo: "animal", enxame: true, tamanho: "Médio", nd: 0.5, ca: 12, pv: 22, dadosDeVida: "5d8", percepcaoPassiva: 8,
    deslocamento: { andar: 6, escalar: 6 },
    atributos: { forca: 3, destreza: 13, constituicao: 10, inteligencia: 1, sabedoria: 7, carisma: 1 },
    sentidos: "percepção às cegas 3 m",
    defesas: "Resiste a concussão, perfuração, corte. Não fica enfeitiçado, amedrontado, paralisado, petrificado, derrubado, impedido, atordoado.",
    tracos: [
      { nome: "Enxame", texto: "Ocupa o espaço dos outros e passa por qualquer fresta por onde passe um dos seus. Não recupera PV nem ganha temporários." },
      { nome: "Andar nas paredes", texto: "Sobe em qualquer superfície, até no teto, sem teste." },
      { nome: "Sentir a teia", texto: "Encostado em uma teia, sabe onde está quem toca nela." },
      { nome: "Andar na teia", texto: "Teias não atrapalham o seu movimento." },
    ],
    acoes: [
      { nome: "Mordidas", acerto: 3, alcance: "no espaço dele", dano: "4d4", tipoDeDano: "perfuração", texto: "Com metade dos PV ou menos, o dano cai para 2d4." },
    ],
  },
  {
    chave: "swarm-of-beetles", nome: "Enxame de besouros", resumo: "Enxame de animais, médio, desafio 1/2.",
    tipo: "animal", enxame: true, tamanho: "Médio", nd: 0.5, ca: 12, pv: 22, dadosDeVida: "5d8", percepcaoPassiva: 8,
    deslocamento: { andar: 6, cavar: 1.5, escalar: 6 },
    atributos: { forca: 3, destreza: 13, constituicao: 10, inteligencia: 1, sabedoria: 7, carisma: 1 },
    sentidos: "percepção às cegas 3 m",
    defesas: "Resiste a concussão, perfuração, corte. Não fica enfeitiçado, amedrontado, agarrado, paralisado, petrificado, derrubado, impedido, atordoado.",
    tracos: [
      { nome: "Enxame", texto: "Ocupa o espaço dos outros e passa por qualquer fresta por onde passe um dos seus. Não recupera PV nem ganha temporários." },
    ],
    acoes: [
      { nome: "Mordidas", acerto: 3, alcance: "no espaço dele", dano: "4d4", tipoDeDano: "perfuração", texto: "Com metade dos PV ou menos, o dano cai para 2d4." },
    ],
  },
  {
    chave: "swarm-of-centipedes", nome: "Enxame de centopeias", resumo: "Enxame de animais, médio, desafio 1/2.",
    tipo: "animal", enxame: true, tamanho: "Médio", nd: 0.5, ca: 12, pv: 22, dadosDeVida: "5d8", percepcaoPassiva: 8,
    deslocamento: { andar: 6, escalar: 6 },
    atributos: { forca: 3, destreza: 13, constituicao: 10, inteligencia: 1, sabedoria: 7, carisma: 1 },
    sentidos: "percepção às cegas 3 m",
    defesas: "Resiste a concussão, perfuração, corte. Não fica enfeitiçado, amedrontado, agarrado, paralisado, petrificado, derrubado, impedido, atordoado.",
    tracos: [
      { nome: "Enxame", texto: "Ocupa o espaço dos outros e passa por qualquer fresta por onde passe um dos seus. Não recupera PV nem ganha temporários." },
    ],
    acoes: [
      { nome: "Mordidas", acerto: 3, alcance: "no espaço dele", dano: "4d4", tipoDeDano: "perfuração", texto: "Com metade dos PV ou menos, o dano cai para 2d4. Quem for a 0 PV fica estável, mas envenenado e paralisado por 1 hora." },
    ],
  },
  {
    chave: "swarm-of-poisonous-snakes", nome: "Enxame de cobras venenosas", resumo: "Enxame de animais, médio, desafio 2.",
    tipo: "animal", enxame: true, tamanho: "Médio", nd: 2, ca: 14, pv: 36, dadosDeVida: "8d8", percepcaoPassiva: 10,
    deslocamento: { andar: 9, nadar: 9 },
    atributos: { forca: 8, destreza: 18, constituicao: 11, inteligencia: 1, sabedoria: 10, carisma: 3 },
    sentidos: "percepção às cegas 3 m",
    defesas: "Resiste a concussão, perfuração, corte. Não fica enfeitiçado, amedrontado, agarrado, paralisado, petrificado, derrubado, impedido, atordoado.",
    tracos: [
      { nome: "Enxame", texto: "Ocupa o espaço dos outros e passa por qualquer fresta por onde passe um dos seus. Não recupera PV nem ganha temporários." },
    ],
    acoes: [
      { nome: "Mordidas", acerto: 6, alcance: "no espaço dele", dano: "2d6", tipoDeDano: "perfuração", texto: "Com metade dos PV ou menos, o dano cai para 1d6. O alvo resiste com Constituição (CD 10) ou sofre mais 4d6 de veneno. Se resistir, metade." },
    ],
  },
  {
    chave: "swarm-of-ravens", nome: "Enxame de corvos", resumo: "Enxame de animais, médio, desafio 1/4.",
    tipo: "animal", enxame: true, tamanho: "Médio", nd: 0.25, ca: 12, pv: 24, dadosDeVida: "7d8 − 7", percepcaoPassiva: 15,
    deslocamento: { andar: 3, voar: 15 },
    atributos: { forca: 6, destreza: 14, constituicao: 8, inteligencia: 3, sabedoria: 12, carisma: 6 },
    defesas: "Resiste a concussão, perfuração, corte. Não fica enfeitiçado, amedrontado, agarrado, paralisado, petrificado, derrubado, impedido, atordoado.",
    tracos: [
      { nome: "Enxame", texto: "Ocupa o espaço dos outros e passa por qualquer fresta por onde passe um dos seus. Não recupera PV nem ganha temporários." },
    ],
    acoes: [
      { nome: "Bicadas", acerto: 4, alcance: "1,5 m", dano: "2d6", tipoDeDano: "perfuração", texto: "Com metade dos PV ou menos, o dano cai para 1d6." },
    ],
  },
  {
    chave: "swarm-of-insects", nome: "Enxame de insetos", resumo: "Enxame de animais, médio, desafio 1/2.",
    tipo: "animal", enxame: true, tamanho: "Médio", nd: 0.5, ca: 12, pv: 22, dadosDeVida: "5d8", percepcaoPassiva: 8,
    deslocamento: { andar: 6, escalar: 6 },
    atributos: { forca: 3, destreza: 13, constituicao: 10, inteligencia: 1, sabedoria: 7, carisma: 1 },
    sentidos: "percepção às cegas 3 m",
    defesas: "Resiste a concussão, perfuração, corte. Não fica enfeitiçado, amedrontado, agarrado, paralisado, petrificado, derrubado, impedido, atordoado.",
    tracos: [
      { nome: "Enxame", texto: "Ocupa o espaço dos outros e passa por qualquer fresta por onde passe um dos seus. Não recupera PV nem ganha temporários." },
    ],
    acoes: [
      { nome: "Mordidas", acerto: 3, alcance: "no espaço dele", dano: "4d4", tipoDeDano: "perfuração", texto: "Com metade dos PV ou menos, o dano cai para 2d4." },
    ],
  },
  {
    chave: "swarm-of-bats", nome: "Enxame de morcegos", resumo: "Enxame de animais, médio, desafio 1/4.",
    tipo: "animal", enxame: true, tamanho: "Médio", nd: 0.25, ca: 12, pv: 22, dadosDeVida: "5d8", percepcaoPassiva: 11,
    deslocamento: { andar: 0, voar: 9 },
    atributos: { forca: 5, destreza: 15, constituicao: 10, inteligencia: 2, sabedoria: 12, carisma: 4 },
    sentidos: "percepção às cegas 18 m",
    defesas: "Resiste a concussão, perfuração, corte. Não fica enfeitiçado, amedrontado, agarrado, paralisado, petrificado, derrubado, impedido, atordoado.",
    tracos: [
      { nome: "Ecolocalização", texto: "Perde a percepção às cegas se ficar surdo." },
      { nome: "Audição apurada", texto: "Vantagem em Percepção pela audição." },
      { nome: "Enxame", texto: "Ocupa o espaço dos outros e passa por qualquer fresta por onde passe um dos seus. Não recupera PV nem ganha temporários." },
    ],
    acoes: [
      { nome: "Mordidas", acerto: 4, alcance: "no espaço dele", dano: "2d4", tipoDeDano: "perfuração", texto: "Com metade dos PV ou menos, o dano cai para 1d4." },
    ],
  },
  {
    chave: "swarm-of-quippers", nome: "Enxame de piranhas", resumo: "Enxame de animais, médio, desafio 1.",
    tipo: "animal", enxame: true, tamanho: "Médio", nd: 1, ca: 13, pv: 28, dadosDeVida: "8d8 − 8", percepcaoPassiva: 8,
    deslocamento: { andar: 0, nadar: 12 },
    atributos: { forca: 13, destreza: 16, constituicao: 9, inteligencia: 1, sabedoria: 7, carisma: 2 },
    sentidos: "visão no escuro 18 m",
    defesas: "Resiste a concussão, perfuração, corte. Não fica enfeitiçado, amedrontado, agarrado, paralisado, petrificado, derrubado, impedido, atordoado.",
    tracos: [
      { nome: "Sede de sangue", texto: "Vantagem corpo a corpo contra quem já perdeu PV." },
      { nome: "Enxame", texto: "Ocupa o espaço dos outros e passa por qualquer fresta por onde passe um dos seus. Não recupera PV nem ganha temporários." },
      { nome: "Só respira na água", texto: "Não respira fora da água." },
    ],
    acoes: [
      { nome: "Mordidas", acerto: 5, alcance: "no espaço dele", dano: "4d6", tipoDeDano: "perfuração", texto: "Com metade dos PV ou menos, o dano cai para 2d6." },
    ],
  },
  {
    chave: "swarm-of-rats", nome: "Enxame de ratos", resumo: "Enxame de animais, médio, desafio 1/4.",
    tipo: "animal", enxame: true, tamanho: "Médio", nd: 0.25, ca: 10, pv: 24, dadosDeVida: "7d8 − 7", percepcaoPassiva: 10,
    deslocamento: { andar: 9 },
    atributos: { forca: 9, destreza: 11, constituicao: 9, inteligencia: 2, sabedoria: 10, carisma: 3 },
    sentidos: "visão no escuro 9 m",
    defesas: "Resiste a concussão, perfuração, corte. Não fica enfeitiçado, amedrontado, agarrado, paralisado, petrificado, derrubado, impedido, atordoado.",
    tracos: [
      { nome: "Olfato apurado", texto: "Vantagem em Percepção pelo cheiro." },
      { nome: "Enxame", texto: "Ocupa o espaço dos outros e passa por qualquer fresta por onde passe um dos seus. Não recupera PV nem ganha temporários." },
    ],
    acoes: [
      { nome: "Mordidas", acerto: 2, alcance: "no espaço dele", dano: "2d6", tipoDeDano: "perfuração", texto: "Com metade dos PV ou menos, o dano cai para 1d6." },
    ],
  },
  {
    chave: "swarm-of-wasps", nome: "Enxame de vespas", resumo: "Enxame de animais, médio, desafio 1/2.",
    tipo: "animal", enxame: true, tamanho: "Médio", nd: 0.5, ca: 12, pv: 22, dadosDeVida: "5d8", percepcaoPassiva: 8,
    deslocamento: { andar: 1.5, voar: 9 },
    atributos: { forca: 3, destreza: 13, constituicao: 10, inteligencia: 1, sabedoria: 7, carisma: 1 },
    sentidos: "percepção às cegas 3 m",
    defesas: "Resiste a concussão, perfuração, corte. Não fica enfeitiçado, amedrontado, agarrado, paralisado, petrificado, derrubado, impedido, atordoado.",
    tracos: [
      { nome: "Enxame", texto: "Ocupa o espaço dos outros e passa por qualquer fresta por onde passe um dos seus. Não recupera PV nem ganha temporários." },
    ],
    acoes: [
      { nome: "Mordidas", acerto: 3, alcance: "no espaço dele", dano: "4d4", tipoDeDano: "perfuração", texto: "Com metade dos PV ou menos, o dano cai para 2d4." },
    ],
  },
  {
    chave: "scorpion", nome: "Escorpião", resumo: "Animal, miúdo, desafio 0.",
    tipo: "animal", tamanho: "Miúdo", nd: 0, ca: 11, pv: 1, dadosDeVida: "1d4 − 1", percepcaoPassiva: 9,
    deslocamento: { andar: 3 },
    atributos: { forca: 2, destreza: 11, constituicao: 8, inteligencia: 1, sabedoria: 8, carisma: 2 },
    sentidos: "percepção às cegas 3 m",
    acoes: [
      { nome: "Ferrão", acerto: 2, alcance: "1,5 m", dano: "1", tipoDeDano: "perfuração", texto: "O alvo resiste com Constituição (CD 9) ou sofre mais 1d8 de veneno. Se resistir, metade." },
    ],
  },
  {
    chave: "giant-scorpion", nome: "Escorpião gigante", resumo: "Animal, grande, desafio 3.",
    tipo: "animal", tamanho: "Grande", nd: 3, ca: 15, pv: 52, dadosDeVida: "7d10 + 14", percepcaoPassiva: 9,
    deslocamento: { andar: 12 },
    atributos: { forca: 15, destreza: 13, constituicao: 15, inteligencia: 1, sabedoria: 9, carisma: 3 },
    sentidos: "percepção às cegas 18 m",
    acoes: [
      { nome: "Garra", acerto: 4, alcance: "1,5 m", dano: "1d8 + 2", tipoDeDano: "concussão", texto: "O alvo fica agarrado (CD 12 para escapar)." },
      { nome: "Ataque múltiplo", texto: "Duas garras e um ferrão." },
      { nome: "Ferrão", acerto: 4, alcance: "1,5 m", dano: "1d10 + 2", tipoDeDano: "perfuração", texto: "O alvo resiste com Constituição (CD 12) ou sofre mais 4d10 de veneno. Se resistir, metade." },
    ],
  },
  {
    chave: "stirge", nome: "Estirge", resumo: "Animal, miúdo, desafio 1/8.",
    tipo: "animal", tamanho: "Miúdo", nd: 0.125, ca: 14, pv: 2, dadosDeVida: "1d4", percepcaoPassiva: 9,
    deslocamento: { andar: 3, voar: 12 },
    atributos: { forca: 4, destreza: 16, constituicao: 11, inteligencia: 2, sabedoria: 8, carisma: 6 },
    sentidos: "visão no escuro 18 m",
    acoes: [
      { nome: "Sugar sangue", acerto: 5, alcance: "1,5 m", dano: "1d4 + 3", tipoDeDano: "perfuração", texto: "Gruda no alvo e para de atacar: no começo de cada turno da estirge, ele perde 1d4 + 3 PV. Solta depois de sugar 10 PV, ou se alguém gastar a ação para tirá-la." },
    ],
  },
  {
    chave: "hawk", nome: "Falcão", resumo: "Animal, miúdo, desafio 0.",
    tipo: "animal", tamanho: "Miúdo", nd: 0, ca: 13, pv: 1, dadosDeVida: "1d4 − 1", percepcaoPassiva: 14,
    deslocamento: { andar: 3, voar: 18 },
    atributos: { forca: 5, destreza: 16, constituicao: 8, inteligencia: 2, sabedoria: 14, carisma: 6 },
    pericias: { percepcao: 4 },
    tracos: [
      { nome: "Visão apurada", texto: "Vantagem em Percepção pela visão." },
    ],
    acoes: [
      { nome: "Garras", acerto: 5, alcance: "1,5 m", dano: "1", tipoDeDano: "corte" },
    ],
  },
  {
    chave: "blood-hawk", nome: "Falcão-de-sangue", resumo: "Animal, pequeno, desafio 1/8.",
    tipo: "animal", tamanho: "Pequeno", nd: 0.125, ca: 12, pv: 7, dadosDeVida: "2d6", percepcaoPassiva: 14,
    deslocamento: { andar: 3, voar: 18 },
    atributos: { forca: 6, destreza: 14, constituicao: 10, inteligencia: 3, sabedoria: 14, carisma: 5 },
    pericias: { percepcao: 4 },
    tracos: [
      { nome: "Visão apurada", texto: "Vantagem em Percepção pela visão." },
      { nome: "Táticas de bando", texto: "Tem vantagem para atacar alguém que esteja a até 1,5 m de um aliado seu em condições de lutar." },
    ],
    acoes: [
      { nome: "Bico", acerto: 4, alcance: "1,5 m", dano: "1d4 + 2", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "cat", nome: "Gato", resumo: "Animal, miúdo, desafio 0.",
    tipo: "animal", tamanho: "Miúdo", nd: 0, ca: 12, pv: 2, dadosDeVida: "1d4", percepcaoPassiva: 13,
    deslocamento: { andar: 12, escalar: 9 },
    atributos: { forca: 3, destreza: 15, constituicao: 10, inteligencia: 3, sabedoria: 12, carisma: 7 },
    pericias: { percepcao: 3, furtividade: 4 },
    tracos: [
      { nome: "Olfato apurado", texto: "Vantagem em Percepção pelo cheiro." },
    ],
    acoes: [
      { nome: "Garras", acerto: 0, alcance: "1,5 m", dano: "1", tipoDeDano: "corte" },
    ],
  },
  {
    chave: "hyena", nome: "Hiena", resumo: "Animal, médio, desafio 0.",
    tipo: "animal", tamanho: "Médio", nd: 0, ca: 11, pv: 5, dadosDeVida: "1d8 + 1", percepcaoPassiva: 13,
    deslocamento: { andar: 15 },
    atributos: { forca: 11, destreza: 13, constituicao: 12, inteligencia: 2, sabedoria: 12, carisma: 5 },
    pericias: { percepcao: 3 },
    tracos: [
      { nome: "Táticas de bando", texto: "Tem vantagem para atacar alguém que esteja a até 1,5 m de um aliado seu em condições de lutar." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 2, alcance: "1,5 m", dano: "1d6", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "giant-hyena", nome: "Hiena gigante", resumo: "Animal, grande, desafio 1.",
    tipo: "animal", tamanho: "Grande", nd: 1, ca: 12, pv: 45, dadosDeVida: "6d10 + 12", percepcaoPassiva: 13,
    deslocamento: { andar: 15 },
    atributos: { forca: 16, destreza: 14, constituicao: 14, inteligencia: 2, sabedoria: 12, carisma: 7 },
    pericias: { percepcao: 3 },
    tracos: [
      { nome: "Frenesi de sangue", texto: "Ao deixar alguém com 0 PV corpo a corpo, pode andar metade do deslocamento e morder com a ação bônus." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 5, alcance: "1,5 m", dano: "2d6 + 3", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "boar", nome: "Javali", resumo: "Animal, médio, desafio 1/4.",
    tipo: "animal", tamanho: "Médio", nd: 0.25, ca: 11, pv: 11, dadosDeVida: "2d8 + 2", percepcaoPassiva: 9,
    deslocamento: { andar: 12 },
    atributos: { forca: 13, destreza: 11, constituicao: 12, inteligencia: 2, sabedoria: 9, carisma: 5 },
    tracos: [
      { nome: "Investida", texto: "Se andar 6 m em linha reta e acertar as presas no mesmo turno, causa mais 1d6. O alvo resiste com Força (CD 11) ou é derrubado." },
      { nome: "Implacável", texto: "Uma vez por descanso, se sofrer até 7 de dano e isso o levaria a 0 PV, fica com 1." },
    ],
    acoes: [
      { nome: "Presas", acerto: 3, alcance: "1,5 m", dano: "1d6 + 1", tipoDeDano: "corte" },
    ],
  },
  {
    chave: "giant-boar", nome: "Javali gigante", resumo: "Animal, grande, desafio 2.",
    tipo: "animal", tamanho: "Grande", nd: 2, ca: 12, pv: 42, dadosDeVida: "5d10 + 15", percepcaoPassiva: 8,
    deslocamento: { andar: 12 },
    atributos: { forca: 17, destreza: 10, constituicao: 16, inteligencia: 2, sabedoria: 7, carisma: 5 },
    tracos: [
      { nome: "Investida", texto: "Se andar 6 m em linha reta e acertar as presas no mesmo turno, causa mais 2d6. O alvo resiste com Força (CD 13) ou é derrubado." },
      { nome: "Implacável", texto: "Uma vez por descanso, se sofrer até 10 de dano e isso o levaria a 0 PV, fica com 1." },
    ],
    acoes: [
      { nome: "Presas", acerto: 5, alcance: "1,5 m", dano: "2d6 + 3", tipoDeDano: "corte" },
    ],
  },
  {
    chave: "constrictor-snake", nome: "Jiboia", resumo: "Animal, grande, desafio 1/4.",
    tipo: "animal", tamanho: "Grande", nd: 0.25, ca: 12, pv: 13, dadosDeVida: "2d10 + 2", percepcaoPassiva: 10,
    deslocamento: { andar: 9, nadar: 9 },
    atributos: { forca: 15, destreza: 14, constituicao: 12, inteligencia: 1, sabedoria: 10, carisma: 3 },
    sentidos: "percepção às cegas 3 m",
    acoes: [
      { nome: "Mordida", acerto: 4, alcance: "1,5 m", dano: "1d6 + 2", tipoDeDano: "perfuração" },
      { nome: "Apertar", acerto: 4, alcance: "1,5 m", dano: "1d8 + 2", tipoDeDano: "concussão", texto: "O alvo fica agarrado e impedido (CD 14 para escapar), e enquanto isso este ataque não serve em outro." },
    ],
  },
  {
    chave: "giant-constrictor-snake", nome: "Jiboia gigante", resumo: "Animal, enorme, desafio 2.",
    tipo: "animal", tamanho: "Enorme", nd: 2, ca: 12, pv: 60, dadosDeVida: "8d12 + 8", percepcaoPassiva: 12,
    deslocamento: { andar: 9, nadar: 9 },
    atributos: { forca: 19, destreza: 14, constituicao: 12, inteligencia: 1, sabedoria: 10, carisma: 3 },
    pericias: { percepcao: 2 },
    sentidos: "percepção às cegas 3 m",
    acoes: [
      { nome: "Mordida", acerto: 6, alcance: "3 m", dano: "2d6 + 4", tipoDeDano: "perfuração" },
      { nome: "Apertar", acerto: 6, alcance: "1,5 m", dano: "2d8 + 4", tipoDeDano: "concussão", texto: "O alvo fica agarrado e impedido (CD 16 para escapar), e enquanto isso este ataque não serve em outro." },
    ],
  },
  {
    chave: "lizard", nome: "Lagarto", resumo: "Animal, miúdo, desafio 0.",
    tipo: "animal", tamanho: "Miúdo", nd: 0, ca: 10, pv: 2, dadosDeVida: "1d4", percepcaoPassiva: 9,
    deslocamento: { andar: 6, escalar: 6 },
    atributos: { forca: 2, destreza: 11, constituicao: 10, inteligencia: 1, sabedoria: 8, carisma: 3 },
    sentidos: "visão no escuro 9 m",
    acoes: [
      { nome: "Mordida", acerto: 0, alcance: "1,5 m", dano: "1", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "giant-lizard", nome: "Lagarto gigante", resumo: "Animal, grande, desafio 1/4.",
    tipo: "animal", tamanho: "Grande", nd: 0.25, ca: 12, pv: 19, dadosDeVida: "3d10 + 3", percepcaoPassiva: 10,
    deslocamento: { andar: 9, escalar: 9 },
    atributos: { forca: 15, destreza: 12, constituicao: 13, inteligencia: 2, sabedoria: 10, carisma: 5 },
    sentidos: "visão no escuro 9 m",
    acoes: [
      { nome: "Mordida", acerto: 4, alcance: "1,5 m", dano: "1d8 + 2", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "lion", nome: "Leão", resumo: "Animal, grande, desafio 1.",
    tipo: "animal", tamanho: "Grande", nd: 1, ca: 12, pv: 26, dadosDeVida: "4d10 + 4", percepcaoPassiva: 13,
    deslocamento: { andar: 15 },
    atributos: { forca: 17, destreza: 15, constituicao: 13, inteligencia: 3, sabedoria: 12, carisma: 8 },
    pericias: { percepcao: 3, furtividade: 6 },
    tracos: [
      { nome: "Olfato apurado", texto: "Vantagem em Percepção pelo cheiro." },
      { nome: "Táticas de bando", texto: "Tem vantagem para atacar alguém que esteja a até 1,5 m de um aliado seu em condições de lutar." },
      { nome: "Bote", texto: "Se andar 6 m em linha reta e acertar a garra no mesmo turno, o alvo resiste com Força (CD 13) ou é derrubado. Se cair, dá para morder com a ação bônus." },
      { nome: "Salto com corrida", texto: "Depois de correr 3 m, salta até 7,5 m de distância." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 5, alcance: "1,5 m", dano: "1d8 + 3", tipoDeDano: "perfuração" },
      { nome: "Garra", acerto: 5, alcance: "1,5 m", dano: "1d6 + 3", tipoDeDano: "corte" },
    ],
  },
  {
    chave: "wolf", nome: "Lobo", resumo: "Animal, médio, desafio 1/4.",
    tipo: "animal", tamanho: "Médio", nd: 0.25, ca: 13, pv: 11, dadosDeVida: "2d8 + 2", percepcaoPassiva: 13,
    deslocamento: { andar: 12 },
    atributos: { forca: 12, destreza: 15, constituicao: 12, inteligencia: 3, sabedoria: 12, carisma: 6 },
    pericias: { percepcao: 3, furtividade: 4 },
    tracos: [
      { nome: "Audição e olfato apurados", texto: "Vantagem em Percepção pela audição ou pelo cheiro." },
      { nome: "Táticas de bando", texto: "Tem vantagem para atacar alguém que esteja a até 1,5 m de um aliado seu em condições de lutar." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 4, alcance: "1,5 m", dano: "2d4 + 2", tipoDeDano: "perfuração", texto: "O alvo resiste com Força (CD 11) ou é derrubado." },
    ],
  },
  {
    chave: "dire-wolf", nome: "Lobo atroz", resumo: "Animal, grande, desafio 1.",
    tipo: "animal", tamanho: "Grande", nd: 1, ca: 14, pv: 37, dadosDeVida: "5d10 + 10", percepcaoPassiva: 13,
    deslocamento: { andar: 15 },
    atributos: { forca: 17, destreza: 15, constituicao: 15, inteligencia: 3, sabedoria: 12, carisma: 7 },
    pericias: { percepcao: 3, furtividade: 4 },
    tracos: [
      { nome: "Audição e olfato apurados", texto: "Vantagem em Percepção pela audição ou pelo cheiro." },
      { nome: "Táticas de bando", texto: "Tem vantagem para atacar alguém que esteja a até 1,5 m de um aliado seu em condições de lutar." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 5, alcance: "1,5 m", dano: "2d6 + 3", tipoDeDano: "perfuração", texto: "O alvo resiste com Força (CD 13) ou é derrubado." },
    ],
  },
  {
    chave: "giant-ape", nome: "Macaco gigante", resumo: "Animal, enorme, desafio 7.",
    tipo: "animal", tamanho: "Enorme", nd: 7, ca: 12, pv: 157, dadosDeVida: "15d12 + 60", percepcaoPassiva: 14,
    deslocamento: { andar: 12, escalar: 12 },
    atributos: { forca: 23, destreza: 14, constituicao: 18, inteligencia: 7, sabedoria: 12, carisma: 7 },
    pericias: { atletismo: 9, percepcao: 4 },
    acoes: [
      { nome: "Ataque múltiplo", texto: "Dois punhos." },
      { nome: "Punho", acerto: 9, alcance: "3 m", dano: "3d10 + 6", tipoDeDano: "concussão" },
      { nome: "Pedra", acerto: 9, alcance: "15/30 m", dano: "7d6 + 6", tipoDeDano: "concussão" },
    ],
  },
  {
    chave: "ape", nome: "Macaco grande", resumo: "Animal, médio, desafio 1/2.",
    tipo: "animal", tamanho: "Médio", nd: 0.5, ca: 12, pv: 19, dadosDeVida: "3d8 + 6", percepcaoPassiva: 13,
    deslocamento: { andar: 9, escalar: 9 },
    atributos: { forca: 16, destreza: 14, constituicao: 14, inteligencia: 6, sabedoria: 12, carisma: 7 },
    pericias: { atletismo: 5, percepcao: 3 },
    acoes: [
      { nome: "Ataque múltiplo", texto: "Dois punhos." },
      { nome: "Punho", acerto: 5, alcance: "1,5 m", dano: "1d6 + 3", tipoDeDano: "concussão" },
      { nome: "Pedra", acerto: 5, alcance: "7,5/15 m", dano: "1d6 + 3", tipoDeDano: "concussão" },
    ],
  },
  {
    chave: "mammoth", nome: "Mamute", resumo: "Animal, enorme, desafio 6.",
    tipo: "animal", tamanho: "Enorme", nd: 6, ca: 13, pv: 126, dadosDeVida: "11d12 + 55", percepcaoPassiva: 10,
    deslocamento: { andar: 12 },
    atributos: { forca: 24, destreza: 9, constituicao: 21, inteligencia: 3, sabedoria: 11, carisma: 6 },
    tracos: [
      { nome: "Investida atropeladora", texto: "Se andar 6 m em linha reta e acertar a chifrada no mesmo turno, o alvo resiste com Força (CD 18) ou é derrubado. Se cair, dá para pisotear com a ação bônus." },
    ],
    acoes: [
      { nome: "Chifrada", acerto: 10, alcance: "3 m", dano: "4d8 + 7", tipoDeDano: "perfuração" },
      { nome: "Pisão", acerto: 10, alcance: "1,5 m", dano: "4d10 + 7", tipoDeDano: "concussão", texto: "Só contra quem está derrubado." },
    ],
  },
  {
    chave: "mastiff", nome: "Mastim", resumo: "Animal, médio, desafio 1/8.",
    tipo: "animal", tamanho: "Médio", nd: 0.125, ca: 12, pv: 5, dadosDeVida: "1d8 + 1", percepcaoPassiva: 13,
    deslocamento: { andar: 12 },
    atributos: { forca: 13, destreza: 14, constituicao: 12, inteligencia: 3, sabedoria: 12, carisma: 7 },
    pericias: { percepcao: 3 },
    tracos: [
      { nome: "Audição e olfato apurados", texto: "Vantagem em Percepção pela audição ou pelo cheiro." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 3, alcance: "1,5 m", dano: "1d6 + 1", tipoDeDano: "perfuração", texto: "O alvo resiste com Força (CD 11) ou é derrubado." },
    ],
  },
  {
    chave: "bat", nome: "Morcego", resumo: "Animal, miúdo, desafio 0.",
    tipo: "animal", tamanho: "Miúdo", nd: 0, ca: 12, pv: 1, dadosDeVida: "1d4 − 1", percepcaoPassiva: 11,
    deslocamento: { andar: 1.5, voar: 9 },
    atributos: { forca: 2, destreza: 15, constituicao: 8, inteligencia: 2, sabedoria: 12, carisma: 4 },
    sentidos: "percepção às cegas 18 m",
    tracos: [
      { nome: "Ecolocalização", texto: "Perde a percepção às cegas se ficar surdo." },
      { nome: "Audição apurada", texto: "Vantagem em Percepção pela audição." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 0, alcance: "1,5 m", dano: "1", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "giant-bat", nome: "Morcego gigante", resumo: "Animal, grande, desafio 1/4.",
    tipo: "animal", tamanho: "Grande", nd: 0.25, ca: 13, pv: 22, dadosDeVida: "4d10", percepcaoPassiva: 11,
    deslocamento: { andar: 3, voar: 18 },
    atributos: { forca: 15, destreza: 16, constituicao: 11, inteligencia: 2, sabedoria: 12, carisma: 6 },
    sentidos: "percepção às cegas 18 m",
    tracos: [
      { nome: "Ecolocalização", texto: "Perde a percepção às cegas se ficar surdo." },
      { nome: "Audição apurada", texto: "Vantagem em Percepção pela audição." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 4, alcance: "1,5 m", dano: "1d6 + 2", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "mule", nome: "Mula", resumo: "Animal, médio, desafio 1/8.",
    tipo: "animal", tamanho: "Médio", nd: 0.125, ca: 10, pv: 11, dadosDeVida: "2d8 + 2", percepcaoPassiva: 10,
    deslocamento: { andar: 12 },
    atributos: { forca: 14, destreza: 10, constituicao: 13, inteligencia: 2, sabedoria: 10, carisma: 5 },
    tracos: [
      { nome: "Animal de carga", texto: "Para carregar peso, conta como Grande." },
      { nome: "Passo firme", texto: "Vantagem para resistir a ser derrubado, com Força ou Destreza." },
    ],
    acoes: [
      { nome: "Cascos", acerto: 2, alcance: "1,5 m", dano: "1d4 + 2", tipoDeDano: "concussão" },
    ],
  },
  {
    chave: "killer-whale", nome: "Orca", resumo: "Animal, enorme, desafio 3.",
    tipo: "animal", tamanho: "Enorme", nd: 3, ca: 12, pv: 90, dadosDeVida: "12d12 + 12", percepcaoPassiva: 13,
    deslocamento: { andar: 0, nadar: 18 },
    atributos: { forca: 19, destreza: 10, constituicao: 13, inteligencia: 3, sabedoria: 12, carisma: 7 },
    pericias: { percepcao: 3 },
    sentidos: "percepção às cegas 36 m",
    tracos: [
      { nome: "Ecolocalização", texto: "Perde a percepção às cegas se ficar surdo." },
      { nome: "Prender a respiração", texto: "Aguenta 30 minutos sem respirar." },
      { nome: "Audição apurada", texto: "Vantagem em Percepção pela audição." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 6, alcance: "1,5 m", dano: "5d6 + 4", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "panther", nome: "Pantera", resumo: "Animal, médio, desafio 1/4.",
    tipo: "animal", tamanho: "Médio", nd: 0.25, ca: 12, pv: 13, dadosDeVida: "3d8", percepcaoPassiva: 14,
    deslocamento: { andar: 15, escalar: 12 },
    atributos: { forca: 14, destreza: 15, constituicao: 10, inteligencia: 3, sabedoria: 14, carisma: 7 },
    pericias: { percepcao: 4, furtividade: 6 },
    tracos: [
      { nome: "Olfato apurado", texto: "Vantagem em Percepção pelo cheiro." },
      { nome: "Bote", texto: "Se andar 6 m em linha reta e acertar a garra no mesmo turno, o alvo resiste com Força (CD 12) ou é derrubado. Se cair, dá para morder com a ação bônus." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 4, alcance: "1,5 m", dano: "1d6 + 2", tipoDeDano: "perfuração" },
      { nome: "Garra", acerto: 4, alcance: "1,5 m", dano: "1d4 + 2", tipoDeDano: "corte" },
    ],
  },
  {
    chave: "quipper", nome: "Piranha", resumo: "Animal, miúdo, desafio 0.",
    tipo: "animal", tamanho: "Miúdo", nd: 0, ca: 13, pv: 1, dadosDeVida: "1d4 − 1", percepcaoPassiva: 8,
    deslocamento: { andar: 0, nadar: 12 },
    atributos: { forca: 2, destreza: 16, constituicao: 9, inteligencia: 1, sabedoria: 7, carisma: 2 },
    sentidos: "visão no escuro 18 m",
    tracos: [
      { nome: "Sede de sangue", texto: "Vantagem corpo a corpo contra quem já perdeu PV." },
      { nome: "Só respira na água", texto: "Não respira fora da água." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 5, alcance: "1,5 m", dano: "1", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "plesiosaurus", nome: "Plesiossauro", resumo: "Animal, grande, desafio 2.",
    tipo: "animal", tamanho: "Grande", nd: 2, ca: 13, pv: 68, dadosDeVida: "8d10 + 24", percepcaoPassiva: 13,
    deslocamento: { andar: 6, nadar: 12 },
    atributos: { forca: 18, destreza: 15, constituicao: 16, inteligencia: 2, sabedoria: 12, carisma: 5 },
    pericias: { percepcao: 3, furtividade: 4 },
    tracos: [
      { nome: "Prender a respiração", texto: "Aguenta 1 hora sem respirar." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 6, alcance: "3 m", dano: "3d6 + 4", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "octopus", nome: "Polvo", resumo: "Animal, pequeno, desafio 0.",
    tipo: "animal", tamanho: "Pequeno", nd: 0, ca: 12, pv: 3, dadosDeVida: "1d6", percepcaoPassiva: 12,
    deslocamento: { andar: 1.5, nadar: 9 },
    atributos: { forca: 4, destreza: 15, constituicao: 11, inteligencia: 3, sabedoria: 10, carisma: 4 },
    pericias: { percepcao: 2, furtividade: 4 },
    sentidos: "visão no escuro 9 m",
    tracos: [
      { nome: "Prender a respiração", texto: "Aguenta 30 minutos sem respirar fora da água." },
      { nome: "Camuflagem aquática", texto: "Vantagem em Furtividade embaixo da água." },
      { nome: "Só respira na água", texto: "Não respira fora da água." },
    ],
    acoes: [
      { nome: "Tentáculos", acerto: 4, alcance: "1,5 m", dano: "1", tipoDeDano: "concussão", texto: "O alvo fica agarrado (CD 10 para escapar), e enquanto isso este ataque não serve em outro." },
      { nome: "Nuvem de tinta", texto: "Embaixo da água, uma nuvem de tinta de 1,5 m de raio esconde tudo por 1 minuto. Depois, pode correr com a ação bônus." },
    ],
  },
  {
    chave: "giant-octopus", nome: "Polvo gigante", resumo: "Animal, grande, desafio 1.",
    tipo: "animal", tamanho: "Grande", nd: 1, ca: 11, pv: 52, dadosDeVida: "8d10 + 8", percepcaoPassiva: 14,
    deslocamento: { andar: 3, nadar: 18 },
    atributos: { forca: 17, destreza: 13, constituicao: 13, inteligencia: 4, sabedoria: 10, carisma: 4 },
    pericias: { percepcao: 4, furtividade: 5 },
    sentidos: "visão no escuro 18 m",
    tracos: [
      { nome: "Prender a respiração", texto: "Aguenta 1 hora sem respirar fora da água." },
      { nome: "Camuflagem aquática", texto: "Vantagem em Furtividade embaixo da água." },
      { nome: "Só respira na água", texto: "Não respira fora da água." },
    ],
    acoes: [
      { nome: "Tentáculos", acerto: 5, alcance: "4,5 m", dano: "2d6 + 3", tipoDeDano: "concussão", texto: "O alvo fica agarrado e impedido (CD 16 para escapar), e enquanto isso este ataque não serve em outro." },
      { nome: "Nuvem de tinta", texto: "Embaixo da água, uma nuvem de tinta de 6 m de raio esconde tudo por 1 minuto. Depois, pode correr com a ação bônus." },
    ],
  },
  {
    chave: "pony", nome: "Pônei", resumo: "Animal, médio, desafio 1/8.",
    tipo: "animal", tamanho: "Médio", nd: 0.125, ca: 10, pv: 11, dadosDeVida: "2d8 + 2", percepcaoPassiva: 10,
    deslocamento: { andar: 12 },
    atributos: { forca: 15, destreza: 10, constituicao: 13, inteligencia: 2, sabedoria: 11, carisma: 7 },
    acoes: [
      { nome: "Cascos", acerto: 4, alcance: "1,5 m", dano: "2d4 + 2", tipoDeDano: "concussão" },
    ],
  },
  {
    chave: "rat", nome: "Rato", resumo: "Animal, miúdo, desafio 0.",
    tipo: "animal", tamanho: "Miúdo", nd: 0, ca: 10, pv: 1, dadosDeVida: "1d4 − 1", percepcaoPassiva: 10,
    deslocamento: { andar: 6 },
    atributos: { forca: 2, destreza: 11, constituicao: 9, inteligencia: 2, sabedoria: 10, carisma: 4 },
    sentidos: "visão no escuro 9 m",
    tracos: [
      { nome: "Olfato apurado", texto: "Vantagem em Percepção pelo cheiro." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 0, alcance: "1,5 m", dano: "1", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "giant-rat", nome: "Rato gigante", resumo: "Animal, pequeno, desafio 1/8.",
    tipo: "animal", tamanho: "Pequeno", nd: 0.125, ca: 12, pv: 7, dadosDeVida: "2d6", percepcaoPassiva: 10,
    deslocamento: { andar: 9 },
    atributos: { forca: 7, destreza: 15, constituicao: 11, inteligencia: 2, sabedoria: 10, carisma: 4 },
    sentidos: "visão no escuro 18 m",
    tracos: [
      { nome: "Olfato apurado", texto: "Vantagem em Percepção pelo cheiro." },
      { nome: "Táticas de bando", texto: "Tem vantagem para atacar alguém que esteja a até 1,5 m de um aliado seu em condições de lutar." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 4, alcance: "1,5 m", dano: "1d4 + 2", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "rhinoceros", nome: "Rinoceronte", resumo: "Animal, grande, desafio 2.",
    tipo: "animal", tamanho: "Grande", nd: 2, ca: 11, pv: 45, dadosDeVida: "6d10 + 12", percepcaoPassiva: 11,
    deslocamento: { andar: 12 },
    atributos: { forca: 21, destreza: 8, constituicao: 15, inteligencia: 2, sabedoria: 12, carisma: 6 },
    tracos: [
      { nome: "Investida", texto: "Se andar 6 m em linha reta e acertar a chifrada no mesmo turno, causa mais 2d8. O alvo resiste com Força (CD 15) ou é derrubado." },
    ],
    acoes: [
      { nome: "Chifrada", acerto: 7, alcance: "1,5 m", dano: "2d8 + 5", tipoDeDano: "concussão" },
    ],
  },
  {
    chave: "giant-frog", nome: "Rã gigante", resumo: "Animal, médio, desafio 1/4.",
    tipo: "animal", tamanho: "Médio", nd: 0.25, ca: 11, pv: 18, dadosDeVida: "4d8", percepcaoPassiva: 12,
    deslocamento: { andar: 9, nadar: 9 },
    atributos: { forca: 12, destreza: 13, constituicao: 11, inteligencia: 2, sabedoria: 10, carisma: 3 },
    pericias: { percepcao: 2, furtividade: 3 },
    sentidos: "visão no escuro 9 m",
    tracos: [
      { nome: "Anfíbio", texto: "Respira no ar e na água." },
      { nome: "Salto parado", texto: "Salta até 6 m de distância e 3 m de altura, com ou sem corrida." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 3, alcance: "1,5 m", dano: "1d6 + 1", tipoDeDano: "perfuração", texto: "O alvo fica agarrado e impedido (CD 11 para escapar), e enquanto isso este ataque não serve em outro." },
      { nome: "Engolir", texto: "Morde alguém Pequeno ou menor que já esteja agarrado. Se acertar, engole: a vítima fica cega e impedida, protegida do que vem de fora, e sofre 2d4 de ácido no começo de cada turno do animal. Só cabe uma. Se o animal morrer, ela sai." },
    ],
  },
  {
    chave: "frog", nome: "Sapo", resumo: "Animal, miúdo, desafio 0.",
    tipo: "animal", tamanho: "Miúdo", nd: 0, ca: 11, pv: 1, dadosDeVida: "1d4 − 1", percepcaoPassiva: 11,
    deslocamento: { andar: 6, nadar: 6 },
    atributos: { forca: 1, destreza: 13, constituicao: 8, inteligencia: 1, sabedoria: 8, carisma: 3 },
    pericias: { percepcao: 1, furtividade: 3 },
    sentidos: "visão no escuro 9 m",
    tracos: [
      { nome: "Anfíbio", texto: "Respira no ar e na água." },
      { nome: "Salto parado", texto: "Salta até 3 m de distância e 1,5 m de altura, com ou sem corrida." },
    ],
    acoes: [
    ],
  },
  {
    chave: "giant-toad", nome: "Sapo gigante", resumo: "Animal, grande, desafio 1.",
    tipo: "animal", tamanho: "Grande", nd: 1, ca: 11, pv: 39, dadosDeVida: "6d10 + 6", percepcaoPassiva: 10,
    deslocamento: { andar: 6, nadar: 12 },
    atributos: { forca: 15, destreza: 13, constituicao: 13, inteligencia: 2, sabedoria: 10, carisma: 3 },
    sentidos: "visão no escuro 9 m",
    tracos: [
      { nome: "Anfíbio", texto: "Respira no ar e na água." },
      { nome: "Salto parado", texto: "Salta até 6 m de distância e 3 m de altura, com ou sem corrida." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 4, alcance: "1,5 m", dano: "1d10 + 2", tipoDeDano: "perfuração", texto: "Mais 1d10 de veneno. O alvo fica agarrado e impedido (CD 13 para escapar), e enquanto isso este ataque não serve em outro." },
      { nome: "Engolir", texto: "Morde alguém Médio ou menor que já esteja agarrado. Se acertar, engole: a vítima fica cega e impedida, protegida do que vem de fora, e sofre 3d6 de ácido no começo de cada turno do animal. Só cabe uma. Se o animal morrer, ela sai." },
    ],
  },
  {
    chave: "badger", nome: "Texugo", resumo: "Animal, miúdo, desafio 0.",
    tipo: "animal", tamanho: "Miúdo", nd: 0, ca: 10, pv: 3, dadosDeVida: "1d4 + 1", percepcaoPassiva: 11,
    deslocamento: { andar: 6, cavar: 1.5 },
    atributos: { forca: 4, destreza: 11, constituicao: 12, inteligencia: 2, sabedoria: 12, carisma: 5 },
    sentidos: "visão no escuro 9 m",
    tracos: [
      { nome: "Olfato apurado", texto: "Vantagem em Percepção pelo cheiro." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 2, alcance: "1,5 m", dano: "1", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "giant-badger", nome: "Texugo gigante", resumo: "Animal, médio, desafio 1/4.",
    tipo: "animal", tamanho: "Médio", nd: 0.25, ca: 10, pv: 13, dadosDeVida: "2d8 + 4", percepcaoPassiva: 11,
    deslocamento: { andar: 9, cavar: 3 },
    atributos: { forca: 13, destreza: 10, constituicao: 15, inteligencia: 2, sabedoria: 12, carisma: 5 },
    sentidos: "visão no escuro 9 m",
    tracos: [
      { nome: "Olfato apurado", texto: "Vantagem em Percepção pelo cheiro." },
    ],
    acoes: [
      { nome: "Ataque múltiplo", texto: "Uma mordida e uma garra." },
      { nome: "Mordida", acerto: 3, alcance: "1,5 m", dano: "1d6 + 1", tipoDeDano: "perfuração" },
      { nome: "Garras", acerto: 3, alcance: "1,5 m", dano: "2d4 + 1", tipoDeDano: "corte" },
    ],
  },
  {
    chave: "tiger", nome: "Tigre", resumo: "Animal, grande, desafio 1.",
    tipo: "animal", tamanho: "Grande", nd: 1, ca: 12, pv: 37, dadosDeVida: "5d10 + 10", percepcaoPassiva: 13,
    deslocamento: { andar: 12 },
    atributos: { forca: 17, destreza: 15, constituicao: 14, inteligencia: 3, sabedoria: 12, carisma: 8 },
    pericias: { percepcao: 3, furtividade: 6 },
    sentidos: "visão no escuro 18 m",
    tracos: [
      { nome: "Olfato apurado", texto: "Vantagem em Percepção pelo cheiro." },
      { nome: "Bote", texto: "Se andar 6 m em linha reta e acertar a garra no mesmo turno, o alvo resiste com Força (CD 13) ou é derrubado. Se cair, dá para morder com a ação bônus." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 5, alcance: "1,5 m", dano: "1d10 + 3", tipoDeDano: "perfuração" },
      { nome: "Garra", acerto: 5, alcance: "1,5 m", dano: "1d8 + 3", tipoDeDano: "corte" },
    ],
  },
  {
    chave: "saber-toothed-tiger", nome: "Tigre-dentes-de-sabre", resumo: "Animal, grande, desafio 2.",
    tipo: "animal", tamanho: "Grande", nd: 2, ca: 12, pv: 52, dadosDeVida: "7d10 + 14", percepcaoPassiva: 13,
    deslocamento: { andar: 12 },
    atributos: { forca: 18, destreza: 14, constituicao: 15, inteligencia: 3, sabedoria: 12, carisma: 8 },
    pericias: { percepcao: 3, furtividade: 6 },
    tracos: [
      { nome: "Olfato apurado", texto: "Vantagem em Percepção pelo cheiro." },
      { nome: "Bote", texto: "Se andar 6 m em linha reta e acertar a garra no mesmo turno, o alvo resiste com Força (CD 14) ou é derrubado. Se cair, dá para morder com a ação bônus." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 6, alcance: "1,5 m", dano: "1d10 + 5", tipoDeDano: "perfuração" },
      { nome: "Garra", acerto: 6, alcance: "1,5 m", dano: "2d6 + 5", tipoDeDano: "corte" },
    ],
  },
  {
    chave: "tyrannosaurus-rex", nome: "Tiranossauro rex", resumo: "Animal, enorme, desafio 8.",
    tipo: "animal", tamanho: "Enorme", nd: 8, ca: 13, pv: 136, dadosDeVida: "13d12 + 52", percepcaoPassiva: 14,
    deslocamento: { andar: 15 },
    atributos: { forca: 25, destreza: 10, constituicao: 19, inteligencia: 2, sabedoria: 12, carisma: 9 },
    pericias: { percepcao: 4 },
    acoes: [
      { nome: "Ataque múltiplo", texto: "Uma mordida e uma cauda, em alvos diferentes." },
      { nome: "Mordida", acerto: 10, alcance: "3 m", dano: "4d12 + 7", tipoDeDano: "perfuração", texto: "O alvo fica agarrado e impedido (CD 17 para escapar), e enquanto isso este ataque não serve em outro." },
      { nome: "Cauda", acerto: 10, alcance: "3 m", dano: "3d8 + 7", tipoDeDano: "concussão" },
    ],
  },
  {
    chave: "triceratops", nome: "Tricerátopo", resumo: "Animal, enorme, desafio 5.",
    tipo: "animal", tamanho: "Enorme", nd: 5, ca: 13, pv: 95, dadosDeVida: "10d12 + 30", percepcaoPassiva: 10,
    deslocamento: { andar: 15 },
    atributos: { forca: 22, destreza: 9, constituicao: 17, inteligencia: 2, sabedoria: 11, carisma: 5 },
    tracos: [
      { nome: "Investida atropeladora", texto: "Se andar 6 m em linha reta e acertar a chifrada no mesmo turno, o alvo resiste com Força (CD 13) ou é derrubado. Se cair, dá para pisotear com a ação bônus." },
    ],
    acoes: [
      { nome: "Chifrada", acerto: 9, alcance: "1,5 m", dano: "4d8 + 6", tipoDeDano: "perfuração" },
      { nome: "Pisão", acerto: 9, alcance: "1,5 m", dano: "3d10 + 6", tipoDeDano: "concussão", texto: "Só contra quem está derrubado." },
    ],
  },
  {
    chave: "hunter-shark", nome: "Tubarão caçador", resumo: "Animal, grande, desafio 2.",
    tipo: "animal", tamanho: "Grande", nd: 2, ca: 12, pv: 45, dadosDeVida: "6d10 + 12", percepcaoPassiva: 12,
    deslocamento: { andar: 0, nadar: 12 },
    atributos: { forca: 18, destreza: 13, constituicao: 15, inteligencia: 1, sabedoria: 10, carisma: 4 },
    pericias: { percepcao: 2 },
    sentidos: "visão no escuro 9 m",
    tracos: [
      { nome: "Sede de sangue", texto: "Vantagem corpo a corpo contra quem já perdeu PV." },
      { nome: "Só respira na água", texto: "Não respira fora da água." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 6, alcance: "1,5 m", dano: "2d8 + 4", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "reef-shark", nome: "Tubarão de recife", resumo: "Animal, médio, desafio 1/2.",
    tipo: "animal", tamanho: "Médio", nd: 0.5, ca: 12, pv: 22, dadosDeVida: "4d8 + 4", percepcaoPassiva: 12,
    deslocamento: { andar: 0, nadar: 12 },
    atributos: { forca: 14, destreza: 13, constituicao: 13, inteligencia: 1, sabedoria: 10, carisma: 4 },
    pericias: { percepcao: 2 },
    sentidos: "percepção às cegas 9 m",
    tracos: [
      { nome: "Táticas de bando", texto: "Tem vantagem para atacar alguém que esteja a até 1,5 m de um aliado seu em condições de lutar." },
      { nome: "Só respira na água", texto: "Não respira fora da água." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 4, alcance: "1,5 m", dano: "1d8 + 2", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "giant-shark", nome: "Tubarão gigante", resumo: "Animal, enorme, desafio 5.",
    tipo: "animal", tamanho: "Enorme", nd: 5, ca: 13, pv: 126, dadosDeVida: "11d12 + 55", percepcaoPassiva: 13,
    deslocamento: { andar: 0, nadar: 15 },
    atributos: { forca: 23, destreza: 11, constituicao: 21, inteligencia: 1, sabedoria: 10, carisma: 5 },
    pericias: { percepcao: 3 },
    sentidos: "percepção às cegas 18 m",
    tracos: [
      { nome: "Sede de sangue", texto: "Vantagem corpo a corpo contra quem já perdeu PV." },
      { nome: "Só respira na água", texto: "Não respira fora da água." },
    ],
    acoes: [
      { nome: "Mordida", acerto: 9, alcance: "1,5 m", dano: "3d10 + 6", tipoDeDano: "perfuração" },
    ],
  },
  {
    chave: "black-bear", nome: "Urso-negro", resumo: "Animal, médio, desafio 1/2.",
    tipo: "animal", tamanho: "Médio", nd: 0.5, ca: 11, pv: 19, dadosDeVida: "3d8 + 6", percepcaoPassiva: 13,
    deslocamento: { andar: 12, escalar: 9 },
    atributos: { forca: 15, destreza: 10, constituicao: 14, inteligencia: 2, sabedoria: 12, carisma: 7 },
    tracos: [
      { nome: "Olfato apurado", texto: "Vantagem em Percepção pelo cheiro." },
    ],
    acoes: [
      { nome: "Ataque múltiplo", texto: "Uma mordida e uma garra." },
      { nome: "Mordida", acerto: 3, alcance: "1,5 m", dano: "1d6 + 2", tipoDeDano: "perfuração" },
      { nome: "Garras", acerto: 3, alcance: "1,5 m", dano: "2d4 + 2", tipoDeDano: "corte" },
    ],
  },
  {
    chave: "brown-bear", nome: "Urso-pardo", resumo: "Animal, grande, desafio 1.",
    tipo: "animal", tamanho: "Grande", nd: 1, ca: 11, pv: 34, dadosDeVida: "4d10 + 12", percepcaoPassiva: 13,
    deslocamento: { andar: 12, escalar: 9 },
    atributos: { forca: 19, destreza: 10, constituicao: 16, inteligencia: 2, sabedoria: 13, carisma: 7 },
    pericias: { percepcao: 3 },
    tracos: [
      { nome: "Olfato apurado", texto: "Vantagem em Percepção pelo cheiro." },
    ],
    acoes: [
      { nome: "Ataque múltiplo", texto: "Uma mordida e uma garra." },
      { nome: "Mordida", acerto: 5, alcance: "1,5 m", dano: "1d8 + 4", tipoDeDano: "perfuração" },
      { nome: "Garras", acerto: 5, alcance: "1,5 m", dano: "2d6 + 4", tipoDeDano: "corte" },
    ],
  },
  {
    chave: "polar-bear", nome: "Urso-polar", resumo: "Animal, grande, desafio 2.",
    tipo: "animal", tamanho: "Grande", nd: 2, ca: 12, pv: 42, dadosDeVida: "5d10 + 15", percepcaoPassiva: 13,
    deslocamento: { andar: 12, nadar: 9 },
    atributos: { forca: 20, destreza: 10, constituicao: 16, inteligencia: 2, sabedoria: 13, carisma: 7 },
    pericias: { percepcao: 3 },
    tracos: [
      { nome: "Olfato apurado", texto: "Vantagem em Percepção pelo cheiro." },
    ],
    acoes: [
      { nome: "Ataque múltiplo", texto: "Uma mordida e uma garra." },
      { nome: "Mordida", acerto: 7, alcance: "1,5 m", dano: "1d8 + 5", tipoDeDano: "perfuração" },
      { nome: "Garras", acerto: 7, alcance: "1,5 m", dano: "2d6 + 5", tipoDeDano: "corte" },
    ],
  },
  {
    chave: "giant-wasp", nome: "Vespa gigante", resumo: "Animal, médio, desafio 1/2.",
    tipo: "animal", tamanho: "Médio", nd: 0.5, ca: 12, pv: 13, dadosDeVida: "3d8", percepcaoPassiva: 10,
    deslocamento: { andar: 3, voar: 15, nadar: 15 },
    atributos: { forca: 10, destreza: 14, constituicao: 10, inteligencia: 1, sabedoria: 10, carisma: 3 },
    acoes: [
      { nome: "Ferrão", acerto: 4, alcance: "1,5 m", dano: "1d6 + 2", tipoDeDano: "perfuração", texto: "O alvo resiste com Constituição (CD 11) ou sofre mais 3d6 de veneno. Se resistir, metade. Se isso o levar a 0 PV, fica estável, mas envenenado e paralisado por 1 hora." },
    ],
  },
  {
    chave: "eagle", nome: "Águia", resumo: "Animal, pequeno, desafio 0.",
    tipo: "animal", tamanho: "Pequeno", nd: 0, ca: 12, pv: 3, dadosDeVida: "1d6", percepcaoPassiva: 14,
    deslocamento: { andar: 3, voar: 18 },
    atributos: { forca: 6, destreza: 15, constituicao: 10, inteligencia: 2, sabedoria: 14, carisma: 7 },
    pericias: { percepcao: 4 },
    tracos: [
      { nome: "Visão apurada", texto: "Vantagem em Percepção pela visão." },
    ],
    acoes: [
      { nome: "Garras", acerto: 4, alcance: "1,5 m", dano: "1d4 + 2", tipoDeDano: "corte" },
    ],
  },
  {
    chave: "giant-eagle", nome: "Águia gigante", resumo: "Animal, grande, desafio 1.",
    tipo: "animal", tamanho: "Grande", nd: 1, ca: 13, pv: 26, dadosDeVida: "4d10 + 4", percepcaoPassiva: 14,
    deslocamento: { andar: 3, voar: 24 },
    atributos: { forca: 16, destreza: 17, constituicao: 13, inteligencia: 8, sabedoria: 14, carisma: 10 },
    pericias: { percepcao: 4 },
    tracos: [
      { nome: "Visão apurada", texto: "Vantagem em Percepção pela visão." },
    ],
    acoes: [
      { nome: "Ataque múltiplo", texto: "Um bico e uma garra." },
      { nome: "Bico", acerto: 5, alcance: "1,5 m", dano: "1d6 + 3", tipoDeDano: "perfuração" },
      { nome: "Garras", acerto: 5, alcance: "1,5 m", dano: "2d6 + 3", tipoDeDano: "corte" },
    ],
  },
];
