/**
 * Recorta el fondo de algunas fotos de Open Beauty Facts (CC BY-SA 3.0, que
 * permite modificarlas citando la fuente, indicando el cambio y con la misma
 * licencia) siguiendo los contornos de contornos.json.
 *
 * Uso: node scripts/recortes/recortar.mjs <carpeta con las fotos originales, id.jpg>
 * Genera public/recortes/<id>.webp y src/data/recortes.ts. No descarga nada.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp"; // viene con Next.js

const ALTO_CONTORNO = 1000;
const ALTO_MAXIMO = 640;

const carpeta = process.argv[2];
if (!carpeta) throw new Error("Falta la carpeta con las fotos originales");
const raiz = path.resolve(import.meta.dirname, "../..");
const contornos = JSON.parse(await readFile(path.join(import.meta.dirname, "contornos.json"), "utf8"));

const recortes = {};
for (const [id, { contorno, luz = 1 }] of Object.entries(contornos).filter(([id]) => !id.startsWith("_"))) {
  const { data, info } = await sharp(path.join(carpeta, `${id}.jpg`))
    .rotate()
    .resize({ height: ALTO_CONTORNO })
    .modulate({ brightness: luz })
    .toBuffer({ resolveWithObject: true });
  // Un desenfoque mínimo de la máscara suaviza el borde.
  const mascara = await sharp(
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${info.width}" height="${info.height}"><path d="${contorno}"/></svg>`),
  )
    .blur(0.8)
    .png()
    .toBuffer();
  const recortada = await sharp(data).ensureAlpha().composite([{ input: mascara, blend: "dest-in" }]).png().toBuffer();
  const final = await sharp(recortada)
    .trim()
    .resize({ height: ALTO_MAXIMO, withoutEnlargement: true })
    .webp({ quality: 84 })
    .toFile(path.join(raiz, "public/recortes", `${id}.webp`));
  recortes[id] = { src: `/recortes/${id}.webp`, ancho: final.width, alto: final.height };
  console.log(id, `${final.width}x${final.height}`, `${Math.round(final.size / 1024)} KB`);
}

await writeFile(
  path.join(raiz, "src/data/recortes.ts"),
  `// ARCHIVO GENERADO por scripts/recortes/recortar.mjs. No editar a mano.
// Fotos de Open Beauty Facts con el fondo recortado y, en algunas, la luz ajustada.
// Misma licencia que las originales: CC BY-SA 3.0 (ver public/recortes/LICENCIA.md).
export interface Recorte {
  src: string;
  ancho: number;
  alto: number;
}

export const RECORTES: Readonly<Record<string, Recorte>> = ${JSON.stringify(recortes, null, 2)};
`,
);
