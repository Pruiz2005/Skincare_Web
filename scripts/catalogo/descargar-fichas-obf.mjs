// Descarga fichas de Open Beauty Facts y las añade a fichas-obf.json.
// Uso: node scripts/catalogo/descargar-fichas-obf.mjs <código de barras> [...]
// Solo guarda los campos que usa el generador. No toca las fichas que ya están
// guardadas (para no cambiar en silencio los ingredientes ya comprobados);
// para refrescar una, bórrala antes del archivo.
// Datos de Open Beauty Facts: licencia ODbL; imágenes: CC BY-SA 3.0.
import { readFileSync, writeFileSync } from "node:fs";

const ARCHIVO = new URL("fichas-obf.json", import.meta.url);
const CAMPOS = [
  "brands", "code", "countries_tags", "image_front_small_url", "image_front_url", "ingredients_text",
  "ingredients_text_en", "ingredients_text_es", "ingredients_text_fr", "last_modified_t", "product_name",
  "product_name_es", "quantity",
];
const PAUSA_MS = 1000; // Open Beauty Facts pide no hacer más de unas pocas peticiones por segundo.

const codigos = process.argv.slice(2);
if (codigos.length === 0 || codigos.some((c) => !/^\d{8,14}$/.test(c))) {
  console.error("Uso: node scripts/catalogo/descargar-fichas-obf.mjs <código de barras> [...]");
  process.exit(1);
}

const fichas = JSON.parse(readFileSync(ARCHIVO, "utf8"));
for (const codigo of codigos) {
  if (fichas[codigo]) {
    console.log(`${codigo}: ya estaba, no se toca`);
    continue;
  }
  const url = `https://world.openbeautyfacts.org/api/v2/product/${codigo}.json?fields=${CAMPOS.join(",")}`;
  const respuesta = await fetch(url, { headers: { "User-Agent": "skincare-app/0.1" } });
  if (!respuesta.ok) throw new Error(`${codigo}: HTTP ${respuesta.status}`);
  const datos = await respuesta.json();
  if (datos.status !== 1 || typeof datos.product !== "object" || datos.product === null) {
    console.log(`${codigo}: no existe en Open Beauty Facts`);
  } else {
    const ficha = {};
    for (const campo of CAMPOS) if (datos.product[campo] !== undefined) ficha[campo] = datos.product[campo];
    fichas[codigo] = ficha;
    console.log(`${codigo}: ${ficha.brands ?? "?"} · ${ficha.product_name ?? "?"}`);
  }
  await new Promise((r) => setTimeout(r, PAUSA_MS));
}

// Mismo formato que el archivo original (sangría de 1 espacio, fichas nuevas al final).
writeFileSync(ARCHIVO, `${JSON.stringify(fichas, null, 1)}\n`);
