/**
 * Arranca o Vitest a partir da pasta do projeto com a letra da unidade em maiúscula.
 *
 * No Windows, o terminal do VS Code pode abrir em "c:\…" (minúscula). O Node trata
 * "c:\…" e "C:\…" como módulos diferentes, o Vitest ficava carregado duas vezes e
 * nenhum teste arrancava ("Vitest failed to find the runner"). Noutros sistemas
 * isto não muda nada.
 *
 *   npm test            → vitest run
 *   npm run test:watch  → vitest
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path
  .resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
  .replace(/^[a-z]:/, (drive) => drive.toUpperCase());

const require = createRequire(path.join(root, "package.json"));
const cli = path.join(path.dirname(require.resolve("vitest/package.json")), "vitest.mjs");

const child = spawn(process.execPath, [cli, ...process.argv.slice(2)], { cwd: root, stdio: "inherit" });
child.on("exit", (code, signal) => process.exit(signal ? 1 : (code ?? 1)));
