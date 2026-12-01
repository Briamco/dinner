import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const tempUploadsDir = mkdtempSync(path.join(tmpdir(), "apicenar-admin-uploads-"));
process.env.UPLOADS_DIR = tempUploadsDir;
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
const { signAccessToken } = await import("../src/utils/jwt.js");
const { default: app } = await import("../src/app.js");

let server;
let baseUrl;
let adminToken = "";
let clientToken = "";
let defaultAdminUser;
let secondaryAdminUser;
let testClientUser;
let testDeliveryUser;
let testCommerceUser;
let testCommerce;
let testCommerceType;
let originalItbisValue = "18";

const createdAdminIds = [];
const createdCommerceTypeIds = [];

const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);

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
    cedula: "001-0000002-2",
    userName: `api_secadmin_${suffix}`,
    email: `api_secadmin_${suffix}@test.local`,
    password: "Password123!",
    roleId: adminRole._id,
    role: USER_ROLES.ADMIN,
    isActive: true,
    isDefaultAdmin: false,
  });
  createdAdminIds.push(secondaryAdminUser._id);

  testClientUser = await User.create({
    firstName: "Laura",
    lastName: "Client",
    userName: `api_client_${suffix}`,
    email: `api_client_${suffix}@test.local`,
    phone: "8095550201",
    password: "Password123!",
    roleId: clientRole._id,
    role: USER_ROLES.CLIENT,
    isActive: true,
  });

  testDeliveryUser = await User.create({
    firstName: "Carlos",
    lastName: "Delivery",
    userName: `api_delivery_${suffix}`,
    email: `api_delivery_${suffix}@test.local`,
    phone: "8095550202",
    password: "Password123!",
    roleId: deliveryRole._id,
    role: USER_ROLES.DELIVERY,
    isActive: true,
    isAvailable: true,
  });

  testCommerceType = await CommerceType.create({
    name: `ApiTipo_${suffix}`,
    description: "Tipo de prueba API",
    icon: "/uploads/commerce-types/api-test.png",
  });
  createdCommerceTypeIds.push(testCommerceType._id);

  testCommerceUser = await User.create({
    firstName: "Api",
    lastName: "Commerce",
    userName: `api_commerce_${suffix}`,
    email: `api_commerce_${suffix}@test.local`,
    phone: "8095550203",
    password: "Password123!",
    roleId: commerceRole._id,
    role: USER_ROLES.COMMERCE,
    isActive: true,
  });

  testCommerce = await Commerce.create({
    userId: testCommerceUser._id,
    commerceTypeId: testCommerceType._id,
    name: `Api Comercio ${suffix}`,
    description: "Desc",
    phone: "8095550203",
    openingTime: "09:00",
    closingTime: "21:00",
    logo: "/uploads/commerces/api-test.png",
  });

  adminToken = signAccessToken({
    sub: String(secondaryAdminUser._id),
    role: USER_ROLES.ADMIN,
    userName: secondaryAdminUser.userName,
  }).token;

  clientToken = signAccessToken({
    sub: String(testClientUser._id),
    role: USER_ROLES.CLIENT,
    userName: testClientUser.userName,
  }).token;

  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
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

test("Endpoints /api/admin y /api/configurations retornan 401 sin JWT y 403 con rol Client", async () => {
  const unauthRes = await fetch(`${baseUrl}/api/admin/dashboard`);
  assert.equal(unauthRes.status, 401);

  const clientAdminRes = await fetch(`${baseUrl}/api/admin/dashboard`, {
    headers: { Authorization: `Bearer ${clientToken}` },
  });
  assert.equal(clientAdminRes.status, 403);

  const clientConfigRes = await fetch(`${baseUrl}/api/configurations`, {
    headers: { Authorization: `Bearer ${clientToken}` },
  });
  assert.equal(clientConfigRes.status, 403);
});

test("GET /api/admin/dashboard retorna métricas con estructura esperada", async () => {
  const res = await fetch(`${baseUrl}/api/admin/dashboard`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.equal(typeof body.orders?.total, "number");
  assert.equal(typeof body.orders?.today, "number");
  assert.equal(typeof body.commerces?.active, "number");
  assert.equal(typeof body.commerces?.inactive, "number");
  assert.equal(typeof body.clients?.active, "number");
  assert.equal(typeof body.clients?.inactive, "number");
  assert.equal(typeof body.deliveries?.active, "number");
  assert.equal(typeof body.deliveries?.inactive, "number");
  assert.equal(typeof body.products?.total, "number");
});

test("GET /api/admin/users/* soportan paginación, búsqueda y filtros", async () => {
  const clientsRes = await fetch(
    `${baseUrl}/api/admin/users/clients?search=${encodeURIComponent(testClientUser.userName)}&isActive=true&page=1&pageSize=5`,
    { headers: { Authorization: `Bearer ${adminToken}` } },
  );
  const clientsBody = await clientsRes.json();
  assert.equal(clientsRes.status, 200);
  assert.equal(clientsBody.items.length, 1);
  assert.equal(clientsBody.items[0].userName, testClientUser.userName);
  assert.equal(clientsBody.items[0].ordersCount, 0);
  assert.equal(clientsBody.pagination.page, 1);

  const deliveriesRes = await fetch(
    `${baseUrl}/api/admin/users/deliveries?search=${encodeURIComponent(testDeliveryUser.userName)}`,
    { headers: { Authorization: `Bearer ${adminToken}` } },
  );
  const deliveriesBody = await deliveriesRes.json();
  assert.equal(deliveriesRes.status, 200);
  assert.equal(deliveriesBody.items.length, 1);
  assert.equal(deliveriesBody.items[0].deliveredOrdersCount, 0);

  const invalidDeliveryAvailRes = await fetch(
    `${baseUrl}/api/admin/users/deliveries?isAvailable=invalid`,
    { headers: { Authorization: `Bearer ${adminToken}` } },
  );
  assert.equal(invalidDeliveryAvailRes.status, 400);

  const commercesRes = await fetch(
    `${baseUrl}/api/admin/users/commerces?search=${encodeURIComponent(testCommerce.name)}&commerceTypeId=${testCommerceType._id}`,
    { headers: { Authorization: `Bearer ${adminToken}` } },
  );
  const commercesBody = await commercesRes.json();
  assert.equal(commercesRes.status, 200);
  assert.equal(commercesBody.items.length, 1);
  assert.equal(commercesBody.items[0].name, testCommerce.name);
  assert.equal(commercesBody.items[0].email, testCommerceUser.email);

  const adminsRes = await fetch(`${baseUrl}/api/admin/users/admins`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const adminsBody = await adminsRes.json();
  assert.equal(adminsRes.status, 200);
  assert.ok(adminsBody.items.some((a) => a.isDefaultAdmin === true));
  assert.ok(adminsBody.items.every((a) => a.password === undefined));
});

test("Admin CRUD y protección de self-edit, self-status y default admin", async () => {
  const suffix = Date.now();
  const invalidRes = await fetch(`${baseUrl}/api/admin/users/admins`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ firstName: "" }),
  });
  assert.equal(invalidRes.status, 400);

  const blankPassRes = await fetch(`${baseUrl}/api/admin/users/admins`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      firstName: "Blank",
      lastName: "Pass",
      userName: `api_blank_${suffix}`,
      email: `api_blank_${suffix}@test.local`,
      password: "      ",
      confirmPassword: "      ",
    }),
  });
  assert.equal(blankPassRes.status, 400);

  const createPayload = {
    firstName: "Juan",
    lastName: "Perez",
    cedula: "001-1111111-1",
    userName: `api_newadmin_${suffix}`,
    email: `api_newadmin_${suffix}@test.local`,
    phone: "8095559999",
    password: "Password123!",
    confirmPassword: "Password123!",
  };

  const createRes = await fetch(`${baseUrl}/api/admin/users/admins`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(createPayload),
  });
  const created = await createRes.json();
  assert.equal(createRes.status, 201);
  assert.equal(created.userName, createPayload.userName);
  assert.equal(created.password, undefined);
  createdAdminIds.push(created.id);

  const dupRes = await fetch(`${baseUrl}/api/admin/users/admins`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(createPayload),
  });
  assert.equal(dupRes.status, 409);

  const updateRes = await fetch(
    `${baseUrl}/api/admin/users/admins/${created.id}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        firstName: "JuanUpdated",
        lastName: "Perez",
        userName: createPayload.userName,
        email: createPayload.email,
      }),
    },
  );
  const updated = await updateRes.json();
  assert.equal(updateRes.status, 200);
  assert.equal(updated.firstName, "JuanUpdated");

  const statusRes = await fetch(
    `${baseUrl}/api/admin/users/${created.id}/status`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ isActive: false }),
    },
  );
  const statusBody = await statusRes.json();
  assert.equal(statusRes.status, 200);
  assert.equal(statusBody.isActive, false);

  const invalidStatusRes = await fetch(
    `${baseUrl}/api/admin/users/${created.id}/status`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ isActive: "yes" }),
    },
  );
  assert.equal(invalidStatusRes.status, 400);

  // Self edit / self status blocked with 403
  const selfEditRes = await fetch(
    `${baseUrl}/api/admin/users/admins/${secondaryAdminUser._id}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        firstName: "Self",
        lastName: "Admin",
        userName: secondaryAdminUser.userName,
        email: secondaryAdminUser.email,
      }),
    },
  );
  assert.equal(selfEditRes.status, 403);

  const selfStatusRes = await fetch(
    `${baseUrl}/api/admin/users/${secondaryAdminUser._id}/status`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ isActive: false }),
    },
  );
  assert.equal(selfStatusRes.status, 403);

  // Default admin protected with 403
  const defaultEditRes = await fetch(
    `${baseUrl}/api/admin/users/admins/${defaultAdminUser._id}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        firstName: "Hack",
        lastName: "Admin",
        userName: defaultAdminUser.userName,
        email: defaultAdminUser.email,
      }),
    },
  );
  assert.equal(defaultEditRes.status, 403);

  const defaultStatusRes = await fetch(
    `${baseUrl}/api/admin/users/${defaultAdminUser._id}/status`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ isActive: false }),
    },
  );
  assert.equal(defaultStatusRes.status, 403);

  const missingAdminRes = await fetch(
    `${baseUrl}/api/admin/users/admins/507f1f77bcf86cd799439011`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        firstName: "No",
        lastName: "One",
        userName: "no_one",
        email: "no_one@test.local",
      }),
    },
  );
  assert.equal(missingAdminRes.status, 404);
});

test("Configurations endpoints listan, obtienen y actualizan ITBIS con validación", async () => {
  const listRes = await fetch(`${baseUrl}/api/configurations?type=number`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const listBody = await listRes.json();
  assert.equal(listRes.status, 200);
  assert.ok(listBody.items.some((cfg) => cfg.key === "ITBIS"));

  const invalidTypeRes = await fetch(
    `${baseUrl}/api/configurations?type=invalid`,
    { headers: { Authorization: `Bearer ${adminToken}` } },
  );
  assert.equal(invalidTypeRes.status, 400);

  const getRes = await fetch(`${baseUrl}/api/configurations/ITBIS`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const getBody = await getRes.json();
  assert.equal(getRes.status, 200);
  assert.equal(getBody.key, "ITBIS");

  const notFoundRes = await fetch(`${baseUrl}/api/configurations/UNKNOWN_KEY`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(notFoundRes.status, 404);

  const invalidRes = await fetch(`${baseUrl}/api/configurations/ITBIS`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ key: "ITBIS", value: "150" }),
  });
  assert.equal(invalidRes.status, 400);

  const hexInvalidRes = await fetch(`${baseUrl}/api/configurations/ITBIS`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ key: "ITBIS", value: "0x10" }),
  });
  assert.equal(hexInvalidRes.status, 400);

  const updateRes = await fetch(`${baseUrl}/api/configurations/ITBIS`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ key: "ITBIS", value: "16.00" }),
  });
  const updateBody = await updateRes.json();
  assert.equal(updateRes.status, 200);
  assert.equal(updateBody.value, "16");
  assert.equal(updateBody.parsedValue, 16);
});

test("Commerce Types CRUD con Multer y borrado en cascada", async () => {
  const suffix = Date.now();

  const missingIconForm = new FormData();
  missingIconForm.append("name", `NoIcon_${suffix}`);
  const missingIconRes = await fetch(`${baseUrl}/api/admin/commerce-types`, {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}` },
    body: missingIconForm,
  });
  assert.equal(missingIconRes.status, 400);

  const createForm = new FormData();
  createForm.append("name", `ApiType_${suffix}`);
  createForm.append("description", "Descripción API");
  createForm.append(
    "icon",
    new Blob([TINY_PNG], { type: "image/png" }),
    "icon.png",
  );

  const createRes = await fetch(`${baseUrl}/api/admin/commerce-types`, {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}` },
    body: createForm,
  });
  const created = await createRes.json();
  assert.equal(createRes.status, 201);
  assert.equal(created.name, `ApiType_${suffix}`);
  assert.match(created.icon, /^\/uploads\/commerce-types\//);
  createdCommerceTypeIds.push(created.id);

  // Duplicate name -> 409
  const dupForm = new FormData();
  dupForm.append("name", `ApiType_${suffix}`);
  dupForm.append(
    "icon",
    new Blob([TINY_PNG], { type: "image/png" }),
    "icon.png",
  );
  const dupRes = await fetch(`${baseUrl}/api/admin/commerce-types`, {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}` },
    body: dupForm,
  });
  assert.equal(dupRes.status, 409);

  const getRes = await fetch(
    `${baseUrl}/api/admin/commerce-types/${created.id}`,
    { headers: { Authorization: `Bearer ${adminToken}` } },
  );
  assert.equal(getRes.status, 200);

  const invalidActiveForm = new FormData();
  invalidActiveForm.append("name", `ApiTypeUpdated_${suffix}`);
  invalidActiveForm.append("isActive", "0");
  const invalidActiveRes = await fetch(
    `${baseUrl}/api/admin/commerce-types/${created.id}`,
    {
      method: "PUT",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: invalidActiveForm,
    },
  );
  assert.equal(invalidActiveRes.status, 400);

  const updateForm = new FormData();
  updateForm.append("name", `ApiTypeUpdated_${suffix}`);
  updateForm.append("description", "Nueva descripción");
  updateForm.append("isActive", "false");
  const updateRes = await fetch(
    `${baseUrl}/api/admin/commerce-types/${created.id}`,
    {
      method: "PUT",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: updateForm,
    },
  );
  const updated = await updateRes.json();
  assert.equal(updateRes.status, 200);
  assert.equal(updated.name, `ApiTypeUpdated_${suffix}`);
  assert.equal(updated.isActive, false);

  // Associate a commerce and test cascade delete -> 204
  const roleCommerce = await Role.findOne({ name: USER_ROLES.COMMERCE });
  const tempOwner = await User.create({
    firstName: "Cascade",
    lastName: "Owner",
    userName: `cascade_owner_${suffix}`,
    email: `cascade_owner_${suffix}@test.local`,
    phone: "8095559876",
    password: "Password123!",
    roleId: roleCommerce._id,
    role: USER_ROLES.COMMERCE,
    isActive: true,
  });
  const tempCommerce = await Commerce.create({
    userId: tempOwner._id,
    commerceTypeId: created.id,
    name: `Cascade Commerce ${suffix}`,
    phone: "8095559876",
    openingTime: "08:00",
    closingTime: "20:00",
    logo: "/uploads/commerces/cascade.png",
  });

  const deleteRes = await fetch(
    `${baseUrl}/api/admin/commerce-types/${created.id}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    },
  );
  assert.equal(deleteRes.status, 204);
  assert.equal(await CommerceType.findById(created.id), null);
  assert.equal(await Commerce.findById(tempCommerce._id), null);
  assert.equal(await User.findById(tempOwner._id), null);
});

test("Swagger /api/docs.json incluye rutas de Admin Dashboard, Admin Users, Configurations y Commerce Types", async () => {
  const res = await fetch(`${baseUrl}/api/docs.json`);
  const spec = await res.json();

  assert.equal(res.status, 200);
  assert.ok(spec.paths?.["/api/admin/dashboard"]);
  assert.ok(spec.paths?.["/api/admin/users/admins"]);
  assert.ok(spec.paths?.["/api/configurations/{key}"]);
  assert.ok(spec.paths?.["/api/admin/commerce-types"]);
});
