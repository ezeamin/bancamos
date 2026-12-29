// Builds docs/design/bancamos-propuesta.pdf with the locally installed Chrome. No dependencies.
//   node docs/design/src/build.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PHONES, pantallasHtml } from "./pantallas.mjs";
import { propuestaHtml } from "./propuesta.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "build");
const chrome = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const run = (...args) =>
  execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--virtual-time-budget=8000", ...args], { stdio: "ignore", timeout: 90_000 });

mkdirSync(out, { recursive: true });
const decks = JSON.parse(readFileSync(join(here, "../../../content/cartas.json"), "utf8"));

writeFileSync(join(out, "pantallas.html"), pantallasHtml());
run(`--window-size=${390 * PHONES},844`, "--force-device-scale-factor=2.5", `--screenshot=${join(out, "pantallas.png")}`, `file://${join(out, "pantallas.html")}`);

writeFileSync(join(out, "propuesta.html"), propuestaHtml(decks));
run("--no-pdf-header-footer", `--print-to-pdf=${join(here, "../bancamos-propuesta.pdf")}`, `file://${join(out, "propuesta.html")}`);
console.log("docs/design/bancamos-propuesta.pdf");
