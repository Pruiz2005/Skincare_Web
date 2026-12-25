import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/** Impide que los archivos de una parte importen los de otra. Los tests de tests/ sí pueden cruzarlas. */
const frontera = (archivos, prohibido, message) => ({
  files: [`${archivos}/*.{ts,tsx,mts}`],
  rules: { "no-restricted-imports": ["error", { patterns: [{ group: prohibido, message }] }] },
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  { settings: { next: { rootDir: "apps/web/" }, react: { version: "19.3" } } },
  // Fronteras: la web y la API solo comparten el contrato (y la web, además, usa el motor).
  frontera("apps/web/**", ["@skincare/api", "@skincare/api/*", "**/api/src/**", "**/{contrato,motor}/src/**"], "La web habla con la API por HTTP; usa @skincare/contrato."),
  frontera("apps/api/**", ["@skincare/web", "@skincare/web/*", "@skincare/motor", "**/web/src/**", "**/{contrato,motor}/src/**", "react", "react/*", "next", "next/*"], "La API no conoce la web, el motor ni React; usa @skincare/contrato."),
  frontera("packages/contrato/**", ["@skincare/*", "**/{web,api,motor}/src/**", "react", "react/*", "next", "next/*", "@supabase/*", "hono", "hono/*"], "El contrato no depende de nada."),
  frontera("packages/motor/**", ["@skincare/web", "@skincare/api", "**/{web,api,contrato}/src/**", "react", "react/*", "next", "next/*", "@supabase/*", "hono", "hono/*"], "El motor es TypeScript puro y solo usa @skincare/contrato."),
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    "**/.next/**",
    "**/out/**",
    "**/build/**",
    "**/next-env.d.ts",
  ]),
]);

export default eslintConfig;
