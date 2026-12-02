import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const tempUploadsDir = mkdtempSync(
  path.join(tmpdir(), "apicenar-favorites-uploads-"),
);
process.env.UPLOADS_DIR = tempUploadsDir;
process.env.MAIL_MODE = "mock";

const { connectDatabase, disconnectDatabase } = await import(
  "../src/config/database.js"
);
const { default: models } = await import("../src/models/index.js");
const { Commerce, CommerceType, Favorite, Role, User } = models;
const { seedDatabase } = await import("../src/services/seeder.service.js");
const { USER_ROLES } = await import("../src/utils/constants.js");
const { signAccessToken } = await import("../src/utils/jwt.js");
const { default: app } = await import("../src/app.js");

let server;
let baseUrl;
let clientUser;
let otherClientUser;
let adminUser;
let commerceOwner;
let secondCommerceOwner;
let inactiveTypeOwner;
let inactiveOwner;
let clientToken;
let otherClientToken;
let adminToken;
let commerceToken;
let activeCommerce1;
let activeCommerce2;
let inactiveOwnerCommerce;
let inactiveTypeCommerce;
const createdUserIds = [];
const createdCommerceTypeIds = [];
const createdCommerceIds = [];

before(async () => {
  await connectDatabase();
  await seedDatabase();

  const [clientRole, adminRole, commerceRole] = await Promise.all([
    Role.findOne({ name: USER_ROLES.CLIENT }),
    Role.findOne({ name: USER_ROLES.ADMIN }),
    Role.findOne({ name: USER_ROLES.COMMERCE }),
  ]);
  const suffix = `${Date.now()}_${process.pid}`;
  [
    clientUser,
    otherClientUser,
    adminUser,
    commerceOwner,
    secondCommerceOwner,
    inactiveTypeOwner,
    inactiveOwner,
  ] = await User.create([
      {
        userName: `fav_client_${suffix}`,
        email: `fav_client_${suffix}@test.local`,
        password: "Password123!",
        roleId: clientRole._id,
        role: USER_ROLES.CLIENT,
        isActive: true,
      },
      {
        userName: `fav_other_${suffix}`,
        email: `fav_other_${suffix}@test.local`,
        password: "Password123!",
        roleId: clientRole._id,
        role: USER_ROLES.CLIENT,
        isActive: true,
      },
      {
        userName: `fav_admin_${suffix}`,
        email: `fav_admin_${suffix}@test.local`,
        password: "Password123!",
        roleId: adminRole._id,
        role: USER_ROLES.ADMIN,
        isActive: true,
      },
      {
        userName: `fav_owner_${suffix}`,
        email: `fav_owner_${suffix}@test.local`,
        password: "Password123!",
        roleId: commerceRole._id,
        role: USER_ROLES.COMMERCE,
        isActive: true,
      },
      {
        userName: `fav_owner_two_${suffix}`,
        email: `fav_owner_two_${suffix}@test.local`,
        password: "Password123!",
        roleId: commerceRole._id,
        role: USER_ROLES.COMMERCE,
        isActive: true,
      },
      {
        userName: `fav_owner_three_${suffix}`,
        email: `fav_owner_three_${suffix}@test.local`,
        password: "Password123!",
        roleId: commerceRole._id,
        role: USER_ROLES.COMMERCE,
        isActive: true,
      },
      {
        userName: `fav_inactive_${suffix}`,
        email: `fav_inactive_${suffix}@test.local`,
        password: "Password123!",
        roleId: commerceRole._id,
        role: USER_ROLES.COMMERCE,
        isActive: false,
      },
    ]);
  createdUserIds.push(
    clientUser._id,
    otherClientUser._id,
    adminUser._id,
    commerceOwner._id,
    secondCommerceOwner._id,
    inactiveTypeOwner._id,
    inactiveOwner._id,
  );

  const [activeType, inactiveType] = await CommerceType.create([
    {
      name: `FavActive_${suffix}`,
      description: "Active type",
      icon: "/uploads/commerce-types/active.png",
      isActive: true,
    },
    {
      name: `FavInactive_${suffix}`,
      description: "Inactive type",
      icon: "/uploads/commerce-types/inactive.png",
      isActive: false,
    },
  ]);
  createdCommerceTypeIds.push(activeType._id, inactiveType._id);

  [activeCommerce1, activeCommerce2, inactiveOwnerCommerce, inactiveTypeCommerce] =
    await Commerce.create([
      {
        userId: secondCommerceOwner._id,
        commerceTypeId: activeType._id,
        name: `Favorite Shop One ${suffix}`,
        description: "Fresh food",
        phone: "8095554101",
        openingTime: "08:00",
        closingTime: "22:00",
        logo: "/uploads/commerces/favorite-one.png",
      },
      {
        userId: commerceOwner._id,
        commerceTypeId: activeType._id,
        name: `Favorite Shop Two ${suffix}`,
        description: "Coffee",
        phone: "8095554102",
        openingTime: "07:00",
        closingTime: "20:00",
        logo: "/uploads/commerces/favorite-two.png",
      },
      {
        userId: inactiveOwner._id,
        commerceTypeId: activeType._id,
        name: `Favorite Inactive Owner ${suffix}`,
        phone: "8095554103",
        openingTime: "09:00",
        closingTime: "21:00",
        logo: "/uploads/commerces/favorite-inactive-owner.png",
      },
      {
        userId: inactiveTypeOwner._id,
        commerceTypeId: inactiveType._id,
        name: `Favorite Inactive Type ${suffix}`,
        phone: "8095554104",
        openingTime: "09:00",
        closingTime: "21:00",
        logo: "/uploads/commerces/favorite-inactive-type.png",
      },
    ]);
  createdCommerceIds.push(
    activeCommerce1._id,
    activeCommerce2._id,
    inactiveOwnerCommerce._id,
    inactiveTypeCommerce._id,
  );

  await Favorite.create({
    clientId: clientUser._id,
    commerceId: activeCommerce1._id,
  });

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
  commerceToken = signAccessToken({
    sub: String(commerceOwner._id),
    role: USER_ROLES.COMMERCE,
  }).token;

  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (createdUserIds.length) {
    await Favorite.deleteMany({ clientId: { $in: createdUserIds } });
  }
  if (createdCommerceIds.length) {
    await Favorite.deleteMany({ commerceId: { $in: createdCommerceIds } });
    await Commerce.deleteMany({ _id: { $in: createdCommerceIds } });
  }
  if (createdCommerceTypeIds.length) {
    await CommerceType.deleteMany({ _id: { $in: createdCommerceTypeIds } });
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

test("Favorites endpoints require JWT and the Client role", async () => {
  for (const endpoint of [
    "/api/favorites",
    `/api/favorites/${activeCommerce1._id}`,
  ]) {
    assert.equal((await fetch(`${baseUrl}${endpoint}`)).status, 401);
    for (const token of [adminToken, commerceToken]) {
      assert.equal(
        (
          await fetch(`${baseUrl}${endpoint}`, {
            headers: { Authorization: `Bearer ${token}` },
          })
        ).status,
        403,
      );
    }
  }
});

test("Favorites list is paginated, isolated, and includes commerce details", async () => {
  const headers = { Authorization: `Bearer ${clientToken}` };
  const firstPageRes = await fetch(
    `${baseUrl}/api/favorites?page=1&pageSize=1`,
    { headers },
  );
  const firstPage = await firstPageRes.json();
  assert.equal(firstPageRes.status, 200);
  assert.equal(firstPage.pagination.page, 1);
  assert.equal(firstPage.pagination.pageSize, 1);
  assert.equal(firstPage.pagination.total, 1);
  assert.equal(firstPage.items.length, 1);
  assert.equal(firstPage.items[0].commerceId, String(activeCommerce1._id));
  assert.equal(firstPage.items[0].commerce.id, String(activeCommerce1._id));
  assert.equal(firstPage.items[0].commerce.name, activeCommerce1.name);
  assert.equal(firstPage.items[0].commerce.commerceType.name.startsWith("FavActive_"), true);

  const otherRes = await fetch(`${baseUrl}/api/favorites`, {
    headers: { Authorization: `Bearer ${otherClientToken}` },
  });
  const otherBody = await otherRes.json();
  assert.equal(otherRes.status, 200);
  assert.equal(otherBody.pagination.total, 0);
  assert.deepEqual(otherBody.items, []);

  assert.equal(
    (
      await fetch(`${baseUrl}/api/favorites?page=0`, {
        headers,
      })
    ).status,
    400,
  );
});

test("Favorites can be created once and deleted by commerceId", async () => {
  const headers = {
    Authorization: `Bearer ${clientToken}`,
    "Content-Type": "application/json",
  };
  const invalid = await fetch(`${baseUrl}/api/favorites`, {
    method: "POST",
    headers,
    body: JSON.stringify({ commerceId: "invalid-id" }),
  });
  assert.equal(invalid.status, 400);

  const createdRes = await fetch(`${baseUrl}/api/favorites`, {
    method: "POST",
    headers,
    body: JSON.stringify({ commerceId: String(activeCommerce2._id) }),
  });
  const created = await createdRes.json();
  assert.equal(createdRes.status, 201);
  assert.equal(created.commerceId, String(activeCommerce2._id));
  assert.equal(created.commerce.name, activeCommerce2.name);

  const duplicate = await fetch(`${baseUrl}/api/favorites`, {
    method: "POST",
    headers,
    body: JSON.stringify({ commerceId: String(activeCommerce2._id) }),
  });
  assert.equal(duplicate.status, 409);

  const missing = await fetch(`${baseUrl}/api/favorites`, {
    method: "POST",
    headers,
    body: JSON.stringify({ commerceId: "507f1f77bcf86cd799439011" }),
  });
  assert.equal(missing.status, 404);

  for (const commerce of [inactiveOwnerCommerce, inactiveTypeCommerce]) {
    const inactive = await fetch(`${baseUrl}/api/favorites`, {
      method: "POST",
      headers,
      body: JSON.stringify({ commerceId: String(commerce._id) }),
    });
    assert.equal(inactive.status, 404);
  }

  const listRes = await fetch(`${baseUrl}/api/favorites?page=1&pageSize=1`, {
    headers,
  });
  const listBody = await listRes.json();
  assert.equal(listBody.pagination.total, 2);
  assert.equal(listBody.items.length, 1);
  const secondPageRes = await fetch(
    `${baseUrl}/api/favorites?page=2&pageSize=1`,
    { headers },
  );
  assert.equal((await secondPageRes.json()).items.length, 1);

  assert.equal(
    (
      await fetch(`${baseUrl}/api/favorites/not-an-id`, {
        method: "DELETE",
        headers,
      })
    ).status,
    400,
  );

  const deleteRes = await fetch(
    `${baseUrl}/api/favorites/${activeCommerce2._id}`,
    { method: "DELETE", headers },
  );
  assert.equal(deleteRes.status, 204);
  assert.equal(
    (
      await fetch(`${baseUrl}/api/favorites/${activeCommerce2._id}`, {
        method: "DELETE",
        headers,
      })
    ).status,
    404,
  );
});

test("Swagger /api/docs.json includes Favorites routes", async () => {
  const response = await fetch(`${baseUrl}/api/docs.json`);
  const spec = await response.json();

  assert.equal(response.status, 200);
  assert.ok(spec.paths?.["/api/favorites"]?.get);
  assert.ok(spec.paths?.["/api/favorites"]?.post);
  assert.ok(spec.paths?.["/api/favorites/{commerceId}"]?.delete);
});
