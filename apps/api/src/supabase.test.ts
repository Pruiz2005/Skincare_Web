import { expect, it, vi } from "vitest";
import { leerCatalogo } from "./catalogo.ts";
import { crearCliente } from "./supabase.ts";

const CONFIG = { url: "https://prueba.supabase.co", clavePublica: "sb_publishable_x" };

it("abandona una lectura que no responde al llegar al tiempo máximo, sin reintentar", async () => {
  const colgada = vi.fn<typeof fetch>(
    (_, opciones) =>
      new Promise((_resolver, rechazar) => {
        opciones?.signal?.addEventListener("abort", () => rechazar(opciones.signal?.reason));
      }),
  );
  await expect(leerCatalogo(crearCliente(CONFIG, undefined, colgada, 20))).rejects.toThrow("No se pudo leer el catálogo");
  expect(colgada).toHaveBeenCalledTimes(1);
});
