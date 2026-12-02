import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const tempUploadsDir = mkdtempSync(
  path.join(tmpdir(), "apicenar-addresses-uploads-"),
);
process.env.UPLOADS_DIR = tempUploadsDir;
process.env.MAIL_MODE = "mock";

const { connectDatabase, disconnectDatabase } = await import(
  "../src/config/database.js"
);
const { default: models } = await import("../src/models/index.js");
const { Address, Role, User } = models;
const { seedDatabase } = await import("../src/services/seeder.service.js");
const { USER_ROLES } = await import("../src/utils/constants.js");
const { signAccessToken } = await import("../src/utils/jwt.js");
const { default: app } = await import("../src/app.js");

let server;
let baseUrl;
let clientUser;
let otherClientUser;
let adminUser;
let clientToken;
let otherClientToken;
let adminToken;
let addressOwnedByOther;
const createdUserIds = [];
const createdAddressIds = [];

before(async () => {
  await connectDatabase();
  await seedDatabase();

  const [clientRole, adminRole] = await Promise.all([
    Role.findOne({ name: USER_ROLES.CLIENT }),
    Role.findOne({ name: USER_ROLES.ADMIN }),
  ]);
  const suffix = `${Date.now()}_${process.pid}`;
  [clientUser, otherClientUser, adminUser] = await User.create([
    {
      userName: `addr_client_${suffix}`,
      email: `addr_client_${suffix}@test.local`,
      password: "Password123!",
      roleId: clientRole._id,
      role: USER_ROLES.CLIENT,
      isActive: true,
    },
    {
      userName: `addr_other_${suffix}`,
      email: `addr_other_${suffix}@test.local`,
      password: "Password123!",
      roleId: clientRole._id,
      role: USER_ROLES.CLIENT,
      isActive: true,
    },
    {
      userName: `addr_admin_${suffix}`,
      email: `addr_admin_${suffix}@test.local`,
      password: "Password123!",
      roleId: adminRole._id,
      role: USER_ROLES.ADMIN,
      isActive: true,
    },
  ]);
  createdUserIds.push(clientUser._id, otherClientUser._id, adminUser._id);

  addressOwnedByOther = await Address.create({
    clientId: otherClientUser._id,
    label: "Other client's home",
    street: "1 Other Street",
    sector: "Other Sector",
    city: "Santo Domingo",
    reference: "Blue gate",
  });
  createdAddressIds.push(addressOwnedByOther._id);

  clientToken = signAccessToken({
    sub: String(clientUser._id),
    role: USER_ROLES.CLIENT,
  }).token;
  otherClientToken = signAccessToken({
    sub: String(otherClientUser._id),
    role: USER_ROLES.CLIENT,
  }).token;
  adminToken = signAccessToken({
    sub: String(adminUser._id),
    role: USER_ROLES.ADMIN,
  }).token;

  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (createdAddressIds.length) {
    await Address.deleteMany({ _id: { $in: createdAddressIds } });
  }
  if (createdUserIds.length) {
    await User.deleteMany({ _id: { $in: createdUserIds } });
  }
  if (server) {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDatabase();
  rmSync(tempUploadsDir, { recursive: true, force: true });
});

test("Addresses endpoints require JWT and the Client role", async () => {
  for (const endpoint of ["/api/addresses", "/api/addresses/invalid-id"]) {
    assert.equal((await fetch(`${baseUrl}${endpoint}`)).status, 401);
    assert.equal(
      (
        await fetch(`${baseUrl}${endpoint}`, {
          headers: { Authorization: `Bearer ${adminToken}` },
        })
      ).status,
      403,
    );
  }
});

test("Addresses support CRUD, validation, and strict client ownership", async () => {
  const headers = {
    Authorization: `Bearer ${clientToken}`,
    "Content-Type": "application/json",
  };
  const emptyList = await fetch(`${baseUrl}/api/addresses`, { headers });
  const emptyBody = await emptyList.json();
  assert.equal(emptyList.status, 200);
  assert.equal(emptyBody.pagination.total, 0);

  const missingFields = await fetch(`${baseUrl}/api/addresses`, {
    method: "POST",
    headers,
    body: JSON.stringify({ label: "Home" }),
  });
  assert.equal(missingFields.status, 400);

  const invalidId = await fetch(`${baseUrl}/api/addresses/not-an-id`, {
    headers,
  });
  assert.equal(invalidId.status, 400);

  const createRes = await fetch(`${baseUrl}/api/addresses`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      label: "  Home  ",
      street: "  27th Street #10 ",
      sector: " Mirador Norte ",
      city: "Santo Domingo",
      reference: "Apt 3B",
    }),
  });
  const created = await createRes.json();
  assert.equal(createRes.status, 201);
  assert.equal(created.label, "Home");
  assert.equal(created.clientId, String(clientUser._id));
  createdAddressIds.push(created.id);

  const listRes = await fetch(
    `${baseUrl}/api/addresses?page=1&pageSize=1`,
    { headers },
  );
  const listed = await listRes.json();
  assert.equal(listRes.status, 200);
  assert.equal(listed.pagination.total, 1);
  assert.equal(listed.items[0].id, created.id);

  const getRes = await fetch(`${baseUrl}/api/addresses/${created.id}`, {
    headers,
  });
  assert.equal(getRes.status, 200);
  assert.equal((await getRes.json()).id, created.id);

  const missingBody = await fetch(`${baseUrl}/api/addresses/${created.id}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ label: "Updated" }),
  });
  assert.equal(missingBody.status, 400);

  const updateRes = await fetch(`${baseUrl}/api/addresses/${created.id}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({
      label: "Work",
      street: "2 New Street",
      sector: "Naco",
      city: "Santo Domingo",
      reference: "Floor 4",
    }),
  });
  assert.equal(updateRes.status, 200);
  assert.equal((await updateRes.json()).label, "Work");

  for (const method of ["GET", "PUT", "DELETE"]) {
    const options = {
      method,
      headers,
      ...(method === "PUT"
        ? {
            body: JSON.stringify({
              label: "Hijacked",
              street: "Street",
              sector: "Sector",
              city: "City",
              reference: "Reference",
            }),
          }
        : {}),
    };
    const response = await fetch(
      `${baseUrl}/api/addresses/${addressOwnedByOther._id}`,
      options,
    );
    assert.equal(response.status, 404);
  }

  const deleteRes = await fetch(`${baseUrl}/api/addresses/${created.id}`, {
    method: "DELETE",
    headers,
  });
  assert.equal(deleteRes.status, 204);
  assert.equal(
    (
      await fetch(`${baseUrl}/api/addresses/${created.id}`, {
        headers,
      })
    ).status,
    404,
  );

  const otherListRes = await fetch(`${baseUrl}/api/addresses`, {
    headers: { Authorization: `Bearer ${otherClientToken}` },
  });
  const otherList = await otherListRes.json();
  assert.equal(otherListRes.status, 200);
  assert.equal(otherList.pagination.total, 1);
  assert.equal(otherList.items[0].id, String(addressOwnedByOther._id));
});

test("Swagger /api/docs.json includes Addresses routes", async () => {
  const response = await fetch(`${baseUrl}/api/docs.json`);
  const spec = await response.json();

  assert.equal(response.status, 200);
  assert.ok(spec.paths?.["/api/addresses"]?.get);
  assert.ok(spec.paths?.["/api/addresses"]?.post);
  assert.ok(spec.paths?.["/api/addresses/{id}"]?.get);
  assert.ok(spec.paths?.["/api/addresses/{id}"]?.put);
  assert.ok(spec.paths?.["/api/addresses/{id}"]?.delete);
});
