import type { Producto } from "@skincare/contrato";
import { describe, expect, it } from "vitest";
import { buscarTiendas, webOficial } from "./enlaces-producto";

const producto = (url: string) => ({ marca: "La Marca", nombre: "Crema & más", fuenteIngredientes: { url } }) as Producto;

describe("enlaces de un producto", () => {
  it("solo hay web oficial si la fuente es la marca", () => {
    expect(webOficial(producto("https://www.cerave.es/crema"))).toBe("https://www.cerave.es/crema");
    expect(webOficial(producto("https://world.openbeautyfacts.org/product/1"))).toBeNull();
  });

  it("la búsqueda lleva solo el nombre del producto, bien escapado", () => {
    const url = new URL(buscarTiendas(producto("https://x.es")));
    expect([...url.searchParams]).toEqual([["q", "La Marca Crema & más comprar España"]]);
  });
});
