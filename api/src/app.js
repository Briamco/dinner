import cors from "cors";
import express from "express";
import swaggerUi from "swagger-ui-express";
import { corsOrigin, getUploadsPath } from "./config/env.js";
import swaggerSpec from "./config/swagger.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.js";
import { ensureUploadDirs } from "./middlewares/upload.js";
import router from "./routes/index.routes.js";

ensureUploadDirs();

const app = express();

app.disable("x-powered-by");
app.use(
  cors({
    origin:
      corsOrigin === "*"
        ? true
        : corsOrigin.split(",").map((origin) => origin.trim()),
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use("/uploads", express.static(getUploadsPath()));

app.get("/api/docs.json", (_req, res) => {
  res.json(swaggerSpec);
});
app.use(
  ["/api/docs", "/api-docs"],
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    explorer: true,
    swaggerOptions: {
      persistAuthorization: true,
    },
  }),
);

app.use("/api", router);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
