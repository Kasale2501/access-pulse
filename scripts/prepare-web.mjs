import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
import { resolve } from "node:path";

const root = process.cwd();
const webDir = resolve(root, "www");
const files = [
  "index.html",
  "styles.css",
  "app.js",
  "matching.js",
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

// Bundle native Capacitor plugins only into the native web package. The public PWA
// continues loading the original app.js without native dependencies.
if (existsSync(resolve(root, "native-entry.js"))) {
  await build({
    entryPoints: [resolve(root, "native-entry.js")],
    bundle: true,
    platform: "browser",
    format: "iife",
    target: ["es2020"],
    outfile: resolve(webDir, "native-entry.js")
  });
  const htmlPath = resolve(webDir, "index.html");
  const html = readFileSync(htmlPath, "utf8");
  const nativeHtml = html.replace('<script src="app.js"></script>', '<script src="native-entry.js"></script>');
  if (nativeHtml === html) throw new Error("Could not switch native app entry point in index.html.");
  writeFileSync(htmlPath, nativeHtml);
  const workerPath = resolve(webDir, "service-worker.js");
  let worker = readFileSync(workerPath, "utf8");
  worker = worker.replace('const CACHE = "access-pulse-v27";', 'const CACHE = "access-pulse-native-v1";');
  worker = worker.replace('"./app.js",', '"./app.js",\n  "./native-entry.js",');
  writeFileSync(workerPath, worker);
}
console.log("Prepared ACCESS PULSE web assets in ./www for Capacitor.");
