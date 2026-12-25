/**
 * Recorta el fondo de algunas fotos de Open Beauty Facts (CC BY-SA 3.0, que
 * permite modificarlas citando la fuente, indicando el cambio y con la misma
 * licencia) siguiendo los contornos de contornos.json.
 *
 * Uso: node scripts/recortes/recortar.mjs <carpeta con las fotos originales, id.jpg>
 * Genera apps/web/public/recortes/<id>.webp, apps/web/src/data/recortes.ts y apps/web/assets/tarjeta/<id>.png (en
 * PNG porque la tarjeta que se ve al compartir no admite WebP). No descarga nada.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp"; // viene con Next.js

const ALTO_CONTORNO = 1000;
const ALTO_MAXIMO = 640;

const carpeta = process.argv[2];
if (!carpeta) throw new Error("Falta la carpeta con las fotos originales");
const raiz = path.resolve(import.meta.dirname, "../..");
const contornos = JSON.parse(await readFile(path.join(import.meta.dirname, "contornos.json"), "utf8"));

const recortes = {};
await mkdir(path.join(raiz, "apps/web/assets/tarjeta"), { recursive: true });
for (const [id, { contorno, luz = 1, giro = 0 }] of Object.entries(contornos).filter(([id]) => !id.startsWith("_"))) {
  const original = await sharp(path.join(carpeta, `${id}.jpg`)).rotate().toBuffer({ resolveWithObject: true });
  const { data, info } = await sharp(original.data)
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
  const girada = giro ? await sharp(recortada).rotate(giro, { background: "#0000" }).png().toBuffer() : recortada;
  const envase = await sharp(girada).trim().toBuffer({ resolveWithObject: true });
  // Las fotos pequeñas no se guardan a más tamaño del que tenían.
  const altoReal = Math.round((envase.info.height * original.info.height) / ALTO_CONTORNO);
  const final = await sharp(envase.data)
    .resize({ height: Math.min(ALTO_MAXIMO, altoReal), withoutEnlargement: true })
    .webp({ quality: 84 })
    .toFile(path.join(raiz, "apps/web/public/recortes", `${id}.webp`));
  await sharp(envase.data)
    .resize({ width: 220, height: 260, fit: "inside", withoutEnlargement: true })
    .png({ palette: true, quality: 85 })
    .toFile(path.join(raiz, "apps/web/assets/tarjeta", `${id}.png`));
  recortes[id] = { src: `/recortes/${id}.webp`, ancho: final.width, alto: final.height };
  console.log(id, `${final.width}x${final.height}`, `${Math.round(final.size / 1024)} KB`);
}

await writeFile(
  path.join(raiz, "apps/web/src/data/recortes.ts"),
  `// ARCHIVO GENERADO por scripts/recortes/recortar.mjs. No editar a mano.
// Fotos de Open Beauty Facts con el fondo recortado y, en algunas, la luz ajustada.
// Misma licencia que las originales: CC BY-SA 3.0 (ver apps/web/public/recortes/LICENCIA.md).
export interface Recorte {
  src: string;
  ancho: number;
  alto: number;
}

export const RECORTES: Readonly<Record<string, Recorte>> = ${JSON.stringify(recortes, null, 2)};
`,
);
