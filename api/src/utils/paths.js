import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export const projectRoot = resolve(__dirname, "..", "..");
export const srcRoot = join(projectRoot, "src");
export const publicPath = join(projectRoot, "public");
export const defaultUploadsPath = join(publicPath, "uploads");
