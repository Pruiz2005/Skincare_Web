/** Motor de reglas: perfil + catálogo → rutina. Funciones puras, sin red ni interfaz. */
export * from "./asistente/index.ts";
export { aplicarReglas } from "./aplicar-reglas.ts";
export { generarRutina } from "./generar-rutina.ts";
export { REGLAS } from "./reglas.ts";
export { redondear, seleccionarProductos } from "./seleccionar-productos.ts";
export * from "./regla.ts";
export * from "./rutina.ts";
