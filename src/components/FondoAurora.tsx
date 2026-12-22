/** Fondo fijo de toda la web: manchas de color difuminadas que se mueven despacio. Solo decorativo. */
export function FondoAurora() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -top-[20%] -left-[10%] h-[60vmax] w-[60vmax] animate-aurora rounded-full bg-holo-rosa/30 blur-[100px]" />
      <div
        className="absolute top-[10%] -right-[15%] h-[55vmax] w-[55vmax] animate-aurora rounded-full bg-holo-cielo/30 blur-[100px]"
        style={{ animationDelay: "-7s" }}
      />
      <div
        className="absolute -bottom-[25%] left-[20%] h-[50vmax] w-[50vmax] animate-aurora rounded-full bg-holo-lila/30 blur-[110px]"
        style={{ animationDelay: "-14s" }}
      />
      <div
        className="absolute bottom-[5%] -left-[10%] h-[30vmax] w-[30vmax] animate-aurora rounded-full bg-holo-menta/25 blur-[90px]"
        style={{ animationDelay: "-3s" }}
      />
      {/* Rejilla fina que da un toque "tecnológico" y se desvanece hacia abajo. */}
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(rgb(124 58 237 / 0.06) 1px, transparent 1px), linear-gradient(90deg, rgb(124 58 237 / 0.06) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "linear-gradient(to bottom, black, transparent 70%)",
        }}
      />
    </div>
  );
}
