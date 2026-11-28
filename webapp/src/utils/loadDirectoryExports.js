import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

function fallbackName(file) {
  return file
    .replace(/\.js$/, "")
    .replace(/[-.]([a-z])/g, (_match, letter) => letter.toUpperCase());
}

export async function loadDirectoryExports(indexUrl) {
  const directory = path.dirname(fileURLToPath(indexUrl));
  const files = readdirSync(directory)
    .filter((file) => file.endsWith(".js") && file !== "index.js")
    .sort();
  const exports = Object.create(null);

  for (const file of files) {
    const module = await import(pathToFileURL(path.join(directory, file)).href);
    const entries = Object.entries(module).filter(([name]) => name !== "default");
    if (module.default !== undefined) {
      entries.push([
        module.default?.modelName || module.default?.name || fallbackName(file),
        module.default,
      ]);
    }

    for (const [name, value] of entries) {
      if (Object.hasOwn(exports, name) && exports[name] !== value) {
        throw new Error(`Export duplicado "${name}" en ${directory}.`);
      }
      exports[name] = value;
    }
  }

  return Object.freeze(exports);
}
