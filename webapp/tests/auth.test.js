import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const tempUploadsDir = mkdtempSync(path.join(tmpdir(), "appcenar-auth-uploads-"));
process.env.UPLOADS_DIR = tempUploadsDir;
process.env.SESSION_STORE = "memory";
process.env.MAIL_MODE = "mock";

const { default: app } = await import("../src/app.js");

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
  rmSync(tempUploadsDir, { recursive: true, force: true });
});

test("GET /auth/login renderiza formulario y opciones de registro y reset", async () => {
  const response = await fetch(`${baseUrl}/auth/login`);
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /Iniciar sesión/);
  assert.match(html, /href="\/auth\/register"/);
  assert.match(html, /href="\/auth\/register-commerce"/);
  assert.match(html, /href="\/auth\/forgot-password"/);
});

test("POST /auth/login vacío retorna 400 con errores de validación", async () => {
  const response = await fetch(`${baseUrl}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ identifier: "", password: "" }),
  });
  const html = await response.text();

  assert.equal(response.status, 400);
  assert.match(html, /El correo o usuario es requerido\./);
  assert.match(html, /La contraseña es requerida\./);
});

test("GET /auth/register renderiza formulario con roles Cliente y Delivery", async () => {
  const response = await fetch(`${baseUrl}/auth/register`);
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /Registro Cliente \/ Delivery/);
  assert.match(html, /value="Client"/);
  assert.match(html, /value="Delivery"/);
  assert.doesNotMatch(html, /value="Admin"/);
});

test("POST /auth/register con datos inválidos retorna 400 y preserva valores", async () => {
  const form = new FormData();
  form.set("firstName", "Engel");
  form.set("lastName", "Santos");
  form.set("phone", "8095551234");
  form.set("email", "no-es-correo");
  form.set("userName", "en");
  form.set("role", "Admin");
  form.set("password", "123");
  form.set("confirmPassword", "456");

  const response = await fetch(`${baseUrl}/auth/register`, {
    method: "POST",
    body: form,
  });
  const html = await response.text();

  assert.equal(response.status, 400);
  assert.match(html, /El correo no tiene un formato válido\./);
  assert.match(html, /El usuario debe tener al menos 3 caracteres\./);
  assert.match(html, /Debe seleccionar un rol válido \(Cliente o Delivery\)\./);
  assert.match(html, /La contraseña debe tener al menos 6 caracteres\./);
  assert.match(html, /Las contraseñas no coinciden\./);
  assert.match(html, /value="Engel"/);
});

test("GET /auth/forgot-password y POST vacío funcionan correctamente", async () => {
  const getRes = await fetch(`${baseUrl}/auth/forgot-password`);
  assert.equal(getRes.status, 200);

  const postRes = await fetch(`${baseUrl}/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ identifier: "" }),
  });
  const html = await postRes.text();
  assert.equal(postRes.status, 400);
  assert.match(html, /El correo o usuario es requerido\./);
});

test("POST /auth/logout redirige a /auth/login", async () => {
  const response = await fetch(`${baseUrl}/auth/logout`, {
    method: "POST",
    redirect: "manual",
  });

  assert.equal(response.status, 302);
  assert.equal(response.headers.get("location"), "/auth/login");
});

test("layout y navbar renderizan los menús específicos para cada rol", async () => {
  const renderWithUser = (user) =>
    new Promise((resolve, reject) => {
      app.render(
        "home/index",
        {
          title: "Test",
          currentPath: "/",
          currentUser: user,
          currentYear: 2026,
          environment: "development",
        },
        (err, html) => (err ? reject(err) : resolve(html)),
      );
    });

  const clientHtml = await renderWithUser({ role: "Client", userName: "cli" });
  assert.match(clientHtml, /href="\/client"/);
  assert.match(clientHtml, /href="\/client\/profile"/);
  assert.match(clientHtml, /href="\/client\/orders"/);
  assert.match(clientHtml, /href="\/client\/addresses"/);
  assert.match(clientHtml, /href="\/client\/favorites"/);
  assert.match(clientHtml, /Cerrar sesión \(cli\)/);

  const commerceHtml = await renderWithUser({
    role: "Commerce",
    userName: "com",
  });
  assert.match(commerceHtml, /href="\/commerce"/);
  assert.match(commerceHtml, /href="\/commerce\/profile"/);
  assert.match(commerceHtml, /href="\/commerce\/categories"/);
  assert.match(commerceHtml, /href="\/commerce\/products"/);

  const deliveryHtml = await renderWithUser({
    role: "Delivery",
    userName: "del",
  });
  assert.match(deliveryHtml, /href="\/delivery"/);
  assert.match(deliveryHtml, /href="\/delivery\/profile"/);

  const adminHtml = await renderWithUser({ role: "Admin", userName: "adm" });
  assert.match(adminHtml, /href="\/admin"/);
  assert.match(adminHtml, /href="\/admin\/clients"/);
  assert.match(adminHtml, /href="\/admin\/deliveries"/);
  assert.match(adminHtml, /href="\/admin\/commerces"/);
  assert.match(adminHtml, /href="\/admin\/configuration"/);
  assert.match(adminHtml, /href="\/admin\/commerce-types"/);
  assert.match(adminHtml, /href="\/admin\/admins"/);
});
