// Genera apps/web/src/data/productos.ts a partir de las listas de ingredientes (INCI) guardadas.
// Los ingredientes clave y "sin fragancia" se DETECTAN en el INCI, no se escriben a mano.
// Datos: fichas-obf.json (Open Beauty Facts, licencia ODbL; se descargan con
// descargar-fichas-obf.mjs) y fichas-web.json (copiadas literalmente de la web oficial
// de la marca, solo si Open Beauty Facts no tiene la ficha completa; sin foto).
// Uso: node scripts/catalogo/generar-catalogo.mjs apps/web/src/data/productos.ts [supabase/semilla/productos.sql]
// Con el segundo argumento también genera el SQL que carga el catálogo en Supabase.
import { readFileSync, writeFileSync } from "node:fs";

const fichas = JSON.parse(readFileSync(new URL("fichas-obf.json", import.meta.url), "utf8"));
const fichasWeb = JSON.parse(readFileSync(new URL("fichas-web.json", import.meta.url), "utf8"));
const HOY = "2026-12-21";

const PATRONES = {
  ceramidas: /ceramide/i,
  "acido-hialuronico": /hyaluron/i,
  urea: /(^|[\s,(])urea([\s,.)]|$)/i,
  escualano: /squalane/i,
  pantenol: /panthenol/i,
  centella: /centella|madecassoside|asiaticoside/i,
  niacinamida: /niacinamide/i,
  zinc: /zinc (pca|sulfate|gluconate)/i,
  "acido-salicilico": /salicylic acid|capryloyl salicylique|acide salicylique/i,
  "acido-azelaico": /azelaic/i,
  retinoide: /retinol|retinoate|retinyl|retinal/i,
  "vitamina-c": /ascorb/i,
  despigmentante: /mercaptonicotinoyl|phenylethyl resorcinol|tranexamic/i,
  glicerina: /glycerin|glycérine/i,
};
const FILTROS = /triazine|methoxydibenzoylmethane|octocrylene|titanium dioxide|triazone|benzotriazolyl|methoxycinnamate|hexyl benzoate|bis-benzotriazolyl/i;
// Perfume declarado, alérgenos de perfume o aceites esenciales (p. ej. «Rosa Damascena Flower Oil»).
const FRAGANCIA = /parfum|fragrance|linalool|limonene|citral\b|citronellol|geraniol|eugenol|coumarin|flower oil|leaf oil|peel oil/i;
// Ingredientes que solo cuentan como "clave" si el producto se vende por ellos.
const SOLO_SI_SE_DECLARA = new Set(["glicerina"]);

// Ingredientes presentes en el INCI solo como antioxidante/conservante o en cantidad mínima:
// no son el motivo de compra y no deben mostrarse como "clave".
const IGNORAR = {
  "bioderma-atoderm-ultra": ["vitamina-c"], // ascorbyl palmitate (antioxidante de la fórmula)
  "isdin-fotoultra-active-unify": ["vitamina-c"], // ascorbic acid / palmitate al final de la lista
  "the-ordinary-glicolico-7": ["urea"], // minoritario dentro del complejo hidratante
  "clinique-moisture-surge-100h": ["urea", "vitamina-c"], // hydroxyethyl urea (no es urea) y ascorbyl phosphate al final de la lista
};

// Fotos de Open Beauty Facts para productos cuyos ingredientes salen de la web de la marca.
// Solo fotos hechas por colaboradores: las de estudio que alguien haya subido allí son
// casi seguro de la marca, aunque la ficha diga que tienen licencia libre.
const FOTOS_OBF = {
  "cerave-gel-espumoso": ["3606000537750", "360/600/053/7750/front_en.20"],
  "cerave-control-imperfecciones": ["3337875784054", "333/787/578/4054/front_en.21"],
  "clinique-dramatically-different-gel": ["0020714222857", "002/071/422/2857/front_en.3"],
};
const imagenObf = (url, codigo) => ({
  url,
  fuenteUrl: `https://world.openbeautyfacts.org/product/${codigo}`,
  autoria: "Colaboradores de Open Beauty Facts",
  licencia: "CC BY-SA 3.0",
});

const T = ["seca", "normal", "mixta", "grasa", "sensible"];
// [codigo, id, marca, nombre, categoria, descripcion, tiposPiel, precio, canales, extras(ingredientes declarados a mano y verificados)]
// codigo: código de barras de la ficha de Open Beauty Facts, o "web" si los ingredientes
// salen de fichas-web.json (con la misma clave que el id).
const P = [
  // Desmaquillantes
  ["3600541358485", "garnier-micelar-todo-en-1", "Garnier", "Skin Active Agua Micelar Todo en 1", "desmaquillante", "Desmaquilla cara, ojos y labios sin aclarar. Muy económica.", T, 5, ["supermercado", "perfumeria"]],
  ["3401345935571", "bioderma-sensibio-h2o", "Bioderma", "Sensibio H2O Agua Micelar", "desmaquillante", "Agua micelar clásica para piel sensible, sin perfume.", T, 11, ["farmacia", "online"]],
  ["8480000469540", "deliplus-agua-micelar", "Deliplus (Mercadona)", "Agua Micelar", "desmaquillante", "Desmaquillante básico y muy barato de Mercadona.", ["seca", "normal", "mixta", "grasa"], 2, ["supermercado"]],
  ["3337872411595", "lrp-micelar-ultra", "La Roche-Posay", "Agua Micelar Ultra Pieles Sensibles", "desmaquillante", "Desmaquillante suave para pieles sensibles o reactivas.", T, 15, ["farmacia", "online"]],
  ["3600541744523", "garnier-micelar-aceite", "Garnier", "Skin Active Agua Micelar en Aceite", "desmaquillante", "Bifásica: retira maquillaje resistente al agua y de ojos.", ["seca", "normal", "mixta"], 6, ["supermercado", "perfumeria"]],
  // Limpiadores
  ["3337875597180", "cerave-limpiador-hidratante", "CeraVe", "Limpiador Hidratante", "limpiador", "Limpia sin resecar; textura crema que no hace espuma.", ["seca", "normal", "sensible"], 12.5, ["farmacia", "online"]],
  ["3337875795456", "cerave-sa-limpiador", "CeraVe", "SA Limpiador Anti-rugosidades", "limpiador", "Gel con ácido salicílico para poros, puntos negros y granitos.", ["grasa", "mixta", "normal"], 13.5, ["farmacia", "online"]],
  ["3401578653709", "bioderma-sebium-gel", "Bioderma", "Sébium Gel Moussant", "limpiador", "Gel espumoso que limpia el exceso de grasa.", ["grasa", "mixta"], 12, ["farmacia", "online"]],
  ["3401381507565", "bioderma-sensibio-gel", "Bioderma", "Sensibio Gel Moussant", "limpiador", "Gel limpiador muy suave para piel sensible.", ["sensible", "normal", "seca"], 11.5, ["farmacia", "online"]],
  ["3282770207712", "avene-cleanance-gel", "Avène", "Cleanance Gel Limpiador", "limpiador", "Gel limpiador para piel grasa con tendencia a granos.", ["grasa", "mixta"], 13, ["farmacia", "online"]],
  ["3337875398961", "lrp-effaclar-h-limpiador", "La Roche-Posay", "Effaclar H Crema Limpiadora", "limpiador", "Limpiador cremoso para piel resecada por tratamientos antiacné.", ["seca", "sensible", "mixta", "grasa"], 14, ["farmacia", "online"]],
  ["web", "korres-yogur-griego-limpiador", "KORRES", "Greek Yoghurt Limpiador Espumoso en Crema", "limpiador", "Crema con yogur que hace espuma y limpia sin tirantez.", ["seca", "normal", "mixta"], 24.9, ["perfumeria", "online"]],
  ["web", "fresh-soja-limpiador", "fresh", "Soy Face Cleanser", "limpiador", "Gel suave con soja que limpia y desmaquilla.", ["seca", "normal", "mixta", "grasa"], 40, ["perfumeria", "online"]],
  ["web", "inkey-salicilico-limpiador", "The INKEY List", "Salicylic Acid Cleanser", "limpiador", "Gel con ácido salicílico para poros, puntos negros y granitos.", ["grasa", "mixta", "normal"], 14, ["perfumeria", "online"]],
  ["web", "cerave-gel-espumoso", "CeraVe", "Gel Limpiador Espumoso", "limpiador", "Gel que hace espuma y quita la grasa sin resecar; sin perfume.", ["grasa", "mixta", "normal"], 11, ["farmacia", "online"]],
  ["web", "cerave-control-imperfecciones", "CeraVe", "Limpiador Control Imperfecciones", "limpiador", "Gel limpiador con ácido salicílico para granitos y puntos negros; sin perfume.", ["grasa", "mixta"], 13.5, ["farmacia", "online"]],
  ["web", "garnier-pure-active-gel-hidratante", "Garnier", "Pure Active Gel Limpiador Hidratante", "limpiador", "Gel limpiador barato de supermercado para piel grasa con granitos.", ["grasa", "mixta"], 8, ["supermercado", "perfumeria"]],
  ["3337875663076", "vichy-normaderm-gel", "Vichy", "Normaderm Gel Limpiador Purificante", "limpiador", "Gel limpiador con ácido salicílico para piel grasa con granitos.", ["grasa", "mixta"], 14, ["farmacia", "online"]],
  ["8480000468772", "deliplus-leche-limpiadora", "Deliplus (Mercadona)", "Leche Limpiadora", "limpiador", "Leche limpiadora con pantenol, económica, para piel seca o normal.", ["seca", "normal"], 2.5, ["supermercado"]],
  // Hidratantes
  ["3337875597470", "cerave-crema-hidratante", "CeraVe", "Crema Hidratante", "hidratante", "Crema rica con ceramidas para piel seca; vale para cara y cuerpo.", ["seca", "normal", "sensible"], 15, ["farmacia", "online"]],
  ["3337875597210", "cerave-locion-hidratante", "CeraVe", "Loción Hidratante", "hidratante", "Loción ligera con ceramidas que se absorbe rápido.", T, 12, ["farmacia", "online"]],
  ["3574661287201", "neutrogena-hydro-boost", "Neutrogena", "Hydro Boost Gel de Agua", "hidratante", "Gel fresco con ácido hialurónico, no deja sensación grasa.", ["grasa", "mixta", "normal"], 13, ["supermercado", "perfumeria"]],
  ["8480000502568", "deliplus-crema-hialuronico", "Deliplus (Mercadona)", "Crema Facial Hidrata Ácido Hialurónico y Aloe Vera", "hidratante", "Hidratante básica y económica de Mercadona.", ["normal", "mixta"], 4, ["supermercado"]],
  ["0769915190731", "the-ordinary-nmf", "The Ordinary", "Natural Moisturizing Factors + HA", "hidratante", "Hidratante sencilla con los componentes naturales que retienen agua en la piel.", ["normal", "seca", "mixta"], 7, ["perfumeria", "online"]],
  ["3337875588348", "lrp-toleriane-sensitive-rica", "La Roche-Posay", "Toleriane Sensitive Rica", "hidratante", "Crema calmante para piel sensible y seca, fórmula corta.", ["sensible", "seca"], 20, ["farmacia", "online"]],
  ["3701129804445", "bioderma-sensibio-defensive", "Bioderma", "Sensibio Defensive", "hidratante", "Crema ligera para piel sensible que se irrita con facilidad.", ["sensible", "normal", "seca"], 19, ["farmacia", "online"]],
  ["3701129812099", "bioderma-sensibio-ar", "Bioderma", "Sensibio AR+ Crema", "hidratante", "Crema para pieles con rojeces.", ["sensible", "normal", "mixta"], 22, ["farmacia", "online"]],
  ["3337875816847", "lrp-cicaplast-b5", "La Roche-Posay", "Cicaplast Bálsamo B5+", "hidratante", "Bálsamo reparador para piel muy seca, irritada o tirante.", ["seca", "sensible", "normal"], 10, ["farmacia", "online"]],
  ["3701129805329", "bioderma-atoderm-ultra", "Bioderma", "Atoderm Crema Ultra", "hidratante", "Crema nutritiva para piel muy seca, de cara y cuerpo.", ["seca", "sensible"], 17, ["farmacia", "online"]],
  ["8809686383559", "isntree-hialuronico-crema", "Isntree", "Hyaluronic Acid Moist Cream", "hidratante", "Crema coreana muy hidratante con varios tipos de ácido hialurónico.", ["seca", "normal", "mixta"], 20, ["perfumeria", "online"]],
  ["3337875583589", "lrp-hyalu-b5-crema", "La Roche-Posay", "Hyalu B5 Crema", "hidratante", "Crema antiarrugas con ácido hialurónico y pantenol.", ["normal", "seca", "mixta", "sensible"], 35, ["farmacia", "online"]],
  ["web", "clinique-dramatically-different-gel", "Clinique", "Dramatically Different Hidratante en Gel", "hidratante", "Gel ligero sin aceites que hidrata la piel mixta o grasa; sin perfume.", ["mixta", "grasa", "normal"], 47, ["perfumeria", "online"]],
  ["web", "clinique-moisture-surge-100h", "Clinique", "Moisture Surge Hidratante 100 horas", "hidratante", "Gel-crema muy hidratante con aloe; sin perfume.", T, 31, ["perfumeria", "online"]],
  // Sérums
  ["3337875543248", "vichy-mineral-89", "Vichy", "Minéral 89 Sérum", "serum", "Sérum hidratante con ácido hialurónico; muy sencillo.", T, 27, ["farmacia", "online"]],
  ["3600542433273", "garnier-vitamina-c", "Garnier", "Skin Active Sérum Vitamina C Antimanchas", "serum", "Sérum de vitamina C y niacinamida para manchas y luminosidad.", ["normal", "mixta", "grasa"], 13, ["supermercado", "perfumeria"]],
  ["8410412100076", "babaria-vitamina-c", "Babaria", "Sérum Vitamina C", "serum", "Sérum de vitamina C muy económico, marca española.", ["normal", "mixta", "grasa", "seca"], 6, ["supermercado", "perfumeria"]],
  ["3337875829007", "cerave-serum-retinol", "CeraVe", "Sérum Retinol Anti-marcas", "serum", "Retinol suave con ceramidas y niacinamida, buena opción para empezar.", T, 26, ["farmacia", "online"]],
  ["8480000468734", "deliplus-serum-retinol", "Deliplus (Mercadona)", "Sérum Facial Retinol Regen Skin", "serum", "Sérum con retinol y bakuchiol de Mercadona, muy económico.", ["normal", "seca", "mixta"], 7, ["supermercado"]],
  ["3337875821636", "vichy-liftactiv-retinol", "Vichy", "Liftactiv Retinol Specialist Sérum", "serum", "Sérum de noche con retinol para arrugas marcadas.", ["normal", "seca", "mixta"], 40, ["farmacia", "online"]],
  ["0769915190045", "the-ordinary-granactive-2", "The Ordinary", "Granactive Retinoid 2% Emulsion", "serum", "Retinoide suave en emulsión, económico.", T, 12, ["perfumeria", "online"]],
  // Tratamientos
  ["3337875863377", "lrp-effaclar-duo", "La Roche-Posay", "Effaclar Duo+", "tratamiento", "Crema antiimperfecciones con niacinamida y ácido salicílico.", ["grasa", "mixta", "normal"], 19, ["farmacia", "online"]],
  ["3337875920742", "lrp-effaclar-az", "La Roche-Posay", "Effaclar A.Z. Gel-Crema", "tratamiento", "Gel-crema con ácido azelaico y salicílico para granos y marcas rojas.", ["grasa", "mixta", "normal", "sensible"], 23, ["farmacia", "online"]],
  ["0769915190588", "the-ordinary-azelaico", "The Ordinary", "Azelaic Acid Suspension 10%", "tratamiento", "Crema de ácido azelaico al 10% para granos, rojeces y manchas.", T, 11, ["perfumeria", "online"]],
  ["web", "the-ordinary-niacinamida-10", "The Ordinary", "Niacinamide 10% + Zinc 1%", "tratamiento", "Sérum económico de niacinamida y zinc para granitos, brillos y poros.", ["grasa", "mixta", "normal"], 6, ["perfumeria", "online"]],
  ["web", "the-ordinary-salicilico-2", "The Ordinary", "Salicylic Acid 2% Anhydrous Solution", "tratamiento", "Sérum de ácido salicílico sin aclarado para poros obstruidos y puntos negros.", ["grasa", "mixta", "normal"], 8, ["perfumeria", "online"]],
  // Exfoliantes
  ["0769915190373", "the-ordinary-lactico-10", "The Ordinary", "Lactic Acid 10% + HA", "exfoliante", "Exfoliante suave de ácido láctico para alisar y dar luz.", ["normal", "seca", "mixta"], 9, ["perfumeria", "online"], ["aha"]],
  ["0769915190977", "the-ordinary-glicolico-7", "The Ordinary", "Glycolic Acid 7% Solución Tonificante", "exfoliante", "Tónico exfoliante de ácido glicólico; se aplica con algodón.", ["normal", "mixta", "grasa"], 12, ["perfumeria", "online"], ["aha"]],
  // Fotoprotectores
  ["8402001017926", "deliplus-solar-facial-50", "Deliplus (Mercadona)", "Crema Protección Solar Facial SPF 50+", "fotoprotector", "Protector facial muy económico de Mercadona.", ["normal", "mixta", "seca"], 6, ["supermercado"]],
  ["8470001710529", "isdin-fotoultra-active-unify", "ISDIN", "FotoUltra 100 Active Unify Fusion Fluid SPF 50+", "fotoprotector", "Protector fluido con activos antimanchas, pensado para melasma.", T, 33, ["farmacia", "online"]],
  ["3337875917407", "lrp-anthelios-uvmune-antimanchas", "La Roche-Posay", "Anthelios UVMune 400 Fluido Antimanchas SPF 50+", "fotoprotector", "Protector muy alto con un activo antimanchas, textura fluida.", T, 24, ["farmacia", "online"]],
  ["3401561197715", "bioderma-photoderm-aquafluide", "Bioderma", "Photoderm Aquafluide SPF 50+", "fotoprotector", "Fluido ligero con acabado seco, bueno para piel mixta o grasa.", ["grasa", "mixta", "normal", "sensible"], 18, ["farmacia", "online"]],
  ["8809598454354", "cosrx-aloe-sun", "COSRX", "Aloe Soothing Sun Cream SPF 50+", "fotoprotector", "Protector coreano en crema hidratante con aloe.", ["normal", "seca", "mixta"], 16, ["perfumeria", "online"]],
  ["8809913830450", "skin1004-sun-serum", "SKIN1004", "Madagascar Centella Hyalu-Cica Water-Fit Sun Serum SPF 50+", "fotoprotector", "Protector coreano muy ligero tipo sérum, sin perfume.", T, 18, ["perfumeria", "online"]],
];

const productos = [];
const informe = [];
/** INCI, foto y fuente de un producto, según venga de Open Beauty Facts o de la web de la marca. */
function fuenteDe(codigo, id) {
  if (codigo === "web") {
    const w = fichasWeb[id];
    if (!w || !w.ingredientes || !w.url?.startsWith("https://") || !/^\d{4}-\d{2}-\d{2}$/.test(w.comprobado ?? "")) {
      throw new Error(`Ficha web incompleta: ${id}`);
    }
    return {
      inci: w.ingredientes,
      // Las fotos de las marcas no tienen licencia libre.
      imagen: FOTOS_OBF[id]
        ? imagenObf(`https://images.openbeautyfacts.org/images/products/${FOTOS_OBF[id][1]}.400.jpg`, FOTOS_OBF[id][0])
        : null,
      fuenteIngredientes: { url: w.url, codigoBarras: w.codigoBarras ?? null, comprobado: w.comprobado },
    };
  }
  const f = fichas[codigo];
  if (!f || f.notFound) throw new Error(`Sin ficha OBF: ${codigo} ${id}`);
  const fuenteUrl = `https://world.openbeautyfacts.org/product/${codigo}`;
  return {
    inci: f.ingredients_text_es || f.ingredients_text_en || f.ingredients_text_fr || f.ingredients_text || "",
    imagen: f.image_front_url ? imagenObf(f.image_front_url, codigo) : null,
    fuenteIngredientes: { url: fuenteUrl, codigoBarras: codigo, comprobado: HOY },
  };
}

const usadasWeb = new Set();
for (const [codigo, id, marca, nombre, categoria, descripcion, tiposPiel, euros, canales, declarados = []] of P) {
  const fuente = fuenteDe(codigo, id);
  if (codigo === "web") usadasWeb.add(id);
  const inci = fuente.inci.replace(/\s+/g, " ");
  const ignorar = IGNORAR[id] ?? [];
  const detectados = Object.entries(PATRONES)
    .filter(([ing, re]) => re.test(inci) && !SOLO_SI_SE_DECLARA.has(ing) && !ignorar.includes(ing))
    .map(([ing]) => ing);
  if (categoria === "fotoprotector") {
    if (!FILTROS.test(inci)) throw new Error(`Fotoprotector sin filtros detectados: ${id}`);
    detectados.unshift("filtros-solares");
  }
  const clave = [...new Set([...detectados, ...declarados])];
  const sinFragancia = !FRAGANCIA.test(inci);
  informe.push(`${id.padEnd(36)} ${sinFragancia ? "sin perfume " : "con perfume "} ${clave.join(", ")}`);
  productos.push({
    id,
    marca,
    nombre,
    categoria,
    descripcion,
    tiposPiel,
    ingredientesClave: clave,
    sinFragancia,
    precio: { euros, tipo: "estimado", fecha: HOY },
    dondeComprar: canales,
    imagen: fuente.imagen,
    fuenteIngredientes: fuente.fuenteIngredientes,
  });
}
const sinUsar = Object.keys(fichasWeb).filter((k) => !k.startsWith("_") && !usadasWeb.has(k));
if (sinUsar.length > 0) throw new Error(`Fichas web sin producto: ${sinUsar.join(", ")}`);

const salida = `// ARCHIVO GENERADO por scripts/catalogo/generar-catalogo.mjs (${HOY}). No editar a mano.
// Ingredientes: fichas de Open Beauty Facts o, si no hay ficha completa, la web oficial
// de la marca (ver fuenteIngredientes). Los ingredientes clave y "sinFragancia" se
// detectaron automáticamente en la lista INCI. Los precios son ESTIMACIONES pendientes
// de comprobar. Imágenes: Open Beauty Facts, licencia CC BY-SA 3.0.
import type { Producto } from "@/lib/dominio/producto";

export const PRODUCTOS: readonly Producto[] = ${JSON.stringify(productos, null, 2)};
`;
writeFileSync(process.argv[2], salida);

// SQL para Supabase: inserta o actualiza los productos y añade su precio de hoy.
const texto = (v) => (v === null ? "null" : `'${String(v).replaceAll("'", "''")}'`);
const lista = (xs) => (xs.length === 0 ? "'{}'::text[]" : `array[${xs.map(texto).join(", ")}]`);
const COLUMNAS = [
  "id", "marca", "nombre", "categoria", "descripcion", "tipos_piel", "ingredientes_clave", "sin_fragancia",
  "donde_comprar", "imagen_url", "imagen_fuente_url", "imagen_autoria", "imagen_licencia",
  "fuente_ingredientes_url", "codigo_barras", "ingredientes_comprobados",
];
const filaSql = (p) =>
  `  (${[
    texto(p.id), texto(p.marca), texto(p.nombre), texto(p.categoria), texto(p.descripcion),
    lista(p.tiposPiel), lista(p.ingredientesClave), String(p.sinFragancia), lista(p.dondeComprar),
    texto(p.imagen?.url ?? null), texto(p.imagen?.fuenteUrl ?? null), texto(p.imagen?.autoria ?? null),
    texto(p.imagen?.licencia ?? null), texto(p.fuenteIngredientes.url), texto(p.fuenteIngredientes.codigoBarras),
    texto(p.fuenteIngredientes.comprobado),
  ].join(", ")})`;
const sql = `-- ARCHIVO GENERADO por scripts/catalogo/generar-catalogo.mjs (${HOY}). No editar a mano.
-- Carga los ${productos.length} productos del catálogo y su precio estimado.
--
-- Cómo usarlo: panel de Supabase → SQL Editor → New query → pegar este archivo
-- entero → Run. Antes hay que haber aplicado la migración de productos y precios.
-- Se puede ejecutar varias veces: actualiza los productos que ya existen y no
-- duplica precios.

begin;

insert into public.productos (${COLUMNAS.join(", ")})
values
${productos.map(filaSql).join(",\n")}
on conflict (id) do update set
${COLUMNAS.filter((c) => c !== "id").map((c) => `  ${c} = excluded.${c}`).join(",\n")},
  actualizado = now();

insert into public.precios (producto_id, euros, tipo, fecha)
values
${productos.map((p) => `  (${texto(p.id)}, ${p.precio.euros}, ${texto(p.precio.tipo)}, ${texto(p.precio.fecha)})`).join(",\n")}
on conflict (producto_id, fecha, tipo) do nothing;

commit;
`;
if (process.argv[3]) writeFileSync(process.argv[3], sql);
console.log(informe.join("\n"));
console.log(`\n${productos.length} productos`);
