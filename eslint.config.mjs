import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * Impide que los archivos de una parte importen los de otra, por nombre de paquete o
 * por ruta relativa. Los tests de tests/ sí pueden cruzarlas.
 */
const frontera = (archivos, prohibido, message) => ({
  files: [`${archivos}/**/*.{ts,tsx,mts}`],
  rules: { "no-restricted-imports": ["error", { patterns: prohibido.map((regex) => ({ regex, message })) }] },
});
const PAQUETE = (nombres) => `^@skincare/(${nombres})(/|$)`;
const RUTA = (carpetas) => `\\.\\./(.*/)?(${carpetas})/`;
const LIBRERIA = (nombres) => `^(${nombres})(/|$)`;

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  { settings: { next: { rootDir: "apps/web/" }, react: { version: "19.3" } } },
  // Fronteras: la web y la API solo comparten el contrato (y la web, además, usa el motor).
  frontera("apps/web", [PAQUETE("api"), RUTA("api|contrato|motor")], "La web habla con la API por HTTP y usa @skincare/contrato y @skincare/motor."),
  frontera("apps/api", [PAQUETE("web|motor"), RUTA("web|contrato|motor"), LIBRERIA("react|next")], "La API no conoce la web, el motor ni React; usa @skincare/contrato."),
  frontera("packages/contrato", [PAQUETE(".*"), RUTA("web|api|motor"), LIBRERIA("react|next|hono|@supabase")], "El contrato no depende de nada."),
  frontera("packages/motor", [PAQUETE("web|api"), RUTA("web|api|contrato"), LIBRERIA("react|next|hono|@supabase")], "El motor es TypeScript puro y solo usa @skincare/contrato."),
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    "**/.next/**",
    "**/.vercel/**",
    "**/out/**",
    "**/build/**",
    "**/next-env.d.ts",
  ]),
]);

export default eslintConfig;
