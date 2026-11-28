import { mongoose } from "../config/database.js";
import { loadDirectoryExports } from "../utils/loadDirectoryExports.js";

const loadedModels = await loadDirectoryExports(import.meta.url);

const models = Object.freeze({
  ...loadedModels,
  mongoose,
});

export { mongoose };
export default models;
