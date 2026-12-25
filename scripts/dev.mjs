// Arranca a la vez la API (http://localhost:4000) y la web (http://localhost:3000).
// Si una de las dos se cierra, se cierra la otra. Ctrl+C para las dos.
import { spawn, spawnSync } from "node:child_process";
import { connect } from "node:net";

const PARTES = [
  { nombre: "api", puerto: 4000 },
  { nombre: "web", puerto: 3000 },
];

const ocupado = (puerto) =>
  new Promise((resolver) => {
    const conexion = connect({ port: puerto, host: "localhost" });
    conexion.once("connect", () => {
      conexion.destroy();
      resolver(true);
    });
    conexion.once("error", () => resolver(false));
  });

const enUso = [];
for (const { puerto } of PARTES) if (await ocupado(puerto)) enUso.push(puerto);
if (enUso.length > 0) {
  console.error(`Ya hay algo funcionando en el puerto ${enUso.join(" y el ")}. Puede que la app ya esté arrancada:`);
  console.error("prueba a abrir http://localhost:3000, o cierra la otra terminal (Ctrl+C) y vuelve a intentarlo.");
  process.exit(1);
}

const procesos = PARTES.map(({ nombre }) => spawn(`npm run dev -w @skincare/${nombre}`, { stdio: "inherit", shell: true }));

/** En Windows, kill() solo cierra la consola intermedia y deja vivo el servidor: se cierra el árbol entero. */
function cerrar(p) {
  if (p.exitCode !== null || p.signalCode !== null) return;
  if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(p.pid), "/T", "/F"], { stdio: "ignore" });
  else p.kill();
}

for (const p of procesos) {
  p.on("exit", (codigo) => {
    process.exitCode ??= codigo ?? 0;
    for (const otro of procesos) if (otro !== p) cerrar(otro);
  });
}
