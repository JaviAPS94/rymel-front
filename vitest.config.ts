import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // `node` por omisión; los ficheros que montan componentes piden `jsdom`
    // con la anotación `@vitest-environment jsdom`.
    environment: "node",
    include: ["src/**/*.spec.{ts,tsx}"],
    // Testing Library limpia el DOM entre pruebas solo con `globals`.
    globals: true,
  },
});
