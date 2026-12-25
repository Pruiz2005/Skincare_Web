import { serve } from "@hono/node-server";
import { arrancarApp } from "./arranque.ts";
import { leerEntorno } from "./entorno.ts";

const entorno = leerEntorno(process.env);
serve({ fetch: arrancarApp(entorno).fetch, port: entorno.puerto, hostname: "localhost" }, ({ port }) =>
  console.log(`API en http://localhost:${port}`),
);
