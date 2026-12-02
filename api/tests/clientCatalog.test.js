import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const tempUploadsDir = mkdtempSync(
  path.join(tmpdir(), "apicenar-client-catalog-uploads-"),
);
process.env.UPLOADS_DIR = tempUploadsDir;
process.env.MAIL_MODE = "mock";

const { connectDatabase, disconnectDatabase } = await import(
  "../src/config/database.js"
);
const { ensureUploadDirs } = await import("../src/middlewares/upload.js");
const { default: models } = await import("../src/models/index.js");
const {
  Category,
  Commerce,
  CommerceType,
  Favorite,
  Product,
  Role,
  User,
} = models;
const { seedDatabase } = await import("../src/services/seeder.service.js");
const { USER_ROLES } = await import("../src/utils/constants.js");
const { signAccessToken } = await import("../src/utils/jwt.js");
const { default: app } = await import("../src/app.js");

let server;
let baseUrl;
let suffix;

let clientUser;
let otherClientUser;
let adminUser;
let commerceOwner1;
let commerceOwner2;
let inactiveCommerceOwner;
let commerceOwnerWithInactiveType;

let activeTypeA;
let activeTypeB;
let inactiveType;

let activeCommerce1;
let activeCommerce2;
let inactiveOwnerCommerce;
let inactiveTypeCommerce;

let clientToken = "";
let otherClientToken = "";
let adminToken = "";
let commerceToken = "";

const createdUserIds = [];
const createdCommerceTypeIds = [];
const createdCommerceIds = [];
const createdCategoryIds = [];
const createdProductIds = [];
const createdFavoriteIds = [];

before(async () => {
  ensureUploadDirs();
  await connectDatabase();
  await seedDatabase();

  const [adminRole, clientRole, commerceRole] = await Promise.all([
    Role.findOne({ name: USER_ROLES.ADMIN }),
    Role.findOne({ name: USER_ROLES.CLIENT }),
    Role.findOne({ name: USER_ROLES.COMMERCE }),
  ]);

  suffix = `${Date.now()}_${process.pid}`;

  [clientUser, otherClientUser, adminUser] = await User.create([
    {
      firstName: "Catalog",
      lastName: "Client",
      userName: `cat_client_${suffix}`,
      email: `cat_client_${suffix}@test.local`,
      phone: "8095551001",
      password: "Password123!",
      roleId: clientRole._id,
      role: USER_ROLES.CLIENT,
      isActive: true,
    },
    {
      firstName: "Other",
      lastName: "Client",
      userName: `cat_other_client_${suffix}`,
      email: `cat_other_client_${suffix}@test.local`,
      phone: "8095551002",
      password: "Password123!",
      roleId: clientRole._id,
      role: USER_ROLES.CLIENT,
      isActive: true,
    },
    {
      firstName: "Catalog",
      lastName: "Admin",
      userName: `cat_admin_${suffix}`,
      email: `cat_admin_${suffix}@test.local`,
      phone: "8095551003",
      password: "Password123!",
      roleId: adminRole._id,
      role: USER_ROLES.ADMIN,
      isActive: true,
    },
  ]);
  createdUserIds.push(clientUser._id, otherClientUser._id, adminUser._id);

  [
    commerceOwner1,
    commerceOwner2,
    inactiveCommerceOwner,
    commerceOwnerWithInactiveType,
  ] = await User.create([
    {
      firstName: "Owner",
      lastName: "One",
      userName: `cat_owner1_${suffix}`,
      email: `cat_owner1_${suffix}@test.local`,
      phone: "8095551011",
      password: "Password123!",
      roleId: commerceRole._id,
      role: USER_ROLES.COMMERCE,
      isActive: true,
    },
    {
      firstName: "Owner",
      lastName: "Two",
      userName: `cat_owner2_${suffix}`,
      email: `cat_owner2_${suffix}@test.local`,
      phone: "8095551012",
      password: "Password123!",
      roleId: commerceRole._id,
      role: USER_ROLES.COMMERCE,
      isActive: true,
    },
    {
      firstName: "Owner",
      lastName: "Inactive",
      userName: `cat_owner_inactive_${suffix}`,
      email: `cat_owner_inactive_${suffix}@test.local`,
      phone: "8095551013",
      password: "Password123!",
      roleId: commerceRole._id,
      role: USER_ROLES.COMMERCE,
      isActive: false,
    },
    {
      firstName: "Owner",
      lastName: "InactiveType",
      userName: `cat_owner_inacttype_${suffix}`,
      email: `cat_owner_inacttype_${suffix}@test.local`,
      phone: "8095551014",
      password: "Password123!",
      roleId: commerceRole._id,
      role: USER_ROLES.COMMERCE,
      isActive: true,
    },
  ]);
  createdUserIds.push(
    commerceOwner1._id,
    commerceOwner2._id,
    inactiveCommerceOwner._id,
    commerceOwnerWithInactiveType._id,
  );

  [activeTypeA, activeTypeB, inactiveType] = await CommerceType.create([
    {
      name: `CatAlpha_${suffix}`,
      description: "Alpha fast food",
      icon: "/uploads/commerce-types/alpha.png",
      isActive: true,
    },
    {
      name: `CatBeta_${suffix}`,
      description: "Beta drinks",
      icon: "/uploads/commerce-types/beta.png",
      isActive: true,
    },
    {
      name: `CatGammaInactive_${suffix}`,
      description: "Gamma inactive",
      icon: "/uploads/commerce-types/gamma.png",
      isActive: false,
    },
  ]);
  createdCommerceTypeIds.push(
    activeTypeA._id,
    activeTypeB._id,
    inactiveType._id,
  );

  [
    activeCommerce1,
    activeCommerce2,
    inactiveOwnerCommerce,
    inactiveTypeCommerce,
  ] = await Commerce.create([
    {
      userId: commerceOwner1._id,
      commerceTypeId: activeTypeA._id,
      name: `CatAlpha Bistro ${suffix}`,
      description: "Fresh meals",
      phone: "8095552001",
      openingTime: "08:00",
      closingTime: "22:00",
      logo: "/uploads/commerces/bistro.png",
    },
    {
      userId: commerceOwner2._id,
      commerceTypeId: activeTypeB._id,
      name: `CatBeta Cafe ${suffix}`,
      description: "Coffee and tea",
      phone: "8095552002",
      openingTime: "07:00",
      closingTime: "20:00",
      logo: "/uploads/commerces/cafe.png",
    },
    {
      userId: inactiveCommerceOwner._id,
      commerceTypeId: activeTypeA._id,
      name: `CatInactiveOwner Shop ${suffix}`,
      description: "Should not be visible",
      phone: "8095552003",
      openingTime: "09:00",
      closingTime: "21:00",
      logo: "/uploads/commerces/inactive-owner.png",
    },
    {
      userId: commerceOwnerWithInactiveType._id,
      commerceTypeId: inactiveType._id,
      name: `CatInactiveType Shop ${suffix}`,
      description: "Should not be visible",
      phone: "8095552004",
      openingTime: "09:00",
      closingTime: "21:00",
      logo: "/uploads/commerces/inactive-type.png",
    },
  ]);
  createdCommerceIds.push(
    activeCommerce1._id,
    activeCommerce2._id,
    inactiveOwnerCommerce._id,
    inactiveTypeCommerce._id,
  );

  const [fav1, favOther] = await Favorite.create([
    {
      clientId: clientUser._id,
      commerceId: activeCommerce1._id,
    },
    {
      clientId: otherClientUser._id,
      commerceId: activeCommerce2._id,
    },
  ]);
  createdFavoriteIds.push(fav1._id, favOther._id);

  const [catMain, catDesserts, catOnlyInactive] = await Category.create([
    {
      name: "Main Courses",
      description: "Hot main dishes",
      commerceId: activeCommerce1._id,
    },
    {
      name: "Desserts",
      description: "Sweet treats",
      commerceId: activeCommerce1._id,
    },
    {
      name: "Seasonal",
      description: "Unavailable seasonal items",
      commerceId: activeCommerce1._id,
    },
  ]);
  createdCategoryIds.push(catMain._id, catDesserts._id, catOnlyInactive._id);

  const products = await Product.create([
    {
      name: "Burger Deluxe",
      description: "Double beef burger",
      price: 450,
      image: "/uploads/products/burger.png",
      categoryId: catMain._id,
      commerceId: activeCommerce1._id,
      isActive: true,
    },
    {
      name: "Hidden Special",
      description: "Inactive main dish",
      price: 500,
      image: "/uploads/products/hidden.png",
      categoryId: catMain._id,
      commerceId: activeCommerce1._id,
      isActive: false,
    },
    {
      name: "Chocolate Cake",
      description: "Rich dark chocolate",
      price: 220,
      image: "/uploads/products/cake.png",
      categoryId: catDesserts._id,
      commerceId: activeCommerce1._id,
      isActive: true,
    },
    {
      name: "Winter Soup",
      description: "Inactive seasonal item",
      price: 180,
      image: "/uploads/products/soup.png",
      categoryId: catOnlyInactive._id,
      commerceId: activeCommerce1._id,
      isActive: false,
    },
  ]);
  createdProductIds.push(...products.map((product) => product._id));

  clientToken = signAccessToken({
    sub: String(clientUser._id),
    role: USER_ROLES.CLIENT,
    userName: clientUser.userName,
  }).token;

  otherClientToken = signAccessToken({
    sub: String(otherClientUser._id),
    role: USER_ROLES.CLIENT,
    userName: otherClientUser.userName,
  }).token;

  adminToken = signAccessToken({
    sub: String(adminUser._id),
    role: USER_ROLES.ADMIN,
    userName: adminUser.userName,
  }).token;

  commerceToken = signAccessToken({
    sub: String(commerceOwner1._id),
    role: USER_ROLES.COMMERCE,
    userName: commerceOwner1.userName,
  }).token;

  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (createdFavoriteIds.length) {
    await Favorite.deleteMany({ _id: { $in: createdFavoriteIds } });
  }
  if (createdProductIds.length) {
    await Product.deleteMany({ _id: { $in: createdProductIds } });
  }
  if (createdCategoryIds.length) {
    await Category.deleteMany({ _id: { $in: createdCategoryIds } });
  }
  if (createdCommerceIds.length) {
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

test("Client catalog endpoints require JWT (401) and Client role (403)", async () => {
  const endpoints = [
    "/api/commerce-types",
    "/api/commerce",
    `/api/commerce/${activeCommerce1._id}/catalog`,
  ];

  for (const endpoint of endpoints) {
    const unauthRes = await fetch(`${baseUrl}${endpoint}`);
    assert.equal(unauthRes.status, 401);

    const adminRes = await fetch(`${baseUrl}${endpoint}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminRes.status, 403);

    const commerceRes = await fetch(`${baseUrl}${endpoint}`, {
      headers: { Authorization: `Bearer ${commerceToken}` },
    });
    assert.equal(commerceRes.status, 403);
  }
});

test("GET /api/commerce-types returns paginated active commerce types with search and sorting", async () => {
  const res = await fetch(
    `${baseUrl}/api/commerce-types?search=${encodeURIComponent(suffix)}&page=1&pageSize=1&sortBy=name&sortDirection=desc`,
    { headers: { Authorization: `Bearer ${clientToken}` } },
  );
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.equal(body.pagination.page, 1);
  assert.equal(body.pagination.pageSize, 1);
  assert.equal(body.pagination.total, 2);
  assert.equal(body.pagination.totalPages, 2);
  assert.equal(body.items.length, 1);
  assert.equal(body.items[0].name, activeTypeB.name);
  assert.equal(body.items[0].icon, activeTypeB.icon);
  assert.equal(body.items[0].isActive, true);

  const page2Res = await fetch(
    `${baseUrl}/api/commerce-types?search=${encodeURIComponent(suffix)}&page=2&pageSize=1&sortBy=name&sortDirection=desc`,
    { headers: { Authorization: `Bearer ${clientToken}` } },
  );
  const page2Body = await page2Res.json();
  assert.equal(page2Res.status, 200);
  assert.equal(page2Body.items.length, 1);
  assert.equal(page2Body.items[0].name, activeTypeA.name);

  const invalidRes = await fetch(
    `${baseUrl}/api/commerce-types?page=0&sortDirection=invalid`,
    { headers: { Authorization: `Bearer ${clientToken}` } },
  );
  assert.equal(invalidRes.status, 400);
});

test("GET /api/commerce returns active commerces, filters by type/search, and computes isFavorite per client", async () => {
  const allRes = await fetch(
    `${baseUrl}/api/commerce?search=${encodeURIComponent(suffix)}&sortBy=name&sortDirection=asc`,
    { headers: { Authorization: `Bearer ${clientToken}` } },
  );
  const allBody = await allRes.json();

  assert.equal(allRes.status, 200);
  assert.equal(allBody.pagination.total, 2);
  assert.equal(allBody.items.length, 2);

  const first = allBody.items.find((item) => item.id === String(activeCommerce1._id));
  const second = allBody.items.find((item) => item.id === String(activeCommerce2._id));
  assert.ok(first);
  assert.ok(second);
  assert.equal(first.isFavorite, true);
  assert.equal(second.isFavorite, false);
  assert.equal(first.commerceType.name, activeTypeA.name);

  // Verify other client's favorite flags are isolated
  const otherClientRes = await fetch(
    `${baseUrl}/api/commerce?search=${encodeURIComponent(suffix)}`,
    { headers: { Authorization: `Bearer ${otherClientToken}` } },
  );
  const otherClientBody = await otherClientRes.json();
  const otherFirst = otherClientBody.items.find(
    (item) => item.id === String(activeCommerce1._id),
  );
  const otherSecond = otherClientBody.items.find(
    (item) => item.id === String(activeCommerce2._id),
  );
  assert.equal(otherFirst.isFavorite, false);
  assert.equal(otherSecond.isFavorite, true);

  // Filter by commerceTypeId
  const filteredRes = await fetch(
    `${baseUrl}/api/commerce?commerceTypeId=${activeTypeB._id}`,
    { headers: { Authorization: `Bearer ${clientToken}` } },
  );
  const filteredBody = await filteredRes.json();
  assert.equal(filteredRes.status, 200);
  assert.equal(filteredBody.items.length, 1);
  assert.equal(filteredBody.items[0].id, String(activeCommerce2._id));

  // Filtering by an inactive commerce type returns no commerces
  const inactiveTypeRes = await fetch(
    `${baseUrl}/api/commerce?commerceTypeId=${inactiveType._id}`,
    { headers: { Authorization: `Bearer ${clientToken}` } },
  );
  const inactiveTypeBody = await inactiveTypeRes.json();
  assert.equal(inactiveTypeRes.status, 200);
  assert.equal(inactiveTypeBody.items.length, 0);

  // Invalid commerceTypeId returns 400
  const invalidRes = await fetch(
    `${baseUrl}/api/commerce?commerceTypeId=not-a-valid-id`,
    { headers: { Authorization: `Bearer ${clientToken}` } },
  );
  assert.equal(invalidRes.status, 400);
});

test("GET /api/commerce/:commerceId/catalog returns active products grouped by category and 404 for inactive/missing commerces", async () => {
  const catalogRes = await fetch(
    `${baseUrl}/api/commerce/${activeCommerce1._id}/catalog`,
    { headers: { Authorization: `Bearer ${clientToken}` } },
  );
  const catalogBody = await catalogRes.json();

  assert.equal(catalogRes.status, 200);
  assert.equal(catalogBody.commerce.id, String(activeCommerce1._id));
  assert.equal(catalogBody.commerce.isFavorite, true);
  assert.equal(catalogBody.categories.length, 2);

  const desserts = catalogBody.categories.find((cat) => cat.name === "Desserts");
  const mainCourses = catalogBody.categories.find(
    (cat) => cat.name === "Main Courses",
  );
  const seasonal = catalogBody.categories.find((cat) => cat.name === "Seasonal");

  assert.ok(desserts);
  assert.equal(desserts.products.length, 1);
  assert.equal(desserts.products[0].name, "Chocolate Cake");

  assert.ok(mainCourses);
  assert.equal(mainCourses.products.length, 1);
  assert.equal(mainCourses.products[0].name, "Burger Deluxe");
  assert.equal(seasonal, undefined);

  // Inactive owner -> 404
  const inactiveOwnerRes = await fetch(
    `${baseUrl}/api/commerce/${inactiveOwnerCommerce._id}/catalog`,
    { headers: { Authorization: `Bearer ${clientToken}` } },
  );
  assert.equal(inactiveOwnerRes.status, 404);

  // Inactive commerce type -> 404
  const inactiveTypeRes = await fetch(
    `${baseUrl}/api/commerce/${inactiveTypeCommerce._id}/catalog`,
    { headers: { Authorization: `Bearer ${clientToken}` } },
  );
  assert.equal(inactiveTypeRes.status, 404);

  // Non-existent commerce ObjectId -> 404
  const missingRes = await fetch(
    `${baseUrl}/api/commerce/507f1f77bcf86cd799439011/catalog`,
    { headers: { Authorization: `Bearer ${clientToken}` } },
  );
  assert.equal(missingRes.status, 404);

  // Invalid ObjectId -> 400
  const invalidIdRes = await fetch(
    `${baseUrl}/api/commerce/invalid-id/catalog`,
    { headers: { Authorization: `Bearer ${clientToken}` } },
  );
  assert.equal(invalidIdRes.status, 400);
});

test("Swagger /api/docs.json includes Client catalog routes", async () => {
  const res = await fetch(`${baseUrl}/api/docs.json`);
  const spec = await res.json();

  assert.equal(res.status, 200);
  assert.ok(spec.paths?.["/api/commerce-types"]);
  assert.ok(spec.paths?.["/api/commerce"]);
  assert.ok(spec.paths?.["/api/commerce/{commerceId}/catalog"]);
});
