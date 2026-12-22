/**
 * Marca que deja el test al terminar para que la rutina se presente una vez con
 * la animación del neceser. No guarda ninguna respuesta.
 */
const CLAVE = "skincare-app:revelar-rutina";

export function pedirRevelado(): void {
  try {
    window.sessionStorage.setItem(CLAVE, "1");
  } catch {
    // Sin almacenamiento, la rutina se ve sin animación.
  }
}

export function hayRevelado(): boolean {
  try {
    return (
      window.sessionStorage.getItem(CLAVE) === "1" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  } catch {
    return false;
  }
}

export function olvidarRevelado(): void {
  try {
    window.sessionStorage.removeItem(CLAVE);
  } catch {
    // Nada que olvidar.
  }
}
