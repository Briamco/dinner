import express from "express";
import hbs from "hbs";
import path from "node:path";
import { getUploadsPath } from "./config/env.js";
import { createSessionMiddleware } from "./config/session.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.js";
import { localsMiddleware } from "./middlewares/locals.js";
import { ensureUploadDirs } from "./middlewares/upload.js";
import router from "./routes/index.routes.js";
import { registerHbsHelpers } from "./utils/hbsHelpers.js";
import { publicPath, viewsPath } from "./utils/paths.js";

const partialsPath = path.join(viewsPath, "partials");
await new Promise((resolve, reject) => {
  hbs.registerPartials(partialsPath, (error) =>
    error ? reject(error) : resolve(),
  );
});
registerHbsHelpers(hbs);
ensureUploadDirs();

const app = express();

app.disable("x-powered-by");
app.use(express.urlencoded({ extended: true, limit: "64kb" }));
app.use(express.json({ limit: "64kb" }));
app.use("/uploads", express.static(getUploadsPath()));
app.use(express.static(publicPath));
app.use(createSessionMiddleware());
app.use(localsMiddleware);

app.set("view engine", "hbs");
app.set("views", viewsPath);
app.set("view options", { layout: "layouts/layout" });

app.use(router);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
