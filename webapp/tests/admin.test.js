import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const tempUploadsDir = mkdtempSync(path.join(tmpdir(), "appcenar-admin-uploads-"));
process.env.UPLOADS_DIR = tempUploadsDir;
process.env.SESSION_STORE = "memory";
process.env.MAIL_MODE = "mock";

const { connectDatabase, disconnectDatabase } = await import(
  "../src/config/database.js"
);
const { defaultAdminConfig } = await import("../src/config/env.js");
const { ensureUploadDirs } = await import("../src/middlewares/upload.js");
const { default: models } = await import("../src/models/index.js");
const {
  Commerce,
  CommerceType,
  Configuration,
  Role,
  User,
} = models;
const { seedDatabase } = await import("../src/services/seeder.service.js");
const { USER_ROLES } = await import("../src/utils/constants.js");
const { default: app } = await import("../src/app.js");

let server;
let baseUrl;
let adminCookie = "";
let defaultAdminUser;
let secondaryAdminUser;
let testClientUser;
let testDeliveryUser;
let testCommerceUser;
let testCommerce;
let testCommerceType;
const createdAdminIds = [];
const createdCommerceTypeIds = [];
let originalItbisValue = "18";

const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);

function extractCookie(response) {
  const setCookie = response.headers.get("set-cookie");
  if (!setCookie) return "";
  return setCookie.split(";")[0];
}

async function loginAs(identifier, password) {
  const response = await fetch(`${baseUrl}/auth/login`, {
    method: "POST",
    redirect: "manual",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ identifier, password }),
  });
  return extractCookie(response);
}

before(async () => {
  ensureUploadDirs();
  await connectDatabase();
  await seedDatabase();

  const itbisConfig = await Configuration.findOne({ key: "ITBIS" }).lean();
  if (itbisConfig) {
    originalItbisValue = itbisConfig.value;
  }

  const [adminRole, clientRole, deliveryRole, commerceRole] = await Promise.all([
    Role.findOne({ name: USER_ROLES.ADMIN }),
    Role.findOne({ name: USER_ROLES.CLIENT }),
    Role.findOne({ name: USER_ROLES.DELIVERY }),
    Role.findOne({ name: USER_ROLES.COMMERCE }),
  ]);

  defaultAdminUser = await User.findOne({
    userName: defaultAdminConfig.userName.toLowerCase(),
  });

  const suffix = Date.now();
  secondaryAdminUser = await User.create({
    firstName: "Sec",
    lastName: "Admin",
    cedula: "001-0000001-1",
    userName: `secadmin_${suffix}`,
    email: `secadmin_${suffix}@test.local`,
    password: "Password123!",
    roleId: adminRole._id,
    role: USER_ROLES.ADMIN,
    isActive: true,
    isDefaultAdmin: false,
  });
  createdAdminIds.push(secondaryAdminUser._id);

  testClientUser = await User.create({
    firstName: "Ana",
    lastName: "Cliente",
    userName: `client_${suffix}`,
    email: `client_${suffix}@test.local`,
    phone: "8095550101",
    password: "Password123!",
    roleId: clientRole._id,
    role: USER_ROLES.CLIENT,
    isActive: true,
  });

  testDeliveryUser = await User.create({
    firstName: "Luis",
    lastName: "Delivery",
    userName: `delivery_${suffix}`,
    email: `delivery_${suffix}@test.local`,
    phone: "8095550102",
    password: "Password123!",
    roleId: deliveryRole._id,
    role: USER_ROLES.DELIVERY,
    isActive: true,
    isAvailable: true,
  });

  testCommerceType = await CommerceType.create({
    name: `TipoTest_${suffix}`,
    description: "Tipo de prueba",
    icon: "/uploads/commerce-types/test.png",
  });
  createdCommerceTypeIds.push(testCommerceType._id);

  testCommerceUser = await User.create({
    firstName: "Comercio",
    lastName: "Test",
    userName: `commerce_${suffix}`,
    email: `commerce_${suffix}@test.local`,
    phone: "8095550103",
    password: "Password123!",
    roleId: commerceRole._id,
    role: USER_ROLES.COMMERCE,
    isActive: true,
  });

  testCommerce = await Commerce.create({
    userId: testCommerceUser._id,
    commerceTypeId: testCommerceType._id,
    name: `Comercio Test ${suffix}`,
    description: "Desc",
    phone: "8095550103",
    openingTime: "08:00",
    closingTime: "22:00",
    logo: "/uploads/commerces/test.png",
  });

  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  adminCookie = await loginAs(secondaryAdminUser.userName, "Password123!");
  assert.ok(adminCookie, "Debe iniciar sesión como administrador");
});

after(async () => {
  await Configuration.updateOne(
    { key: "ITBIS" },
    { $set: { value: originalItbisValue } },
  );
  if (testCommerce) await Commerce.deleteOne({ _id: testCommerce._id });
  if (testCommerceUser) await User.deleteOne({ _id: testCommerceUser._id });
  if (testClientUser) await User.deleteOne({ _id: testClientUser._id });
  if (testDeliveryUser) await User.deleteOne({ _id: testDeliveryUser._id });
  if (createdAdminIds.length) {
    await User.deleteMany({ _id: { $in: createdAdminIds } });
  }
  if (createdCommerceTypeIds.length) {
    await CommerceType.deleteMany({ _id: { $in: createdCommerceTypeIds } });
  }
  if (server) {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDatabase();
  rmSync(tempUploadsDir, { recursive: true, force: true });
});

test("Rutas /admin redirigen sin sesión y bloquean con 403 a otros roles", async () => {
  const anonRes = await fetch(`${baseUrl}/admin`, { redirect: "manual" });
  assert.equal(anonRes.status, 302);
  assert.equal(anonRes.headers.get("location"), "/auth/login");

  const clientCookie = await loginAs(testClientUser.userName, "Password123!");
  const forbiddenRes = await fetch(`${baseUrl}/admin`, {
    headers: { Cookie: clientCookie },
  });
  assert.equal(forbiddenRes.status, 403);
});

test("GET /admin renderiza el dashboard con indicadores", async () => {
  const res = await fetch(`${baseUrl}/admin`, {
    headers: { Cookie: adminCookie },
  });
  const html = await res.text();

  assert.equal(res.status, 200);
  assert.match(html, /Panel de Administración/);
  assert.match(html, /Pedidos totales/);
  assert.match(html, /Pedidos del día/);
  assert.match(html, /Productos creados/);
});

test("Listados de Clientes, Deliveries y Comercios permiten activar/inactivar", async () => {
  for (const route of ["/admin/clients", "/admin/deliveries", "/admin/commerces"]) {
    const res = await fetch(`${baseUrl}${route}`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(res.status, 200);
  }

  const toggleClient = await fetch(
    `${baseUrl}/admin/clients/${testClientUser._id}/toggle-status`,
    {
      method: "POST",
      redirect: "manual",
      headers: { Cookie: adminCookie },
    },
  );
  assert.equal(toggleClient.status, 302);
  const updatedClient = await User.findById(testClientUser._id).lean();
  assert.equal(updatedClient.isActive, false);

  const toggleDelivery = await fetch(
    `${baseUrl}/admin/deliveries/${testDeliveryUser._id}/toggle-status`,
    {
      method: "POST",
      redirect: "manual",
      headers: { Cookie: adminCookie },
    },
  );
  assert.equal(toggleDelivery.status, 302);
  const updatedDelivery = await User.findById(testDeliveryUser._id).lean();
  assert.equal(updatedDelivery.isActive, false);

  const toggleCommerce = await fetch(
    `${baseUrl}/admin/commerces/${testCommerceUser._id}/toggle-status`,
    {
      method: "POST",
      redirect: "manual",
      headers: { Cookie: adminCookie },
    },
  );
  assert.equal(toggleCommerce.status, 302);
  const updatedCommerceUser = await User.findById(testCommerceUser._id).lean();
  assert.equal(updatedCommerceUser.isActive, false);
});

test("Configuración ITBIS muestra valor actual y permite editarlo con validación", async () => {
  const viewRes = await fetch(`${baseUrl}/admin/configuration`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(viewRes.status, 200);

  const invalidRes = await fetch(`${baseUrl}/admin/configuration/edit`, {
    method: "POST",
    headers: {
      Cookie: adminCookie,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ value: "150" }),
  });
  assert.equal(invalidRes.status, 400);

  const validRes = await fetch(`${baseUrl}/admin/configuration/edit`, {
    method: "POST",
    redirect: "manual",
    headers: {
      Cookie: adminCookie,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ value: "16" }),
  });
  assert.equal(validRes.status, 302);
  const updated = await Configuration.findOne({ key: "ITBIS" }).lean();
  assert.equal(updated.value, "16");
});

test("Mantenimiento de Administradores: crear, editar, confirmar estado y proteger default/propio", async () => {
  const suffix = Date.now();
  const whitespacePassRes = await fetch(`${baseUrl}/admin/admins/create`, {
    method: "POST",
    headers: {
      Cookie: adminCookie,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      firstName: "Blank",
      lastName: "Pass",
      cedula: "001-1234567-0",
      userName: `blankpass_${suffix}`,
      email: `blankpass_${suffix}@test.local`,
      password: "      ",
      confirmPassword: "      ",
    }),
  });
  assert.equal(whitespacePassRes.status, 400);

  const createRes = await fetch(`${baseUrl}/admin/admins/create`, {
    method: "POST",
    redirect: "manual",
    headers: {
      Cookie: adminCookie,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      firstName: "Nuevo",
      lastName: "Admin",
      cedula: "001-1234567-8",
      userName: `newadmin_${suffix}`,
      email: `newadmin_${suffix}@test.local`,
      password: "Password123!",
      confirmPassword: "Password123!",
    }),
  });
  assert.equal(createRes.status, 302);

  const created = await User.findOne({ userName: `newadmin_${suffix}` });
  assert.ok(created);
  createdAdminIds.push(created._id);

  const editRes = await fetch(`${baseUrl}/admin/admins/${created._id}/edit`, {
    method: "POST",
    redirect: "manual",
    headers: {
      Cookie: adminCookie,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      firstName: "Editado",
      lastName: "Admin",
      cedula: "001-1234567-8",
      userName: `newadmin_${suffix}`,
      email: `newadmin_${suffix}@test.local`,
      password: "",
      confirmPassword: "",
    }),
  });
  assert.equal(editRes.status, 302);
  const afterEdit = await User.findById(created._id).lean();
  assert.equal(afterEdit.firstName, "Editado");

  const confirmRes = await fetch(
    `${baseUrl}/admin/admins/${created._id}/toggle-status`,
    { headers: { Cookie: adminCookie } },
  );
  assert.equal(confirmRes.status, 200);
  const confirmHtml = await confirmRes.text();
  assert.match(confirmHtml, /¿Está seguro que desea/);

  const toggleRes = await fetch(
    `${baseUrl}/admin/admins/${created._id}/toggle-status`,
    {
      method: "POST",
      redirect: "manual",
      headers: { Cookie: adminCookie },
    },
  );
  assert.equal(toggleRes.status, 302);
  const afterToggle = await User.findById(created._id).lean();
  assert.equal(afterToggle.isActive, false);

  // Protección del admin autenticado (no puede auto-inactivarse)
  const selfToggleRes = await fetch(
    `${baseUrl}/admin/admins/${secondaryAdminUser._id}/toggle-status`,
    {
      method: "POST",
      redirect: "manual",
      headers: { Cookie: adminCookie },
    },
  );
  assert.equal(selfToggleRes.status, 302);
  assert.equal(selfToggleRes.headers.get("location"), "/admin/admins");
  const selfAfter = await User.findById(secondaryAdminUser._id).lean();
  assert.equal(selfAfter.isActive, true);

  // Protección del admin por defecto (toggle-status y edit deben redirigir sin error 500)
  const defaultToggleRes = await fetch(
    `${baseUrl}/admin/admins/${defaultAdminUser._id}/toggle-status`,
    {
      method: "POST",
      redirect: "manual",
      headers: { Cookie: adminCookie },
    },
  );
  assert.equal(defaultToggleRes.status, 302);
  assert.equal(defaultToggleRes.headers.get("location"), "/admin/admins");
  const defaultAfter = await User.findById(defaultAdminUser._id).lean();
  assert.equal(defaultAfter.isActive, true);

  const defaultEditRes = await fetch(
    `${baseUrl}/admin/admins/${defaultAdminUser._id}/edit`,
    {
      method: "POST",
      redirect: "manual",
      headers: {
        Cookie: adminCookie,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        firstName: "",
        lastName: "Hack",
        cedula: "001-0000000-0",
        userName: defaultAdminUser.userName,
        email: defaultAdminUser.email,
      }),
    },
  );
  assert.equal(defaultEditRes.status, 302);
  assert.equal(defaultEditRes.headers.get("location"), "/admin/admins");
});

test("Mantenimiento de Tipos de Comercio: crear con ícono, editar y eliminar en cascada", async () => {
  const suffix = Date.now();
  const form = new FormData();
  form.append("name", `Comida Rápida ${suffix}`);
  form.append("description", "Hamburguesas y más");
  form.append(
    "icon",
    new Blob([TINY_PNG], { type: "image/png" }),
    "icono.png",
  );

  const createRes = await fetch(`${baseUrl}/admin/commerce-types/create`, {
    method: "POST",
    redirect: "manual",
    headers: { Cookie: adminCookie },
    body: form,
  });
  assert.equal(createRes.status, 302);

  const created = await CommerceType.findOne({
    name: `Comida Rápida ${suffix}`,
  });
  assert.ok(created);
  createdCommerceTypeIds.push(created._id);

  const editForm = new FormData();
  editForm.append("name", `Comida Editada ${suffix}`);
  editForm.append("description", "Descripción actualizada");
  const editRes = await fetch(
    `${baseUrl}/admin/commerce-types/${created._id}/edit`,
    {
      method: "POST",
      redirect: "manual",
      headers: { Cookie: adminCookie },
      body: editForm,
    },
  );
  assert.equal(editRes.status, 302);
  const afterEdit = await CommerceType.findById(created._id).lean();
  assert.equal(afterEdit.name, `Comida Editada ${suffix}`);

  const deleteConfirmRes = await fetch(
    `${baseUrl}/admin/commerce-types/${created._id}/delete`,
    { headers: { Cookie: adminCookie } },
  );
  assert.equal(deleteConfirmRes.status, 200);

  const deleteRes = await fetch(
    `${baseUrl}/admin/commerce-types/${created._id}/delete`,
    {
      method: "POST",
      redirect: "manual",
      headers: { Cookie: adminCookie },
    },
  );
  assert.equal(deleteRes.status, 302);
  const deleted = await CommerceType.findById(created._id).lean();
  assert.equal(deleted, null);
});
