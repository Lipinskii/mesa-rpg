import { expect, test } from "vitest";
import {
  cdDaConcentracao, morteDepoisDoDano, oQueImpede, resumoDaMorte, rolarContraAMorte, somarGolpe,
} from "./estados";

test("CD da concentração: 10 ou metade do dano", () => {
  expect([1, 21, 22, 45].map(cdDaConcentracao)).toEqual([10, 10, 11, 22]);
});

test("toques seguidos no − são um golpe só", () => {
  const um = somarGolpe([], 1, 1000, true);
  expect(somarGolpe(um, 1, 3000, true)).toEqual([{ dano: 2, quando: 3000, avulso: true }]);
  expect(somarGolpe(um, 1, 9000, true)).toHaveLength(2);
  expect(somarGolpe(um, 8, 1500, false)).toHaveLength(2);
});

test("cair, falhar por dano, morrer na hora e voltar a rolar", () => {
  expect(morteDepoisDoDano(10, 24, 9, undefined)).toBeUndefined();
  expect(morteDepoisDoDano(10, 24, 33, undefined)).toEqual({ sucessos: 0, falhas: 0 });
  expect(morteDepoisDoDano(10, 24, 34, undefined)).toEqual({ sucessos: 0, falhas: 3 });
  expect(morteDepoisDoDano(0, 24, 3, { sucessos: 2, falhas: 1 })).toEqual({ sucessos: 2, falhas: 2 });
  expect(morteDepoisDoDano(0, 24, 0, { sucessos: 2, falhas: 1 })).toEqual({ sucessos: 2, falhas: 1 });
  expect(morteDepoisDoDano(0, 24, 24, undefined)!.falhas).toBe(3);
  expect(morteDepoisDoDano(0, 24, 3, { sucessos: 3, falhas: 2 })).toEqual({ sucessos: 0, falhas: 1 });
});

test("o d20 contra a morte", () => {
  const m = { sucessos: 1, falhas: 1 };
  expect(rolarContraAMorte(10, m)).toEqual({ sucessos: 2, falhas: 1 });
  expect(rolarContraAMorte(9, m)).toEqual({ sucessos: 1, falhas: 2 });
  expect(rolarContraAMorte(1, m)).toEqual({ sucessos: 1, falhas: 3 });
  expect(rolarContraAMorte(20, m)).toBe("acorda");
  expect(resumoDaMorte(m)).toBe("Morte: 1 sucesso, 1 falha");
  expect(resumoDaMorte({ sucessos: 3, falhas: 2 })).toBe("Estável");
});

test("só algumas condições impedem de agir", () => {
  expect(oQueImpede(["envenenado", "derrubado"])).toBeUndefined();
  expect(oQueImpede(["envenenado", "atordoado"])!.nome).toBe("Atordoado");
});
