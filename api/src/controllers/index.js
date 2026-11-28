import { loadDirectoryExports } from "../utils/loadDirectoryExports.js";

const controllers = await loadDirectoryExports(import.meta.url);

export default controllers;
