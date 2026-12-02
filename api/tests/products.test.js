import assert from "node:assert/strict";
import { once } from "node:events";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const tempUploadsDir = mkdtempSync(
  path.join(tmpdir(), "apicenar-products-uploads-"),
);
process.env.UPLOADS_DIR = tempUploadsDir;
process.env.MAIL_MODE = "mock";

const { connectDatabase, disconnectDatabase } = await import(
  "../src/config/database.js"
);
const { ensureUploadDirs } = await import("../src/middlewares/upload.js");
const { default: models } = await import("../src/models/index.js");
const { Category, Commerce, CommerceType, Product, Role, User } = models;
const { seedDatabase } = await import("../src/services/seeder.service.js");
const { USER_ROLES } = await import("../src/utils/constants.js");
const { signAccessToken } = await import("../src/utils/jwt.js");
const { default: app } = await import("../src/app.js");

const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);

let server;
let baseUrl;
let commerceUser;
let otherCommerceUser;
let adminUser;
let commerceToken;
let adminToken;
let commerce;
let otherCommerce;
let category;
let otherCategory;
let productOwnedByOther;
const createdUserIds = [];
const createdCommerceTypeIds = [];
const createdCommerceIds = [];
const createdCategoryIds = [];
const createdProductIds = [];

function buildProductForm({
  name = "Test Product",
  description = "Product integration test",
  price = "125.50",
  categoryId = String(category._id),
  includeImage = true,
  imageName = "product.png",
  imageType = "image/png",
  imageBytes = TINY_PNG,
} = {}) {
  const form = new FormData();
  form.append("name", name);
  form.append("description", description);
  form.append("price", price);
  form.append("categoryId", categoryId);
  if (includeImage) {
    form.append(
      "image",
      new Blob([imageBytes], { type: imageType }),
      imageName,
    );
  }
  return form;
}

function uploadedProductImages() {
  return readdirSync(path.join(tempUploadsDir, "products"));
}

function imageDiskPath(webPath) {
  return path.join(tempUploadsDir, webPath.replace(/^\/uploads\//, ""));
}

before(async () => {
  ensureUploadDirs();
  await connectDatabase();
  await seedDatabase();

  const [commerceRole, adminRole] = await Promise.all([
    Role.findOne({ name: USER_ROLES.COMMERCE }),
    Role.findOne({ name: USER_ROLES.ADMIN }),
  ]);
  const suffix = `${Date.now()}_${process.pid}`;

  [commerceUser, otherCommerceUser, adminUser] = await User.create([
    {
      userName: `product_commerce_${suffix}`,
      email: `product_commerce_${suffix}@test.local`,
      password: "Password123!",
      roleId: commerceRole._id,
      role: USER_ROLES.COMMERCE,
      isActive: true,
    },
    {
      userName: `product_other_${suffix}`,
      email: `product_other_${suffix}@test.local`,
      password: "Password123!",
      roleId: commerceRole._id,
      role: USER_ROLES.COMMERCE,
      isActive: true,
    },
    {
      userName: `product_admin_${suffix}`,
      email: `product_admin_${suffix}@test.local`,
      password: "Password123!",
      roleId: adminRole._id,
      role: USER_ROLES.ADMIN,
      isActive: true,
    },
  ]);
  createdUserIds.push(commerceUser._id, otherCommerceUser._id, adminUser._id);

  const commerceType = await CommerceType.create({
    name: `ProductType_${suffix}`,
    description: "Product integration test type",
    icon: "/uploads/commerce-types/product.png",
    isActive: true,
  });
  createdCommerceTypeIds.push(commerceType._id);

  [commerce, otherCommerce] = await Commerce.create([
    {
      userId: commerceUser._id,
      commerceTypeId: commerceType._id,
      name: `Product Commerce ${suffix}`,
      phone: "8095556101",
      openingTime: "08:00",
      closingTime: "22:00",
      logo: "/uploads/commerces/product-commerce.png",
    },
    {
      userId: otherCommerceUser._id,
      commerceTypeId: commerceType._id,
      name: `Other Product Commerce ${suffix}`,
      phone: "8095556102",
      openingTime: "08:00",
      closingTime: "22:00",
      logo: "/uploads/commerces/other-product-commerce.png",
    },
  ]);
  createdCommerceIds.push(commerce._id, otherCommerce._id);

  [category, otherCategory] = await Category.create([
    {
      commerceId: commerce._id,
      name: `Product Category ${suffix}`,
      description: "Category for product integration tests",
    },
    {
      commerceId: otherCommerce._id,
      name: `Other Product Category ${suffix}`,
      description: "Category owned by another commerce",
    },
  ]);
  createdCategoryIds.push(category._id, otherCategory._id);

  productOwnedByOther = await Product.create({
    commerceId: otherCommerce._id,
    categoryId: otherCategory._id,
    name: `Other Commerce Product ${suffix}`,
    description: "Must not be visible to the first commerce",
    price: 99,
    image: "/uploads/products/other-commerce-product.png",
  });
  createdProductIds.push(productOwnedByOther._id);

  commerceToken = signAccessToken({
    sub: String(commerceUser._id),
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

test("Products endpoints require JWT and the Commerce role", async () => {
  for (const endpoint of [
    "/api/products",
    "/api/products/invalid-id",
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

test("Products support multipart CRUD, validation, and commerce ownership", async () => {
  const headers = { Authorization: `Bearer ${commerceToken}` };

  const missingImage = await fetch(`${baseUrl}/api/products`, {
    method: "POST",
    headers,
    body: buildProductForm({ includeImage: false }),
  });
  assert.equal(missingImage.status, 400);
  assert.deepEqual(uploadedProductImages(), []);

  const unsupportedImage = await fetch(`${baseUrl}/api/products`, {
    method: "POST",
    headers,
    body: buildProductForm({
      imageName: "unsupported.gif",
      imageType: "image/gif",
    }),
  });
  assert.equal(unsupportedImage.status, 400);
  assert.deepEqual(uploadedProductImages(), []);

  const oversizedImage = await fetch(`${baseUrl}/api/products`, {
    method: "POST",
    headers,
    body: buildProductForm({
      imageBytes: Buffer.alloc(5 * 1024 * 1024 + 1),
      imageName: "oversized.png",
    }),
  });
  assert.equal(oversizedImage.status, 400);
  assert.deepEqual(uploadedProductImages(), []);

  const invalidPrice = await fetch(`${baseUrl}/api/products`, {
    method: "POST",
    headers,
    body: buildProductForm({ price: "not-a-number" }),
  });
  assert.equal(invalidPrice.status, 400);
  assert.deepEqual(uploadedProductImages(), []);

  const belowMinimumPrice = await fetch(`${baseUrl}/api/products`, {
    method: "POST",
    headers,
    body: buildProductForm({ price: "0" }),
  });
  assert.equal(belowMinimumPrice.status, 400);
  assert.deepEqual(uploadedProductImages(), []);

  const invalidCategoryId = await fetch(`${baseUrl}/api/products`, {
    method: "POST",
    headers,
    body: buildProductForm({ categoryId: "invalid-id" }),
  });
  assert.equal(invalidCategoryId.status, 400);
  assert.deepEqual(uploadedProductImages(), []);

  const foreignCategory = await fetch(`${baseUrl}/api/products`, {
    method: "POST",
    headers,
    body: buildProductForm({ categoryId: String(otherCategory._id) }),
  });
  assert.equal(foreignCategory.status, 404);
  assert.deepEqual(uploadedProductImages(), []);

  const createRes = await fetch(`${baseUrl}/api/products`, {
    method: "POST",
    headers,
    body: buildProductForm(),
  });
  const created = await createRes.json();
  assert.equal(createRes.status, 201);
  assert.equal(created.name, "Test Product");
  assert.equal(created.price, 125.5);
  assert.equal(created.categoryId, String(category._id));
  assert.equal(created.commerceId, String(commerce._id));
  assert.equal(created.isActive, true);
  assert.match(created.image, /^\/uploads\/products\//);
  createdProductIds.push(created.id);
  const firstImagePath = imageDiskPath(created.image);
  assert.equal(existsSync(firstImagePath), true);

  const invalidPriceUpdate = await fetch(
    `${baseUrl}/api/products/${created.id}`,
    {
      method: "PUT",
      headers,
      body: buildProductForm({
        includeImage: false,
        name: "Invalid Price Update",
        price: "not-a-number",
      }),
    },
  );
  assert.equal(invalidPriceUpdate.status, 400);
  const unchangedProduct = await Product.findById(created.id).lean();
  assert.equal(unchangedProduct.name, "Test Product");
  assert.equal(unchangedProduct.price, 125.5);

  const listRes = await fetch(
    `${baseUrl}/api/products?search=Test%20Product&categoryId=${category._id}&isActive=true&page=1&pageSize=1&sortBy=price&sortDirection=asc`,
    { headers },
  );
  const list = await listRes.json();
  assert.equal(listRes.status, 200);
  assert.equal(list.pagination.total, 1);
  assert.equal(list.items.length, 1);
  assert.equal(list.items[0].id, created.id);

  assert.equal(
    (
      await fetch(`${baseUrl}/api/products?categoryId=invalid-id`, {
        headers,
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await fetch(`${baseUrl}/api/products?isActive=invalid`, {
        headers,
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await fetch(`${baseUrl}/api/products?page=0`, {
        headers,
      })
    ).status,
    400,
  );

  const getRes = await fetch(`${baseUrl}/api/products/${created.id}`, {
    headers,
  });
  assert.equal(getRes.status, 200);
  assert.equal((await getRes.json()).id, created.id);
  assert.equal(
    (
      await fetch(`${baseUrl}/api/products/not-an-id`, {
        headers,
      })
    ).status,
    400,
  );

  for (const method of ["GET", "PUT", "DELETE"]) {
    const options = {
      method,
      headers,
      ...(method === "PUT" ? { body: buildProductForm() } : {}),
    };
    const response = await fetch(
      `${baseUrl}/api/products/${productOwnedByOther._id}`,
      options,
    );
    assert.equal(response.status, 404);
  }

  const missingUpdateFields = await fetch(
    `${baseUrl}/api/products/${created.id}`,
    {
      method: "PUT",
      headers,
      body: buildProductForm({
        includeImage: false,
        name: "Incomplete",
        description: "",
      }),
    },
  );
  assert.equal(missingUpdateFields.status, 400);

  const noImageUpdate = await fetch(
    `${baseUrl}/api/products/${created.id}`,
    {
      method: "PUT",
      headers,
      body: buildProductForm({
        includeImage: false,
        name: "Updated Product",
        description: "Updated without a new image",
        price: "140",
      }),
    },
  );
  const noImageUpdateBody = await noImageUpdate.json();
  assert.equal(noImageUpdate.status, 200);
  assert.equal(noImageUpdateBody.name, "Updated Product");
  assert.equal(noImageUpdateBody.image, created.image);
  assert.equal(existsSync(firstImagePath), true);

  const foreignCategoryUpdate = await fetch(
    `${baseUrl}/api/products/${created.id}`,
    {
      method: "PUT",
      headers,
      body: buildProductForm({
        categoryId: String(otherCategory._id),
        includeImage: true,
      }),
    },
  );
  assert.equal(foreignCategoryUpdate.status, 404);
  assert.equal(existsSync(firstImagePath), true);

  const imageReplacement = await fetch(
    `${baseUrl}/api/products/${created.id}`,
    {
      method: "PUT",
      headers,
      body: buildProductForm({
        name: "Updated Product",
        description: "Updated with a replacement image",
        price: "145.75",
        imageName: "replacement.png",
      }),
    },
  );
  const replacement = await imageReplacement.json();
  assert.equal(imageReplacement.status, 200);
  assert.notEqual(replacement.image, created.image);
  assert.equal(existsSync(firstImagePath), false);
  const replacementPath = imageDiskPath(replacement.image);
  assert.equal(existsSync(replacementPath), true);

  const deleteRes = await fetch(`${baseUrl}/api/products/${created.id}`, {
    method: "DELETE",
    headers,
  });
  assert.equal(deleteRes.status, 204);
  assert.equal(existsSync(replacementPath), false);
  assert.equal(
    (
      await fetch(`${baseUrl}/api/products/${created.id}`, {
        headers,
      })
    ).status,
    404,
  );
});

test("Swagger /api/docs.json includes Products routes and multipart schemas", async () => {
  const response = await fetch(`${baseUrl}/api/docs.json`);
  const spec = await response.json();

  assert.equal(response.status, 200);
  assert.ok(spec.paths?.["/api/products"]?.get);
  assert.ok(spec.paths?.["/api/products"]?.post);
  assert.ok(spec.paths?.["/api/products/{id}"]?.get);
  assert.ok(spec.paths?.["/api/products/{id}"]?.put);
  assert.ok(spec.paths?.["/api/products/{id}"]?.delete);
  assert.ok(
    spec.paths["/api/products"].post.requestBody.content["multipart/form-data"],
  );
  assert.ok(
    spec.paths["/api/products/{id}"].put.requestBody.content[
      "multipart/form-data"
    ],
  );
});
