import { Router } from "express";
import { readdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { srcRoot } from "../utils/paths.js";

const router = Router();
const routesPath = path.join(srcRoot, "routes");
const routeFiles = readdirSync(routesPath)
  .filter((file) => file.endsWith(".routes.js") && file !== "index.routes.js")
  .sort();

for (const file of routeFiles) {
  const routeName = file.slice(0, -".routes.js".length);
  const routePath = routeName === "home" ? "/" : `/${routeName}`;
  const { default: route } = await import(
    pathToFileURL(path.join(routesPath, file)).href
  );
  router.use(routePath, route);
}

export default router;
