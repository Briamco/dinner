import { connectDatabase } from "./src/config/database.js";
import { env, port } from "./src/config/env.js";
import "./src/models/index.js";
import { seedDatabase } from "./src/services/seeder.service.js";
import app from "./src/app.js";

try {
  await connectDatabase();
  const includeDemo =
    (process.env.SEED_DEMO_DATA || "true").trim().toLowerCase() !== "false";
  await seedDatabase({ includeDemo });
  app.listen(port, () => {
    console.log(`ApiCenar [${env}] disponible en http://localhost:${port}`);
    console.log(`Swagger UI disponible en http://localhost:${port}/api-docs`);
  });
} catch (error) {
  console.error(
    `No se pudo iniciar ApiCenar [${env}]. Revise la conexión a MongoDB y las variables de entorno.`,
    error.message,
  );
  process.exitCode = 1;
}
