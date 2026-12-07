import assert from "node:assert/strict";
import { once } from "node:events";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { body } from "express-validator";

const tempUploadsDir = mkdtempSync(path.join(tmpdir(), "appcenar-uploads-"));
process.env.UPLOADS_DIR = tempUploadsDir;
process.env.SESSION_STORE = "memory";
process.env.MAIL_MODE = "mock";

const { dbEnvironments, env, mailConfig } = await import("../src/config/env.js");
const { createResendClient } = await import("../src/config/mailer.js");
const { default: app } = await import("../src/app.js");
const { ensureUploadDirs } = await import("../src/middlewares/upload.js");
const { requireAuth, requireGuest, requireRole, getRoleHomePath } =
  await import("../src/middlewares/auth.js");
const { validateRequest } = await import("../src/middlewares/validate.js");
const { hashPassword, comparePassword } = await import(
  "../src/utils/password.js"
);
const { sendMail } = await import("../src/services/email.service.js");
const { publicPath } = await import("../src/utils/paths.js");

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

test("entornos development y qa apuntan a bases MongoDB distintas", () => {
  assert.ok(["development", "qa"].includes(env));
  assert.ok(dbEnvironments.development.uri.startsWith("mongodb"));
  assert.ok(dbEnvironments.qa.uri.startsWith("mongodb"));
  assert.notEqual(dbEnvironments.development.uri, dbEnvironments.qa.uri);
});

test("GET / renderiza el layout HBS base y existe style.css compilado", async () => {
  const cssFile = path.join(publicPath, "css", "style.css");
  assert.equal(existsSync(cssFile), true);
  assert.ok(readFileSync(cssFile, "utf8").length > 0);

  const response = await fetch(`${baseUrl}/`);
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") || "", /text\/html/);
  assert.match(html, /class="brand-mark"[\s\S]*>Dinner<\/span>/);
  assert.match(html, /\/css\/style\.css/);
  assert.match(html, /<footer/);
});

test("GET /ruta-inexistente responde 404 renderizado con HBS", async () => {
  const response = await fetch(`${baseUrl}/ruta-inexistente`);
  const html = await response.text();

  assert.equal(response.status, 404);
  assert.match(html, /Página no encontrada/);
});

test("ensureUploadDirs crea las carpetas requeridas para Multer", () => {
  const root = ensureUploadDirs();
  for (const folder of ["profiles", "commerces", "products", "commerce-types"]) {
    assert.equal(existsSync(path.join(root, folder)), true);
  }
});

test("middlewares de sesión y roles controlan el acceso", () => {
  assert.equal(getRoleHomePath("client"), "/client");
  assert.equal(getRoleHomePath("delivery"), "/delivery");
  assert.equal(getRoleHomePath("commerce"), "/commerce");
  assert.equal(getRoleHomePath("admin"), "/admin");

  let redirectedTo = null;
  requireAuth(
    { session: {} },
    {
      redirect(target) {
        redirectedTo = target;
      },
    },
    () => assert.fail("No debería continuar sin sesión"),
  );
  assert.equal(redirectedTo, "/auth/login");

  redirectedTo = null;
  requireGuest(
    { session: { user: { role: "commerce" } } },
    {
      redirect(target) {
        redirectedTo = target;
      },
    },
    () => assert.fail("No debería mostrar login a usuario autenticado"),
  );
  assert.equal(redirectedTo, "/commerce");

  let renderedStatus = null;
  let renderedView = null;
  requireRole("admin")(
    { session: { user: { role: "client" } } },
    {
      status(code) {
        renderedStatus = code;
        return this;
      },
      render(view) {
        renderedView = view;
      },
    },
    () => assert.fail("No debería permitir rol no autorizado"),
  );
  assert.equal(renderedStatus, 403);
  assert.equal(renderedView, "403");
});

test("express-validator + validateRequest captura errores de entrada", async () => {
  const req = { body: { email: "correo-invalido" } };
  const chain = body("email").isEmail().withMessage("Correo inválido");
  await chain.run(req);

  let nextCalled = false;
  validateRequest(req, {}, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.deepEqual(req.validationErrors, ["Correo inválido"]);
});

test("hashPassword/comparePassword y Resend SDK (eventia.com.do) funcionan correctamente", async () => {
  const hash = await hashPassword("P@ssw0rd!");
  assert.equal(await comparePassword("P@ssw0rd!", hash), true);
  assert.equal(await comparePassword("otra", hash), false);

  assert.equal(mailConfig.provider, "resend");
  assert.equal(mailConfig.domain, "eventia.com.do");
  assert.match(mailConfig.from, /@eventia\.com\.do/);

  const client = createResendClient("re_test_key");
  assert.equal(typeof client?.emails?.send, "function");

  const mockResult = await sendMail({
    to: "cliente@eventia.com.do",
    subject: "Prueba AppCenar",
    text: "Contenido de prueba",
  });
  assert.equal(mockResult.mocked, true);
  assert.match(mockResult.from, /@eventia\.com\.do/);

  const sdkResult = await sendMail({
    to: "cliente@eventia.com.do",
    subject: "Prueba Resend SDK",
    html: "<p>Hola</p>",
    client: {
      emails: {
        send: async () => ({ data: { id: "email_123" }, error: null }),
      },
    },
  });
  assert.equal(sdkResult.id, "email_123");

  await assert.rejects(
    () =>
      sendMail({
        to: "cliente@eventia.com.do",
        subject: "Error Resend SDK",
        html: "<p>Error</p>",
        client: {
          emails: {
            send: async () => ({
              data: null,
              error: { message: "Invalid key" },
            }),
          },
        },
      }),
    /Invalid key/,
  );
});
