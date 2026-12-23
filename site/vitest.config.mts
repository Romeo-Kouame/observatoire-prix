import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Tests des fonctions pures de src/lib (calendrier, découpage des courbes, chiffres). Les
// composants sont vérifiés dans le navigateur, par le build et les scripts d'interaction.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["src/**/*.test.ts"], environment: "node" },
});
