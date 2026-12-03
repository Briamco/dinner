import assert from "node:assert/strict";
import { once } from "node:events";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { body } from "express-validator";

const tempUploadsDir = mkdtempSync(path.join(tmpdir(), "apicenar-uploads-"));
process.env.UPLOADS_DIR = tempUploadsDir;
process.env.MAIL_MODE = "mock";

const { dbEnvironments, env, mailConfig } = await import("../src/config/env.js");
const { createResendClient } = await import("../src/config/mailer.js");
const { default: app } = await import("../src/app.js");
const { ensureUploadDirs } = await import("../src/middlewares/upload.js");
const { authenticateJwt, authorizeRoles } = await import(
  "../src/middlewares/auth.js"
);
const { validateRequest } = await import("../src/middlewares/validate.js");
const { signAccessToken, verifyAccessToken } = await import(
  "../src/utils/jwt.js"
);
const { hashPassword, comparePassword } = await import(
  "../src/utils/password.js"
);
const { sendMail } = await import("../src/services/email.service.js");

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

test("GET /api/health responde 200 JSON", async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  const payload = await response.json();

  assert.equal(response.status, 200);
  assert.equal(payload.status, "ok");
  assert.equal(payload.service, "apicenar-api");
  assert.equal(payload.environment, env);
});

test("Swagger OpenAPI JSON y Swagger UI responden 200", async () => {
  const specRes = await fetch(`${baseUrl}/api/docs.json`);
  const spec = await specRes.json();

  assert.equal(specRes.status, 200);
  assert.equal(spec.openapi, "3.0.3");
  assert.ok(spec.components?.securitySchemes?.bearerAuth);
  assert.deepEqual(spec.security, [{ bearerAuth: [] }]);
  assert.ok(spec.paths?.["/api/health"]);
  assert.deepEqual(spec.paths["/api/health"].get.security, []);
  assert.deepEqual(spec.paths["/api/auth/login"].post.security, []);
  assert.deepEqual(spec.paths["/api/addresses"].get.security, [
    { bearerAuth: [] },
  ]);
  const commerceTypeQueryParams =
    spec.paths["/api/commerce-types"].get.parameters;
  assert.deepEqual(
    commerceTypeQueryParams.find(({ name }) => name === "sortBy").schema.enum,
    ["name", "createdAt", "updatedAt"],
  );
  const adminCommerceParams =
    spec.paths["/api/admin/users/commerces"].get.parameters;
  assert.equal(
    adminCommerceParams.find(({ name }) => name === "pageSize").schema.maximum,
    100,
  );
  assert.match(
    adminCommerceParams.find(({ name }) => name === "commerceTypeId").schema
      .pattern,
    /\{24\}/,
  );

  const uiRes = await fetch(`${baseUrl}/api-docs`);
  const uiHtml = await uiRes.text();
  assert.equal(uiRes.status, 200);
  assert.match(uiHtml, /Swagger UI/i);

  const legacyUiRes = await fetch(`${baseUrl}/api/docs/`);
  assert.equal(legacyUiRes.status, 200);
  assert.match(await legacyUiRes.text(), /Swagger UI/i);
});

test("List query validators reject undocumented sort fields and malformed filters", async () => {
  const clientToken = signAccessToken({
    sub: "000000000000000000000001",
    role: "Client",
  }).token;
  const adminToken = signAccessToken({
    sub: "000000000000000000000002",
    role: "Admin",
  }).token;

  const invalidCatalogSort = await fetch(
    `${baseUrl}/api/commerce-types?sortBy=unsupported`,
    { headers: { Authorization: `Bearer ${clientToken}` } },
  );
  assert.equal(invalidCatalogSort.status, 400);

  const invalidAdminSort = await fetch(
    `${baseUrl}/api/admin/users/clients?sortBy=name`,
    { headers: { Authorization: `Bearer ${adminToken}` } },
  );
  assert.equal(invalidAdminSort.status, 400);

  const invalidCommerceType = await fetch(
    `${baseUrl}/api/admin/users/commerces?commerceTypeId=invalid`,
    { headers: { Authorization: `Bearer ${adminToken}` } },
  );
  assert.equal(invalidCommerceType.status, 400);
});

test("GET /api/unknown-route responde 404 JSON", async () => {
  const response = await fetch(`${baseUrl}/api/unknown-route`);
  const payload = await response.json();

  assert.equal(response.status, 404);
  assert.deepEqual(payload, { message: "Resource not found" });
});

test("JWT signAccessToken / verifyAccessToken y middlewares auth/role funcionan", () => {
  const { token, expiresAt } = signAccessToken({
    sub: "user-123",
    role: "Client",
  });
  assert.ok(token);
  assert.ok(expiresAt);

  const decoded = verifyAccessToken(token);
  assert.equal(decoded.sub, "user-123");
  assert.equal(decoded.role, "Client");

  let nextError = null;
  authenticateJwt({ headers: {} }, {}, (err) => {
    nextError = err;
  });
  assert.equal(nextError?.statusCode, 401);

  const authedReq = { headers: { authorization: `Bearer ${token}` } };
  let authedNext = null;
  authenticateJwt(authedReq, {}, (err) => {
    authedNext = err;
  });
  assert.equal(authedNext, undefined);
  assert.equal(authedReq.user.role, "Client");

  let roleError = null;
  authorizeRoles("Admin")(authedReq, {}, (err) => {
    roleError = err;
  });
  assert.equal(roleError?.statusCode, 403);

  let allowedError = "not-called";
  authorizeRoles("Client")(authedReq, {}, (err) => {
    allowedError = err;
  });
  assert.equal(allowedError, undefined);
});

test("express-validator + validateRequest devuelve 400 JSON consistente", async () => {
  const req = { body: { email: "invalid-email" } };
  await body("email").isEmail().withMessage("Valid email is required").run(req);

  let statusCode = null;
  let jsonBody = null;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      jsonBody = payload;
      return this;
    },
  };

  validateRequest(req, res, () => {
    assert.fail("Should not call next when validation fails");
  });

  assert.equal(statusCode, 400);
  assert.equal(jsonBody.message, "Validation failed");
  assert.deepEqual(jsonBody.errors, [
    { field: "email", message: "Valid email is required" },
  ]);
});

test("ensureUploadDirs, bcryptjs y Resend SDK (eventia.com.do) funcionan correctamente", async () => {
  const root = ensureUploadDirs();
  for (const folder of ["profiles", "commerces", "products", "commerce-types"]) {
    assert.equal(existsSync(path.join(root, folder)), true);
  }

  assert.equal(mailConfig.provider, "resend");
  assert.equal(mailConfig.domain, "eventia.com.do");
  assert.match(mailConfig.from, /@eventia\.com\.do/);

  const client = createResendClient("re_test_key");
  assert.equal(typeof client?.emails?.send, "function");

  const hash = await hashPassword("P@ssw0rd!");
  assert.equal(await comparePassword("P@ssw0rd!", hash), true);

  const mockResult = await sendMail({
    to: "client@eventia.com.do",
    subject: "ApiCenar Test",
    text: "Test message",
  });
  assert.equal(mockResult.mocked, true);
  assert.match(mockResult.from, /@eventia\.com\.do/);

  const sdkResult = await sendMail({
    to: "client@eventia.com.do",
    subject: "Resend SDK Test",
    html: "<p>Hello</p>",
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
        to: "client@eventia.com.do",
        subject: "Resend SDK Error",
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
