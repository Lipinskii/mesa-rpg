import { readFileSync } from "node:fs";
import { defineConfig } from "vitest/config";

// O embaralhador de senhas é um arquivo .wasm. O Convex sabe abrir; o Vitest, não.
const abrirWasm = {
  name: "abrir-wasm",
  enforce: "pre" as const,
  load(id: string) {
    if (!id.endsWith(".wasm")) return;
    const base64 = readFileSync(id, "base64");
    return `export default new WebAssembly.Module(
      Uint8Array.from(atob("${base64}"), (letra) => letra.charCodeAt(0)));`;
  },
};

export default defineConfig({
  plugins: [abrirWasm],
  test: {
    environment: "edge-runtime",
    include: ["convex/**/*.test.ts"],
    server: { deps: { inline: ["convex-test", "password-hash-wasm"] } },
  },
});
