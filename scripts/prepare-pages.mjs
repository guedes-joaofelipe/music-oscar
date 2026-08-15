/**
 * Copies deployable static assets into public/ for GitHub Pages.
 * Run from repo root: node scripts/prepare-pages.mjs
 */
import { cpSync, mkdirSync, rmSync, existsSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public");

if (existsSync(OUT)) {
  rmSync(OUT, { recursive: true, force: true });
}

mkdirSync(OUT, { recursive: true });

cpSync(join(ROOT, "index.html"), join(OUT, "index.html"));
cpSync(join(ROOT, "config.yaml"), join(OUT, "config.yaml"));
cpSync(join(ROOT, "src"), join(OUT, "src"), { recursive: true });
cpSync(join(ROOT, "data"), join(OUT, "data"), { recursive: true });
writeFileSync(join(OUT, ".nojekyll"), "\n");

console.log(`Prepared GitHub Pages site at ${OUT}`);
