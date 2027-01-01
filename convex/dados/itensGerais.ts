/** O resto do equipamento comum, das montarias e dos veículos das regras gratuitas. */
import type { Item } from "./itens";

const PO = 100;
const PP = 10;
const PC = 1;

const de = (categoria: string) => (chave: string, nome: string, preco: number, peso: number, resumo = ""): Item => ({
  chave, nome, resumo, categoria, preco, peso,
});
const geral = de("geral");
const montaria = de("montarias");
const terrestre = de("veiculos-terrestres");
const aquatico = de("veiculos-aquaticos");

export const itensGerais: Item[] = [
  geral("abaco", "Ábaco", 2 * PO, 1, "Para fazer contas."),
  geral("acido", "Ácido (frasco)", 25 * PO, 0.5, "Com a ação, jogue em alguém a até 1,5 m ou arremesse a até 6 m, como arma improvisada à distância. Se acertar, 2d6 de dano de ácido."),
  geral("agua-benta", "Água benta (frasco)", 25 * PO, 0.5, "Com a ação, jogue em alguém a até 1,5 m ou arremesse a até 6 m, como arma improvisada à distância. Em corruptor ou morto-vivo, 2d6 de dano radiante."),
  geral("algemas", "Algemas", 2 * PO, 3, "Prendem uma criatura pequena ou média. Escapar pede Destreza CD 20; quebrar, Força CD 20. Abrir sem a chave pede ferramentas de ladrão e Destreza CD 15. Têm 15 PV."),
  geral("antitoxina", "Antitoxina (frasco)", 50 * PO, 0, "Quem bebe tem vantagem para resistir a veneno por 1 hora. Não funciona em mortos-vivos nem constructos."),
  geral("apito-de-sinal", "Apito de sinal", 5 * PC, 0, "Um som agudo que se ouve de longe."),
  geral("ariete-portatil", "Aríete portátil", 4 * PO, 17.5, "Soma 4 no teste de Força para arrombar portas. Com alguém ajudando, também dá vantagem."),
  geral("balanca-de-mercador", "Balança de mercador", 5 * PO, 1.5, "Com pesos até 1 kg, mede o valor de metais e mercadorias."),
  geral("balde", "Balde", 5 * PC, 1, "Cabem cerca de 11 litros."),
  geral("barraca", "Barraca para duas pessoas", 2 * PO, 10, "Um abrigo simples de lona."),
  geral("barril", "Barril", 2 * PO, 35, "Cabem cerca de 150 litros."),
  geral("caixa-de-fogo", "Caixa de fogo", 5 * PP, 0.5, "Com ela, acender uma tocha gasta uma ação. Qualquer outro fogo leva 1 minuto."),
  geral("caixa-para-virotes", "Caixa para virotes", 1 * PO, 0.5, "Cabem até 20 virotes."),
  geral("caneca", "Caneca", 2 * PC, 0.5, "Cabe meio litro."),
  geral("cesto", "Cesto", 4 * PP, 1, "Cabem até 20 kg."),
  geral("corrente", "Corrente (3 m)", 5 * PO, 5, "Tem 10 PV e arrebenta com um teste de Força CD 20."),
  geral("equipamento-de-pesca", "Equipamento de pesca", 1 * PO, 2, "Vara, linha de seda, boias, anzóis, chumbadas, iscas e rede."),
  geral("escada", "Escada (3 m)", 1 * PP, 12.5, "De madeira, com 3 metros."),
  geral("estrepes", "Estrepes (saco com 20)", 1 * PO, 1, "Com a ação, cobrem um quadrado de 1,5 m. Quem entra resiste com Destreza CD 15 ou para, sofre 1 de dano perfurante e anda 3 m a menos até recuperar 1 PV. Passar a meia velocidade não exige teste."),
  geral("espelho-de-aco", "Espelho de aço", 5 * PO, 0.25, "Ajuda a olhar além de uma quina."),
  geral("fechadura", "Fechadura", 10 * PO, 0.5, "Vem com a chave. Sem ela, abrir pede ferramentas de ladrão e Destreza CD 15."),
  geral("fogo-de-alquimista", "Fogo de alquimista (frasco)", 50 * PO, 0.5, "Com a ação, arremesse a até 6 m, como arma improvisada. Se acertar, o alvo sofre 1d4 de fogo no começo de cada turno dele. Apagar gasta a ação e pede Destreza CD 10."),
  geral("frasco", "Frasco pequeno", 1 * PO, 0, "Cabem cerca de 120 ml."),
  geral("gancho-de-escalada", "Gancho de escalada", 2 * PO, 2, "Prende a corda no alto."),
  geral("garrafa-de-vidro", "Garrafa de vidro", 2 * PO, 1, "Cabem cerca de 700 ml."),
  geral("giz", "Giz", 1 * PC, 0, "Para deixar marcas no caminho."),
  geral("jarro", "Jarro", 2 * PC, 2, "Cabem cerca de 4 litros."),
  geral("kit-de-escalada", "Kit de escalada", 25 * PO, 6, "Com a ação, você se ancora: não cai mais de 7,5 m abaixo desse ponto, nem sobe mais do que isso sem soltar."),
  geral("kit-de-primeiros-socorros", "Kit de primeiros socorros", 5 * PO, 1.5, "Dá para 10 usos. Com a ação, gaste um e estabilize alguém com 0 PV, sem teste."),
  geral("lanterna-furta-fogo", "Lanterna furta-fogo", 10 * PO, 1, "Luz plena em um cone de 18 m e penumbra por mais 18 m. Queima 6 horas com um frasco de óleo."),
  geral("livro", "Livro", 25 * PO, 2.5, "Histórias, mapas, contas ou o que você combinar com o mestre."),
  geral("luneta", "Luneta", 1000 * PO, 0.5, "O que se vê por ela parece duas vezes maior."),
  geral("lupa", "Lupa", 100 * PO, 0, "Vantagem para avaliar ou examinar algo pequeno e detalhado. Com sol forte, acende fogo em 5 minutos."),
  geral("marreta", "Marreta", 2 * PO, 5, "Uma ferramenta, não uma arma."),
  geral("ampulheta", "Ampulheta", 25 * PO, 0.5, "Para medir o tempo."),
  geral("cravos-de-ferro", "Cravos de ferro (10)", 1 * PO, 2.5, "Para travar portas ou prender cordas."),
  geral("pedra-de-amolar", "Pedra de amolar", 1 * PC, 0.5, "Para afiar lâminas."),
  geral("picareta-de-mineiro", "Picareta de mineiro", 2 * PO, 5, "Para quebrar pedra."),
  geral("polias", "Polias e cordame", 1 * PO, 2.5, "Você levanta até quatro vezes o peso de costume."),
  geral("saco", "Saco", 1 * PC, 0.25, "Cabem até 15 kg."),
  geral("tunica", "Túnica", 1 * PO, 2, "Uma veste longa e simples."),
  geral("vara", "Vara (3 m)", 5 * PC, 3.5, "Para cutucar o que não se quer tocar."),
  geral("veneno-basico", "Veneno básico (frasco)", 100 * PO, 0, "Com a ação, cubra uma arma de corte ou perfuração, ou até três munições. Por 1 minuto, quem for atingido resiste com Constituição CD 10 ou sofre 1d4 de veneno."),

  // Amuletos e emblemas também valem como símbolo sagrado.
  de("simbolos-sagrados")("amuleto-sagrado", "Amuleto sagrado", 5 * PO, 0.5, "Um símbolo sagrado para usar no pescoço."),
  de("simbolos-sagrados")("emblema-sagrado", "Emblema sagrado", 5 * PO, 0, "Um símbolo sagrado gravado no escudo ou na roupa."),
  de("simbolos-sagrados")("relicario", "Relicário", 5 * PO, 1, "Uma caixinha com um fragmento de relíquia, que vale como símbolo sagrado."),

  montaria("camelo", "Camelo", 50 * PO, 0, "Anda 15 m e carrega até 240 kg."),
  montaria("burro", "Burro ou mula", 8 * PO, 0, "Anda 12 m e carrega até 210 kg."),
  montaria("elefante", "Elefante", 200 * PO, 0, "Anda 12 m e carrega até 660 kg."),
  montaria("cavalo-de-tracao", "Cavalo de tração", 50 * PO, 0, "Anda 12 m e carrega até 270 kg."),
  montaria("cavalo-de-montaria", "Cavalo de montaria", 75 * PO, 0, "Anda 18 m e carrega até 240 kg."),
  montaria("cavalo-de-guerra", "Cavalo de guerra", 400 * PO, 0, "Anda 18 m e carrega até 270 kg. Treinado para o combate."),
  montaria("mastim", "Mastim", 25 * PO, 0, "Anda 12 m e carrega até 97,5 kg. Serve de montaria para os pequenos."),
  montaria("ponei", "Pônei", 30 * PO, 0, "Anda 12 m e carrega até 112,5 kg."),
  montaria("freio-e-redeas", "Freio e rédeas", 2 * PO, 0.5, "Para guiar a montaria."),
  montaria("racao-para-animais", "Ração para animais (1 dia)", 5 * PC, 5, "Alimenta uma montaria por um dia."),
  montaria("sela-de-carga", "Sela de carga", 5 * PO, 7.5, "Para levar peso, e não gente."),
  montaria("sela-de-montaria", "Sela de montaria", 10 * PO, 12.5, "A sela comum, para viajar."),
  montaria("sela-militar", "Sela militar", 20 * PO, 15, "Dá vantagem nos testes para não cair da montaria."),
  montaria("sela-exotica", "Sela exótica", 60 * PO, 20, "Para montar criaturas que nadam ou voam."),
  montaria("alforjes", "Alforjes", 4 * PO, 4, "Bolsas para os dois lados da sela."),

  terrestre("carroca", "Carroça", 35 * PO, 200, "Quatro rodas, puxada por animais."),
  terrestre("carro-de-duas-rodas", "Carro de duas rodas", 15 * PO, 100, "Duas rodas, puxada por um animal."),
  terrestre("carruagem", "Carruagem", 100 * PO, 300, "Fechada, para levar pessoas."),
  terrestre("biga", "Biga", 250 * PO, 50, "Leve e rápida, para a guerra."),
  terrestre("treno", "Trenó", 20 * PO, 150, "Para a neve e o gelo."),
  aquatico("barco-a-remo", "Barco a remo", 50 * PO, 50, "Anda cerca de 2,5 km por hora."),
  aquatico("barca", "Barca", 3000 * PO, 0, "Um barco de rio. Anda cerca de 1,5 km por hora."),
  aquatico("veleiro", "Veleiro", 10000 * PO, 0, "Anda cerca de 3 km por hora."),
  aquatico("dracar", "Dracar", 10000 * PO, 0, "Longo e raso, a remo e a vela. Anda cerca de 5 km por hora."),
  aquatico("galera", "Galera", 30000 * PO, 0, "A remo e a vela. Anda cerca de 6,5 km por hora."),
  aquatico("navio-de-guerra", "Navio de guerra", 25000 * PO, 0, "Anda cerca de 4 km por hora."),
];
