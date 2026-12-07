import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const tempUploadsDir = mkdtempSync(path.join(tmpdir(), "dinner-home-uploads-"));
process.env.UPLOADS_DIR = tempUploadsDir;
process.env.SESSION_STORE = "memory";
process.env.MAIL_MODE = "mock";

const { connectDatabase, disconnectDatabase, mongoose } = await import(
  "../src/config/database.js"
);
const { default: app } = await import("../src/app.js");
const { default: models } = await import("../src/models/index.js");
const { seedDatabase } = await import("../src/services/seeder.service.js");

const { Category, Commerce, CommerceType, Product, Role, User } = models;
const testDbName = `dinner_home_test_${Date.now()}_${process.pid}`;
const testDbUri = `mongodb://127.0.0.1:27017/${testDbName}`;

let server;
let baseUrl;

before(async () => {
  await connectDatabase(testDbUri);
  await Promise.all([
    Role.createIndexes(),
    User.createIndexes(),
    CommerceType.createIndexes(),
    Commerce.createIndexes(),
    Category.createIndexes(),
    Product.createIndexes(),
  ]);

  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await disconnectDatabase();
  }
  rmSync(tempUploadsDir, { recursive: true, force: true });
});

test("GET / muestra estado vacío limpio cuando no hay comercios ni categorías en DB", async () => {
  const response = await fetch(`${baseUrl}/`);
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /Dinner · Inicio/);
  assert.match(html, /Aún no hay categorías registradas/);
  assert.match(html, /No hay comercios disponibles/);
  assert.doesNotMatch(html, /La Esquina Pizza/);
  assert.doesNotMatch(html, /Brasa Burger/);
  assert.doesNotMatch(html, /Verde y Fresco/);
});

test("GET / renderiza categorías, comercios y productos reales de MongoDB y filtra por búsqueda y tipo", async () => {
  await seedDatabase({ includeDemo: true });

  const response = await fetch(`${baseUrl}/`);
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /Pizzería/);
  assert.match(html, /Pizzería Roma/);
  assert.match(html, /Burger House RD/);
  assert.match(html, /Green Bowl Kitchen/);
  assert.match(html, /5 comercios activos/);
  assert.doesNotMatch(html, /La Esquina Pizza/);
  assert.doesNotMatch(html, /Brasa Burger/);
  assert.doesNotMatch(html, /Verde y Fresco/);
  assert.doesNotMatch(html, /AppCenar/);

  const pizzaType = await CommerceType.findOne({ name: "Pizzería" }).lean();
  assert.ok(pizzaType);

  const filteredByType = await fetch(`${baseUrl}/?type=${pizzaType._id}`);
  const typeHtml = await filteredByType.text();
  const typeSection = typeHtml.split('id="comercios"')[1] || "";
  assert.equal(filteredByType.status, 200);
  assert.match(typeSection, /Comercios de Pizzería/);
  assert.match(typeSection, /Pizzería Roma/);
  assert.doesNotMatch(typeSection, /Burger House RD/);

  const filteredBySearch = await fetch(`${baseUrl}/?q=Burger`);
  const searchHtml = await filteredBySearch.text();
  const searchSection = searchHtml.split('id="comercios"')[1] || "";
  assert.equal(filteredBySearch.status, 200);
  assert.match(searchSection, /Burger House RD/);
  assert.doesNotMatch(searchSection, /Pizzería Roma/);
});
