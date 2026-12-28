import { expect, test } from "vitest";
import { barbaro, catalogoDeTeste as catalogo, druida } from "./exemplos";
import { montarFicha } from "./ficha";
import { ataquesDeMagia, comBordaoMistico, motivoDaMagia } from "./magias";
import { numerosDaMesa } from "./mesa";

const magia = (chave: string) => catalogo.magias.find((m) => m.chave === chave)!;
const lia = montarFicha(druida, catalogo);
const guardada = (chave: string, fonte: string) => ({
  magia: chave, fonte, preparada: "sempre" as const, propria: undefined,
});

test("fora das regras: outra classe, círculo alto demais e quem não conjura", () => {
  expect(motivoDaMagia(magia("salto"), lia, catalogo)).toBe("");
  expect(motivoDaMagia(magia("misseis-magicos"), lia, catalogo)).toBe(
    "Fora da sua classe: é de Feiticeiro e Mago.",
  );
  const nivel1 = montarFicha({ ...druida, nivel: 1 }, catalogo);
  expect(motivoDaMagia(magia("raio-lunar"), nivel1, catalogo)).toBe(
    "É do 2º círculo. No seu nível, você conjura até o 1º.",
  );
  const kor = montarFicha(barbaro, catalogo);
  expect(motivoDaMagia(magia("detectar-magia"), kor, catalogo)).toBe(
    "Fora da sua classe: é de Bardo, Clérigo, Druida, Feiticeiro, Mago, Paladino e Patrulheiro.",
  );
});

test("truque de ataque usa o atributo de quem o deu e cresce com o nível", () => {
  const [chama] = ataquesDeMagia([guardada("produzir-chama", "Druida")], lia, catalogo);
  expect(chama).toMatchObject({ acerto: "+4", dano: "1d8", tipoDeDano: "fogo" });
  // O truque do alto elfo é de mago: Inteligência 13 (+1).
  const elfa = montarFicha(
    { ...druida, respostas: { ...druida.respostas, "raca-truque": ["raio-de-fogo"] } },
    catalogo,
  );
  const [raio] = ataquesDeMagia([guardada("raio-de-fogo", "Alto elfo")], elfa, catalogo);
  expect(raio).toMatchObject({ acerto: "+3", dano: "1d10" });
  const nivel5 = { ...lia, nivel: 5 };
  expect(ataquesDeMagia([guardada("produzir-chama", "Druida")], nivel5, catalogo)[0].dano).toBe("2d8");
});

test("o bordão mostra como fica com Bordão místico", () => {
  const { ataques } = numerosDaMesa(
    druida, lia, [{ item: "bordao", quantidade: 1, emUso: true }], catalogo,
  );
  const [bordao] = comBordaoMistico(ataques, [guardada("bordao-mistico", "Círculo da Terra")], lia, catalogo);
  expect(bordao.uso).toContain("usa Sabedoria: +4 para acertar e 1d8 + 2 de dano");
  expect(comBordaoMistico(ataques, [], lia, catalogo)[0].uso).not.toContain("místico");
});
