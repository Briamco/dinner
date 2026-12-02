import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const tempUploadsDir = mkdtempSync(
  path.join(tmpdir(), "apicenar-categories-uploads-"),
);
process.env.UPLOADS_DIR = tempUploadsDir;
process.env.MAIL_MODE = "mock";

const { connectDatabase, disconnectDatabase } = await import(
  "../src/config/database.js"
);
const { default: models } = await import("../src/models/index.js");
const { Category, Commerce, CommerceType, Product, Role, User } = models;
const { seedDatabase } = await import("../src/services/seeder.service.js");
const { USER_ROLES } = await import("../src/utils/constants.js");
const { signAccessToken } = await import("../src/utils/jwt.js");
const { default: app } = await import("../src/app.js");

let server;
let baseUrl;
let commerceUser;
let otherCommerceUser;
let adminUser;
let commerceToken;
let otherCommerceToken;
let adminToken;
let commerce;
let otherCommerce;
let categoryWithProduct;
let categoryOwnedByOther;
const createdUserIds = [];
const createdCommerceTypeIds = [];
const createdCommerceIds = [];
const createdCategoryIds = [];
const createdProductIds = [];

before(async () => {
  await connectDatabase();
  await seedDatabase();

  const [commerceRole, adminRole] = await Promise.all([
    Role.findOne({ name: USER_ROLES.COMMERCE }),
    Role.findOne({ name: USER_ROLES.ADMIN }),
  ]);
  const suffix = `${Date.now()}_${process.pid}`;

  [commerceUser, otherCommerceUser, adminUser] = await User.create([
    {
      userName: `category_commerce_${suffix}`,
      email: `category_commerce_${suffix}@test.local`,
      password: "Password123!",
      roleId: commerceRole._id,
      role: USER_ROLES.COMMERCE,
      isActive: true,
    },
    {
      userName: `category_other_${suffix}`,
      email: `category_other_${suffix}@test.local`,
      password: "Password123!",
      roleId: commerceRole._id,
      role: USER_ROLES.COMMERCE,
      isActive: true,
    },
    {
      userName: `category_admin_${suffix}`,
      email: `category_admin_${suffix}@test.local`,
      password: "Password123!",
      roleId: adminRole._id,
      role: USER_ROLES.ADMIN,
      isActive: true,
    },
  ]);
  createdUserIds.push(commerceUser._id, otherCommerceUser._id, adminUser._id);

  const commerceType = await CommerceType.create({
    name: `CategoryType_${suffix}`,
    description: "Category integration test type",
    icon: "/uploads/commerce-types/category.png",
    isActive: true,
  });
  createdCommerceTypeIds.push(commerceType._id);

  [commerce, otherCommerce] = await Commerce.create([
    {
      userId: commerceUser._id,
      commerceTypeId: commerceType._id,
      name: `Category Commerce ${suffix}`,
      phone: "8095555101",
      openingTime: "08:00",
      closingTime: "22:00",
      logo: "/uploads/commerces/category-commerce.png",
    },
    {
      userId: otherCommerceUser._id,
      commerceTypeId: commerceType._id,
      name: `Other Category Commerce ${suffix}`,
      phone: "8095555102",
      openingTime: "08:00",
      closingTime: "22:00",
      logo: "/uploads/commerces/other-category-commerce.png",
    },
  ]);
  createdCommerceIds.push(commerce._id, otherCommerce._id);

  [categoryWithProduct, categoryOwnedByOther] = await Category.create([
    {
      commerceId: commerce._id,
      name: `Category With Product ${suffix}`,
      description: "Category for product count checks",
    },
    {
      commerceId: otherCommerce._id,
      name: `Other Commerce Category ${suffix}`,
      description: "Must not be visible to the first commerce",
    },
  ]);
  createdCategoryIds.push(categoryWithProduct._id, categoryOwnedByOther._id);

  const product = await Product.create({
    name: `Category Product ${suffix}`,
    description: "Product associated with a category",
    price: 250,
    image: "/uploads/products/category-product.png",
    categoryId: categoryWithProduct._id,
    commerceId: commerce._id,
  });
  createdProductIds.push(product._id);

  commerceToken = signAccessToken({
    sub: String(commerceUser._id),
    role: USER_ROLES.COMMERCE,
  }).token;
  otherCommerceToken = signAccessToken({
    sub: String(otherCommerceUser._id),
    role: USER_ROLES.COMMERCE,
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

test("Categories endpoints require JWT and the Commerce role", async () => {
  for (const endpoint of [
    "/api/categories",
    "/api/categories/invalid-id",
  ]) {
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

test("Categories are scoped to the authenticated commerce and include product counts", async () => {
  const headers = { Authorization: `Bearer ${commerceToken}` };
  const response = await fetch(
    `${baseUrl}/api/categories?search=Category%20With&page=1&pageSize=1&sortBy=name&sortDirection=asc`,
    { headers },
  );
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.pagination.page, 1);
  assert.equal(body.pagination.pageSize, 1);
  assert.equal(body.pagination.total, 1);
  assert.equal(body.items.length, 1);
  assert.equal(body.items[0].id, String(categoryWithProduct._id));
  assert.equal(body.items[0].commerceId, String(commerce._id));
  assert.equal(body.items[0].productsCount, 1);

  assert.equal(
    (
      await fetch(`${baseUrl}/api/categories?page=0`, {
        headers,
      })
    ).status,
    400,
  );

  for (const method of ["GET", "PUT", "DELETE"]) {
    const options = {
      method,
      headers: {
        ...headers,
        ...(method === "PUT" ? { "Content-Type": "application/json" } : {}),
      },
      ...(method === "PUT"
        ? {
            body: JSON.stringify({
              name: "Unauthorized edit",
              description: "Should not update another commerce category",
            }),
          }
        : {}),
    };
    const foreignCategory = await fetch(
      `${baseUrl}/api/categories/${categoryOwnedByOther._id}`,
      options,
    );
    assert.equal(foreignCategory.status, 404);
  }

  const otherListRes = await fetch(`${baseUrl}/api/categories`, {
    headers: { Authorization: `Bearer ${otherCommerceToken}` },
  });
  const otherList = await otherListRes.json();
  assert.equal(otherListRes.status, 200);
  assert.equal(otherList.pagination.total, 1);
  assert.equal(otherList.items[0].id, String(categoryOwnedByOther._id));
});

test("Categories support validated CRUD and prevent deleting categories with products", async () => {
  const headers = {
    Authorization: `Bearer ${commerceToken}`,
    "Content-Type": "application/json",
  };

  assert.equal(
    (
      await fetch(`${baseUrl}/api/categories/not-an-id`, {
        headers,
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await fetch(`${baseUrl}/api/categories`, {
        method: "POST",
        headers,
        body: JSON.stringify({ name: "Incomplete" }),
      })
    ).status,
    400,
  );

  const createRes = await fetch(`${baseUrl}/api/categories`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      name: "  Bakery  ",
      description: "  Fresh bread  ",
    }),
  });
  const created = await createRes.json();
  assert.equal(createRes.status, 201);
  assert.equal(created.name, "Bakery");
  assert.equal(created.description, "Fresh bread");
  assert.equal(created.commerceId, String(commerce._id));
  assert.equal(created.productsCount, 0);
  createdCategoryIds.push(created.id);

  const getRes = await fetch(`${baseUrl}/api/categories/${created.id}`, {
    headers,
  });
  assert.equal(getRes.status, 200);
  assert.equal((await getRes.json()).productsCount, 0);

  assert.equal(
    (
      await fetch(`${baseUrl}/api/categories/${created.id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ name: "Incomplete update" }),
      })
    ).status,
    400,
  );

  const updateRes = await fetch(`${baseUrl}/api/categories/${created.id}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({
      name: "Bakery Updated",
      description: "Updated category description",
    }),
  });
  assert.equal(updateRes.status, 200);
  assert.equal((await updateRes.json()).name, "Bakery Updated");

  const linkedProduct = await Product.create({
    name: "Test Roll",
    description: "A test bakery item",
    price: 125,
    image: "/uploads/products/test-roll.png",
    categoryId: created.id,
    commerceId: commerce._id,
  });
  createdProductIds.push(linkedProduct._id);

  const updatedCategoryRes = await fetch(
    `${baseUrl}/api/categories/${created.id}`,
    { headers },
  );
  assert.equal((await updatedCategoryRes.json()).productsCount, 1);

  const blockedDelete = await fetch(
    `${baseUrl}/api/categories/${created.id}`,
    { method: "DELETE", headers },
  );
  assert.equal(blockedDelete.status, 409);

  await Product.deleteOne({ _id: linkedProduct._id });
  const deleteRes = await fetch(`${baseUrl}/api/categories/${created.id}`, {
    method: "DELETE",
    headers,
  });
  assert.equal(deleteRes.status, 204);
  assert.equal(
    (
      await fetch(`${baseUrl}/api/categories/${created.id}`, {
        headers,
      })
    ).status,
    404,
  );
});

test("Swagger /api/docs.json includes all Categories operations", async () => {
  const response = await fetch(`${baseUrl}/api/docs.json`);
  const spec = await response.json();

  assert.equal(response.status, 200);
  assert.ok(spec.paths?.["/api/categories"]?.get);
  assert.ok(spec.paths?.["/api/categories"]?.post);
  assert.ok(spec.paths?.["/api/categories/{id}"]?.get);
  assert.ok(spec.paths?.["/api/categories/{id}"]?.put);
  assert.ok(spec.paths?.["/api/categories/{id}"]?.delete);
});
