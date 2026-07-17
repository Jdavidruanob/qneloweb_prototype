// Post-build prerender: calls the SSR server to generate static index.html for GitHub Pages.
import { writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverEntry = path.resolve(__dirname, "../dist/server/server.js");

const { default: server } = await import(pathToFileURL(serverEntry).href);

const BASE = "/qneloweb_prototype/v1/";
const response = await server.fetch(
  new Request(`http://localhost${BASE}`),
  {},
  {}
);

if (!response.ok) {
  console.error(`Prerender failed: ${response.status} ${response.statusText}`);
  const body = await response.text();
  console.error(body.slice(0, 500));
  process.exit(1);
}

const html = await response.text();

const clientDir = path.resolve(__dirname, "../dist/client");
if (!existsSync(clientDir)) {
  await mkdir(clientDir, { recursive: true });
}

await writeFile(path.join(clientDir, "index.html"), html, "utf-8");
// 404.html redirect trick for SPA routing on GitHub Pages
await writeFile(path.join(clientDir, "404.html"), html, "utf-8");

console.log("Prerender complete → dist/client/index.html");
