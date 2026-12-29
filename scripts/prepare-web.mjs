import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const webDir = resolve(root, "www");
const files = [
  "index.html",
  "styles.css",
  "app.js",
  "i18n.js",
  "manifest.webmanifest",
  "service-worker.js"
];

rmSync(webDir, { recursive: true, force: true });
mkdirSync(webDir, { recursive: true });

for (const file of files) {
  if (!existsSync(resolve(root, file))) {
    throw new Error(`Required web app file is missing: ${file}`);
  }
  cpSync(resolve(root, file), resolve(webDir, file));
}

if (existsSync(resolve(root, "assets"))) {
  cpSync(resolve(root, "assets"), resolve(webDir, "assets"), { recursive: true });
}

console.log("Prepared ACCESS PULSE web assets in ./www for Capacitor.");
