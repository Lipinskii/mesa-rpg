import { expect, test } from "vitest";
import { nomeDaPessoa } from "./users";

test("usa o nome do Google e tem reserva quando ele falta", () => {
  expect(nomeDaPessoa({ name: "Ana Souza", email: "ana@x.com" })).toBe("Ana Souza");
  expect(nomeDaPessoa({ name: "  ", email: "ana@x.com" })).toBe("ana");
  expect(nomeDaPessoa({})).toBe("Jogador");
});