import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const tempUploadsDir = mkdtempSync(path.join(tmpdir(), "apicenar-orders-"));
process.env.UPLOADS_DIR = tempUploadsDir;
process.env.MAIL_MODE = "mock";

const { connectDatabase, disconnectDatabase } = await import(
  "../src/config/database.js"
);
const { default: models } = await import("../src/models/index.js");
const { Address, Category, Commerce, CommerceType, Order, Product, Role, User } =
  models;
const { seedDatabase } = await import("../src/services/seeder.service.js");
const { USER_ROLES } = await import("../src/utils/constants.js");
const { signAccessToken } = await import("../src/utils/jwt.js");
const { default: app } = await import("../src/app.js");

let server;
let baseUrl;
let client;
let otherClient;
let commerceOwner;
let secondCommerceOwner;
let clientToken;
let otherClientToken;
let adminToken;
let commerceToken;
let address;
let foreignAddress;
let product;
let inactiveProduct;
let productFromOtherCommerce;
const createdUserIds = [];
const createdCommerceTypeIds = [];
const createdCommerceIds = [];
const createdCategoryIds = [];
const createdProductIds = [];
const createdAddressIds = [];
const createdOrderIds = [];

before(async () => {
  await connectDatabase();
  await seedDatabase();

  const [clientRole, commerceRole] = await Promise.all([
    Role.findOne({ name: USER_ROLES.CLIENT }),
    Role.findOne({ name: USER_ROLES.COMMERCE }),
  ]);
  const suffix = `${Date.now()}_${process.pid}`;
  [client, otherClient, commerceOwner, secondCommerceOwner] = await User.create([
    {
      userName: `order_client_${suffix}`,
      email: `order_client_${suffix}@test.local`,
      password: "Password123!",
      roleId: clientRole._id,
      role: USER_ROLES.CLIENT,
      isActive: true,
    },
    {
      userName: `order_other_${suffix}`,
      email: `order_other_${suffix}@test.local`,
      password: "Password123!",
      roleId: clientRole._id,
      role: USER_ROLES.CLIENT,
      isActive: true,
    },
    {
      userName: `order_owner_${suffix}`,
      email: `order_owner_${suffix}@test.local`,
      password: "Password123!",
      roleId: commerceRole._id,
      role: USER_ROLES.COMMERCE,
      isActive: true,
    },
    {
      userName: `order_owner_two_${suffix}`,
      email: `order_owner_two_${suffix}@test.local`,
      password: "Password123!",
      roleId: commerceRole._id,
      role: USER_ROLES.COMMERCE,
      isActive: true,
    },
  ]);
  createdUserIds.push(client._id, otherClient._id, commerceOwner._id, secondCommerceOwner._id);

  const commerceType = await CommerceType.create({
    name: `OrderType_${suffix}`,
    icon: "/uploads/commerce-types/order.png",
    isActive: true,
  });
  createdCommerceTypeIds.push(commerceType._id);
  const [commerce, otherCommerce] = await Commerce.create([
    {
      userId: commerceOwner._id,
      commerceTypeId: commerceType._id,
      name: `Order Shop ${suffix}`,
      phone: "8095554101",
      openingTime: "08:00",
      closingTime: "22:00",
      logo: "/uploads/commerces/order-shop.png",
    },
    {
      userId: secondCommerceOwner._id,
      commerceTypeId: commerceType._id,
      name: `Other Order Shop ${suffix}`,
      phone: "8095554102",
      openingTime: "08:00",
      closingTime: "22:00",
      logo: "/uploads/commerces/other-order-shop.png",
    },
  ]);
  createdCommerceIds.push(commerce._id, otherCommerce._id);

  const category = await Category.create({
    name: `Order Category ${suffix}`,
    description: "Order test category",
    commerceId: commerce._id,
  });
  const otherCategory = await Category.create({
    name: `Other Order Category ${suffix}`,
    description: "Other order test category",
    commerceId: otherCommerce._id,
  });
  createdCategoryIds.push(category._id, otherCategory._id);
  [product, inactiveProduct, productFromOtherCommerce] = await Product.create([
    {
      name: `Order Product ${suffix}`,
      description: "Order test product",
      price: 10.15,
      image: "/uploads/products/order-product.png",
      categoryId: category._id,
      commerceId: commerce._id,
      isActive: true,
    },
    {
      name: `Inactive Order Product ${suffix}`,
      description: "Inactive order test product",
      price: 5,
      image: "/uploads/products/inactive-order-product.png",
      categoryId: category._id,
      commerceId: commerce._id,
      isActive: false,
    },
    {
      name: `Other Order Product ${suffix}`,
      description: "Other order test product",
      price: 3,
      image: "/uploads/products/other-order-product.png",
      categoryId: otherCategory._id,
      commerceId: otherCommerce._id,
      isActive: true,
    },
  ]);
  createdProductIds.push(product._id, inactiveProduct._id, productFromOtherCommerce._id);

  [address, foreignAddress] = await Address.create([
    {
      clientId: client._id,
      label: "Home",
      street: "1 Main Street",
      sector: "Downtown",
      city: "Santo Domingo",
      reference: "Near the park",
    },
    {
      clientId: otherClient._id,
      label: "Other home",
      street: "2 Main Street",
      sector: "Downtown",
      city: "Santo Domingo",
      reference: "Near the school",
    },
  ]);
  createdAddressIds.push(address._id, foreignAddress._id);

  clientToken = signAccessToken({
    sub: String(client._id),
    role: USER_ROLES.CLIENT,
  }).token;
  otherClientToken = signAccessToken({
    sub: String(otherClient._id),
    role: USER_ROLES.CLIENT,
  }).token;
  adminToken = signAccessToken({
    sub: String(client._id),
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
  if (createdOrderIds.length) {
    await Order.deleteMany({ _id: { $in: createdOrderIds } });
  }
  if (createdAddressIds.length) {
    await Address.deleteMany({ _id: { $in: createdAddressIds } });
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

test("Orders endpoints require JWT and the Client role", async () => {
  for (const endpoint of ["/api/orders", "/api/orders/my-orders"]) {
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

test("Clients can create orders with current prices and immutable snapshots", async () => {
  const headers = {
    Authorization: `Bearer ${clientToken}`,
    "Content-Type": "application/json",
  };
  const body = {
    addressId: String(address._id),
    items: [{ productId: String(product._id), quantity: 2 }],
  };
  const invalid = await fetch(`${baseUrl}/api/orders`, {
    method: "POST",
    headers,
    body: JSON.stringify({ ...body, items: [{ ...body.items[0], quantity: 0 }] }),
  });
  assert.equal(invalid.status, 400);

  const missingAddress = await fetch(`${baseUrl}/api/orders`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      ...body,
      addressId: "507f1f77bcf86cd799439011",
    }),
  });
  assert.equal(missingAddress.status, 404);

  const foreignAddressResponse = await fetch(`${baseUrl}/api/orders`, {
    method: "POST",
    headers,
    body: JSON.stringify({ ...body, addressId: String(foreignAddress._id) }),
  });
  assert.equal(foreignAddressResponse.status, 400);

  for (const productId of [
    String(inactiveProduct._id),
    "507f1f77bcf86cd799439011",
  ]) {
    const unavailable = await fetch(`${baseUrl}/api/orders`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        ...body,
        items: [{ productId, quantity: 1 }],
      }),
    });
    assert.equal(unavailable.status, 400);
  }

  const mixedCommerce = await fetch(`${baseUrl}/api/orders`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      ...body,
      items: [
        { productId: String(product._id), quantity: 1 },
        { productId: String(productFromOtherCommerce._id), quantity: 1 },
      ],
    }),
  });
  assert.equal(mixedCommerce.status, 400);

  const createdResponse = await fetch(`${baseUrl}/api/orders`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  const created = await createdResponse.json();
  assert.equal(createdResponse.status, 201);
  assert.equal(created.status, "Pending");
  assert.equal(created.subtotal, 20.3);
  assert.equal(created.itbisPercentage, 18);
  assert.equal(created.itbisAmount, 3.65);
  assert.equal(created.total, 23.95);
  createdOrderIds.push(created.id);

  await Product.updateOne(
    { _id: product._id },
    { $set: { name: "Updated product", price: 99 } },
  );
  await Address.updateOne(
    { _id: address._id },
    { $set: { street: "Updated street" } },
  );

  const detailResponse = await fetch(
    `${baseUrl}/api/orders/my-orders/${created.id}`,
    { headers },
  );
  const detail = await detailResponse.json();
  assert.equal(detailResponse.status, 200);
  assert.equal(detail.addressSnapshot.street, "1 Main Street");
  assert.equal(detail.items[0].name, product.name);
  assert.equal(detail.items[0].unitPrice, 10.15);
});

test("Clients can list only their orders and get owned order details", async () => {
  const headers = { Authorization: `Bearer ${clientToken}` };
  const response = await fetch(
    `${baseUrl}/api/orders/my-orders?page=1&pageSize=1&status=Pending`,
    { headers },
  );
  const result = await response.json();
  assert.equal(response.status, 200);
  assert.equal(result.pagination.total, 1);
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].itemsCount, 2);
  assert.equal(result.items[0].commerce.name.startsWith("Order Shop"), true);
  assert.equal(result.items[0].commerce.logo, "/uploads/commerces/order-shop.png");

  const otherResponse = await fetch(`${baseUrl}/api/orders/my-orders`, {
    headers: { Authorization: `Bearer ${otherClientToken}` },
  });
  const otherResult = await otherResponse.json();
  assert.equal(otherResponse.status, 200);
  assert.equal(otherResult.pagination.total, 0);

  assert.equal(
    (
      await fetch(`${baseUrl}/api/orders/my-orders/not-an-id`, { headers })
    ).status,
    400,
  );
  assert.equal(
    (
      await fetch(
        `${baseUrl}/api/orders/my-orders/507f1f77bcf86cd799439011`,
        { headers },
      )
    ).status,
    404,
  );
  assert.equal(
    (
      await fetch(
        `${baseUrl}/api/orders/my-orders/${createdOrderIds[0]}`,
        { headers: { Authorization: `Bearer ${otherClientToken}` } },
      )
    ).status,
    404,
  );
  assert.equal(
    (
      await fetch(`${baseUrl}/api/orders/my-orders?page=0`, { headers })
    ).status,
    400,
  );
});

test("Swagger /api/docs.json includes Client Orders routes", async () => {
  const response = await fetch(`${baseUrl}/api/docs.json`);
  const spec = await response.json();

  assert.equal(response.status, 200);
  assert.ok(spec.paths?.["/api/orders"]?.post);
  assert.ok(spec.paths?.["/api/orders/my-orders"]?.get);
  assert.ok(spec.paths?.["/api/orders/my-orders/{id}"]?.get);
});
