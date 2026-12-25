import { describe, expect, it } from "vitest";
import { validarConfig } from "./config";

describe("validarConfig", () => {
  it("acepta una URL https y una clave publicable", () => {
    expect(validarConfig("https://abc.supabase.co/", "sb_publishable_x")).toEqual({
      url: "https://abc.supabase.co",
      clavePublica: "sb_publishable_x",
    });
  });

  it("devuelve null si falta algún valor", () => {
    expect(validarConfig(undefined, "sb_publishable_x")).toBeNull();
    expect(validarConfig("https://abc.supabase.co", "")).toBeNull();
  });

  it("rechaza URLs no válidas o sin https", () => {
    expect(validarConfig("no-es-una-url", "k")).toBeNull();
    expect(validarConfig("http://abc.supabase.co", "k")).toBeNull();
  });

  it("rechaza una clave secreta", () => {
    expect(validarConfig("https://abc.supabase.co", "sb_secret_123")).toBeNull();
  });
});
