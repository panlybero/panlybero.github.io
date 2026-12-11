import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const entryFile = path.join(repoRoot, "src/lib/a2ui/catalogSchema.ts");

const outDir = path.join(repoRoot, ".astro");
fs.mkdirSync(outDir, { recursive: true });
const bundlePath = path.join(outDir, "catalogSchema.bundle.mjs");

await build({
  entryPoints: [entryFile],
  bundle: true,
  format: "esm",
  platform: "node",
  outfile: bundlePath,
  packages: "external",
});

const { buildMonographSchemaCatalog } = await import(`file://${bundlePath}`);
const catalog = buildMonographSchemaCatalog();
const jsonDoc = catalog.toJson();

const targets = [
  path.join(repoRoot, "src/lib/a2ui/monographCatalog.json"),
  path.resolve(repoRoot, "../portfolio-chat-backend/src/panosbot/a2ui/monograph_catalog.json"),
];

const serialized = JSON.stringify(jsonDoc, null, 2) + "\n";
for (const target of targets) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, serialized, "utf-8");
  console.log(`Exported A2UI catalog -> ${target} (${serialized.length} bytes)`);
}
