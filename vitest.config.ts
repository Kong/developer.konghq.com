import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
import vue from "@vitejs/plugin-vue";
import svgLoader from "vite-svg-loader";

const sourceCodeDir = fileURLToPath(new URL("app/_assets", import.meta.url));

// Minimal standalone config for the Vue SFC unit tests in spec/vitest/*.test.mjs.
// The root vite.config.ts pulls in vite-plugin-ruby and exits without
// VITE_PORTAL_API_URL, so it cannot be reused here; the tests only need the
// Vue SFC compiler, the svg loader, and the same `~/`/`@/` aliases that
// vite-plugin-ruby maps to sourceCodeDir (config/vite.json), so a spec can
// import a real `app/_assets` entrypoint rather than restating its wiring.
//
// `include` is scoped to spec/vitest/ because every other *.test.js|mjs in the
// repo belongs to a different runner: the plain-JS specs at the top of spec/ run
// under `node --test`, tests/ holds the Playwright specs, and tools/ has its own
// suites. Without the scope, a bare `vitest run` collects all of them and fails.
export default defineConfig({
  plugins: [vue(), svgLoader()],
  resolve: {
    alias: {
      "~/": `${sourceCodeDir}/`,
      "@/": `${sourceCodeDir}/`,
    },
  },
  test: {
    environment: "jsdom",
    include: ["spec/vitest/**/*.test.mjs"],
  },
});
