// Arranca a la vez la API (http://localhost:4000) y la web (http://localhost:3000).
// Si una de las dos se cierra, se cierra la otra. Ctrl+C para las dos.
import { spawn } from "node:child_process";

const procesos = ["api", "web"].map((parte) =>
  spawn(`npm run dev -w @skincare/${parte}`, { stdio: "inherit", shell: true }),
);
for (const p of procesos) {
  p.on("exit", (codigo) => {
    for (const otro of procesos) if (otro !== p) otro.kill();
    process.exitCode ??= codigo ?? 0;
  });
}
