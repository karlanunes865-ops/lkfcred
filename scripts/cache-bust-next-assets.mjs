import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, relative } from "node:path";

const root = process.cwd();
const nextDir = join(root, ".next");
const chunksDir = join(nextDir, "static", "chunks");
const suffix = process.env.CRM_ASSET_VERSION || Date.now().toString(36);

function walk(dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(path, files);
    } else {
      files.push(path);
    }
  }
  return files;
}

if (!existsSync(chunksDir)) {
  process.exit(0);
}

const replacements = new Map();
for (const file of walk(chunksDir)) {
  if (extname(file) !== ".js") continue;

  const oldName = basename(file);
  const newName = oldName.replace(/\.js$/, `.${suffix}.js`);
  const newFile = join(dirname(file), newName);

  copyFileSync(file, newFile);
  replacements.set(oldName, newName);
}

const generatedFiles = walk(nextDir).filter((file) => {
  const stats = statSync(file);
  return stats.isFile() && /\.(js|json|html|txt|rsc|body|meta)$/.test(file);
});

for (const file of generatedFiles) {
  // O Windows/Next pode limpar artefatos temporarios entre a varredura e a leitura.
  // Arquivos que desapareceram nao fazem parte do pacote final e devem ser ignorados.
  if (!existsSync(file)) continue;
  let content = readFileSync(file, "utf8");
  let changed = false;

  for (const [oldName, newName] of replacements) {
    if (content.includes(oldName)) {
      content = content.split(oldName).join(newName);
      changed = true;
    }
  }

  if (changed) {
    writeFileSync(file, content);
  }
}

const manifestDir = join(nextDir, "cache-bust");
mkdirSync(manifestDir, { recursive: true });
writeFileSync(
  join(manifestDir, "asset-version.json"),
  JSON.stringify(
    {
      version: suffix,
      generatedAt: new Date().toISOString(),
      chunks: [...replacements.entries()].map(([from, to]) => ({ from, to })),
      root: relative(root, nextDir),
    },
    null,
    2,
  ),
);
