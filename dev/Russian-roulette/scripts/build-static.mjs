import { execFileSync } from "node:child_process";
import { cpSync, readFileSync, readdirSync, rmSync, copyFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const dist = new URL("packages/client/dist/", root);
const play = new URL("play/", root);
const base = "/dev/Russian-roulette/play/";
execFileSync(process.platform === "win32" ? "npm.cmd" : "npm", ["run", "build:pages"], {
  cwd: fileURLToPath(root),
  stdio: "inherit",
  env: { ...process.env, VITE_STATIC_SOLO_ONLY: "true", VITE_BASE_PATH: base }
});
const index = new URL("index.html", dist);
if (!readFileSync(index, "utf8").includes('src="' + base + 'assets/')) throw new Error("Incorrect static base path");
cpSync(dist, play, { recursive: true });
copyFileSync(index, new URL("../../share/russian-roulette/index.html", root));
// Prune obsolete Vite bundles without removing unrelated files in play/.
const built = new Set(readdirSync(new URL("assets/", dist)));
for (const name of readdirSync(new URL("assets/", play))) {
  if (/^(index|BarScene)-[\w-]+\.(js|css)$/.test(name) && !built.has(name)) rmSync(new URL("assets/" + name, play));
}
