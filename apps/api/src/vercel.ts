import { getRequestListener } from "@hono/node-server";
import { arrancarApp } from "./arranque.ts";
import { leerEntorno } from "./entorno.ts";

/** Entrada de la función de Vercel: un manejador (req, res) de Node. */
export default getRequestListener(arrancarApp(leerEntorno(process.env)).fetch);
