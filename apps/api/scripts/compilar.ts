import { mkdir, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

/**
 * Empaqueta la API para Vercel con la Build Output API v3: una sola función que
 * atiende todas las rutas. https://vercel.com/docs/build-output-api
 */
const raiz = fileURLToPath(new URL("..", import.meta.url));
const salida = `${raiz}.vercel/output`;
const funcion = `${salida}/functions/api.func`;

await rm(salida, { recursive: true, force: true });
await mkdir(funcion, { recursive: true });

await build({
  absWorkingDir: raiz,
  entryPoints: ["src/vercel.ts"],
  outfile: `${funcion}/index.mjs`,
  bundle: true,
  platform: "node",
  target: "node24",
  format: "esm",
  logLevel: "info",
});

const escribirJson = (ruta: string, datos: unknown) => writeFile(ruta, `${JSON.stringify(datos, null, 2)}\n`);

await escribirJson(`${funcion}/.vc-config.json`, {
  runtime: "nodejs24.x",
  handler: "index.mjs",
  launcherType: "Nodejs",
  // Los ayudantes de Vercel leerían el cuerpo antes que Hono.
  shouldAddHelpers: false,
  maxDuration: 30,
});
await escribirJson(`${salida}/config.json`, { version: 3, routes: [{ src: "/.*", dest: "/api" }] });
