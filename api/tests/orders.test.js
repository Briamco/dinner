import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const tempUploadsDir = mkdtempSync(path.join(tmpdir(), "apicenar-orders-"));
process.env.UPLOADS_DIR = tempUploadsDir;
process.env.MAIL_MODE = "mock";

const {
  connectDatabase,
  currentDbConfig,
  disconnectDatabase,
  mongoose,
} = await import("../src/config/database.js");
const { default: models } = await import("../src/models/index.js");
const {
  Address,
  Category,
  Commerce,
  CommerceType,
  Configuration,
  Order,
  Product,
  Role,
  User,
} = models;
const { seedDatabase } = await import("../src/services/seeder.service.js");
const { USER_ROLES } = await import("../src/utils/constants.js");
const { signAccessToken } = await import("../src/utils/jwt.js");
const { default: app } = await import("../src/app.js");

const isolatedMongoUrl = new URL(currentDbConfig.uri);
isolatedMongoUrl.pathname = `/apicenar_orders_test_${process.pid}_${Date.now()}`;

let server;
let baseUrl;
let client;
let otherClient;
let commerceOwner;
let secondCommerceOwner;
let busyDelivery;
let availableDelivery;
let inactiveDelivery;
let clientToken;
let otherClientToken;
let adminToken;
let commerceToken;
let secondCommerceToken;
let busyDeliveryToken;
let availableDeliveryToken;
let address;
let foreignAddress;
let product;
let inactiveProduct;
let productFromOtherCommerce;
let busyOrderId;
let clientOrderId;
let secondClientOrderId;
const createdUserIds = [];
const createdCommerceTypeIds = [];
const createdCommerceIds = [];
const createdCategoryIds = [];
const createdProductIds = [];
const createdAddressIds = [];
const createdOrderIds = [];

before(async () => {
  await connectDatabase(isolatedMongoUrl.toString());
  await seedDatabase();

  const [clientRole, commerceRole, deliveryRole] = await Promise.all([
    Role.findOne({ name: USER_ROLES.CLIENT }),
    Role.findOne({ name: USER_ROLES.COMMERCE }),
    Role.findOne({ name: USER_ROLES.DELIVERY }),
  ]);
  const suffix = `${Date.now()}_${process.pid}`;
  [
    client,
    otherClient,
    commerceOwner,
    secondCommerceOwner,
    busyDelivery,
    availableDelivery,
    inactiveDelivery,
  ] = await User.create([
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
    {
      userName: `order_delivery_busy_${suffix}`,
      email: `order_delivery_busy_${suffix}@test.local`,
      password: "Password123!",
      roleId: deliveryRole._id,
      role: USER_ROLES.DELIVERY,
      isActive: true,
      isAvailable: true,
    },
    {
      userName: `order_delivery_available_${suffix}`,
      email: `order_delivery_available_${suffix}@test.local`,
      password: "Password123!",
      roleId: deliveryRole._id,
      role: USER_ROLES.DELIVERY,
      isActive: true,
      isAvailable: true,
    },
    {
      userName: `order_delivery_inactive_${suffix}`,
      email: `order_delivery_inactive_${suffix}@test.local`,
      password: "Password123!",
      roleId: deliveryRole._id,
      role: USER_ROLES.DELIVERY,
      isActive: false,
      isAvailable: true,
    },
  ]);
  createdUserIds.push(
    client._id,
    otherClient._id,
    commerceOwner._id,
    secondCommerceOwner._id,
    busyDelivery._id,
    availableDelivery._id,
    inactiveDelivery._id,
  );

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

  const busyOrder = await Order.create({
    clientId: client._id,
    commerceId: commerce._id,
    deliveryId: busyDelivery._id,
    addressId: address._id,
    addressSnapshot: {
      label: address.label,
      description: address.description,
      street: address.street,
      sector: address.sector,
      city: address.city,
      reference: address.reference,
    },
    items: [
      {
        productId: product._id,
        name: product.name,
        image: product.image,
        unitPrice: product.price,
        quantity: 1,
        lineTotal: product.price,
      },
    ],
    subtotal: product.price,
    itbisPercentage: 18,
    itbisAmount: 1.83,
    total: 11.98,
    status: "InProgress",
    assignedAt: new Date(),
  });
  busyOrderId = String(busyOrder._id);
  createdOrderIds.push(busyOrder._id);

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
  secondCommerceToken = signAccessToken({
    sub: String(secondCommerceOwner._id),
    role: USER_ROLES.COMMERCE,
  }).token;
  busyDeliveryToken = signAccessToken({
    sub: String(busyDelivery._id),
    role: USER_ROLES.DELIVERY,
  }).token;
  availableDeliveryToken = signAccessToken({
    sub: String(availableDelivery._id),
    role: USER_ROLES.DELIVERY,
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
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
  }
  await disconnectDatabase();
  rmSync(tempUploadsDir, { recursive: true, force: true });
});

test("Orders endpoints require JWT and the Client role", async () => {
  const protectedEndpoints = [
    ["/api/orders", "POST"],
    ["/api/orders/my-orders", "GET"],
    ["/api/orders/commerce", "GET"],
    ["/api/orders/delivery", "GET"],
    [`/api/orders/my-orders/${busyOrderId}`, "GET"],
    [`/api/orders/commerce/${busyOrderId}`, "GET"],
    [`/api/orders/delivery/${busyOrderId}`, "GET"],
    [`/api/orders/${busyOrderId}/assign-delivery`, "PATCH"],
    [`/api/orders/${busyOrderId}/complete`, "PATCH"],
  ];
  for (const [endpoint, method] of protectedEndpoints) {
    assert.equal(
      (await fetch(`${baseUrl}${endpoint}`, { method })).status,
      401,
    );
  }

  for (const [endpoint, method] of [
    ["/api/orders", "POST"],
    ["/api/orders/my-orders", "GET"],
  ]) {
    for (const token of [adminToken, commerceToken, busyDeliveryToken]) {
      assert.equal(
        (
          await fetch(`${baseUrl}${endpoint}`, {
            method,
            headers: { Authorization: `Bearer ${token}` },
          })
        ).status,
        403,
      );
    }
  }

  const restrictedEndpoints = [
    ["/api/orders/commerce", [adminToken, clientToken, busyDeliveryToken]],
    ["/api/orders/delivery", [adminToken, clientToken, commerceToken]],
    [
      `/api/orders/${busyOrderId}/assign-delivery`,
      [adminToken, clientToken, busyDeliveryToken],
    ],
    [
      `/api/orders/${busyOrderId}/complete`,
      [adminToken, clientToken, commerceToken],
    ],
  ];
  for (const [endpoint, tokens] of restrictedEndpoints) {
    for (const token of tokens) {
      const method = endpoint.endsWith("/assign-delivery") ||
        endpoint.endsWith("/complete")
        ? "PATCH"
        : "GET";
      assert.equal(
        (
          await fetch(`${baseUrl}${endpoint}`, {
            method,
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

  const emptyItems = await fetch(`${baseUrl}/api/orders`, {
    method: "POST",
    headers,
    body: JSON.stringify({ ...body, items: [] }),
  });
  assert.equal(emptyItems.status, 400);

  const negativeQuantity = await fetch(`${baseUrl}/api/orders`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      ...body,
      items: [{ ...body.items[0], quantity: -1 }],
    }),
  });
  assert.equal(negativeQuantity.status, 400);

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
  const configuredItbisRate = await Configuration.getItbisRate();
  assert.equal(created.itbisPercentage, configuredItbisRate);
  const expectedItbisAmount =
    Math.round(
      (20.3 * (configuredItbisRate / 100) + Number.EPSILON) * 100,
    ) / 100;
  assert.equal(created.itbisAmount, expectedItbisAmount);
  assert.equal(created.total, 20.3 + expectedItbisAmount);
  createdOrderIds.push(created.id);
  clientOrderId = created.id;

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

  const secondResponse = await fetch(`${baseUrl}/api/orders`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      addressId: String(address._id),
      items: [{ productId: String(product._id), quantity: 1 }],
    }),
  });
  const secondOrder = await secondResponse.json();
  assert.equal(secondResponse.status, 201);
  secondClientOrderId = secondOrder.id;
  createdOrderIds.push(secondOrder.id);
});

test("Clients can list only their orders and get owned order details", async () => {
  const headers = { Authorization: `Bearer ${clientToken}` };
  const response = await fetch(
    `${baseUrl}/api/orders/my-orders?page=1&pageSize=1&status=Pending`,
    { headers },
  );
  const result = await response.json();
  assert.equal(response.status, 200);
  assert.equal(result.pagination.total, 2);
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].id, secondClientOrderId);
  assert.equal(result.items[0].status, "Pending");
  assert.equal(result.items[0].itemsCount, 1);
  assert.equal(typeof result.items[0].total, "number");
  assert.ok(Number.isFinite(Date.parse(result.items[0].createdAt)));
  assert.equal(result.items[0].commerce.name.startsWith("Order Shop"), true);
  assert.equal(result.items[0].commerce.logo, "/uploads/commerces/order-shop.png");

  const secondPageResponse = await fetch(
    `${baseUrl}/api/orders/my-orders?page=2&pageSize=1&status=Pending`,
    { headers },
  );
  const secondPage = await secondPageResponse.json();
  assert.equal(secondPageResponse.status, 200);
  assert.equal(secondPage.pagination.page, 2);
  assert.equal(secondPage.items[0].id, clientOrderId);
  assert.equal(secondPage.items[0].itemsCount, 2);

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

test("Commerce can assign an available delivery and Delivery can complete orders", async () => {
  const commerceHeaders = { Authorization: `Bearer ${commerceToken}` };
  const pendingOrderId = clientOrderId;
  const listResponse = await fetch(
    `${baseUrl}/api/orders/commerce?page=1&pageSize=10&status=Pending`,
    { headers: commerceHeaders },
  );
  const listResult = await listResponse.json();
  assert.equal(listResponse.status, 200);
  assert.equal(listResult.pagination.total, 2);
  assert.equal(listResult.items[0].status, "Pending");
  assert.equal(listResult.items[0].id, secondClientOrderId);
  assert.equal(listResult.items[1].id, clientOrderId);
  assert.ok(
    Date.parse(listResult.items[0].createdAt) >=
      Date.parse(listResult.items[1].createdAt),
  );

  const detailResponse = await fetch(
    `${baseUrl}/api/orders/commerce/${pendingOrderId}`,
    { headers: commerceHeaders },
  );
  const detail = await detailResponse.json();
  assert.equal(detailResponse.status, 200);
  assert.equal(detail.canAssignDelivery, true);

  assert.equal(
    (
      await fetch(`${baseUrl}/api/orders/commerce/not-an-id`, {
        headers: commerceHeaders,
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await fetch(`${baseUrl}/api/orders/commerce/${pendingOrderId}`, {
        headers: { Authorization: `Bearer ${secondCommerceToken}` },
      })
    ).status,
    404,
  );
  assert.equal(
    (
      await fetch(
        `${baseUrl}/api/orders/${pendingOrderId}/assign-delivery`,
        {
          method: "PATCH",
          headers: { Authorization: `Bearer ${secondCommerceToken}` },
        },
      )
    ).status,
    404,
  );

  await User.updateOne(
    { _id: availableDelivery._id },
    { $set: { isAvailable: false } },
  );
  const unavailableResponse = await fetch(
    `${baseUrl}/api/orders/${secondClientOrderId}/assign-delivery`,
    { method: "PATCH", headers: commerceHeaders },
  );
  assert.equal(unavailableResponse.status, 409);
  const unchangedOrder = await Order.findById(secondClientOrderId).lean();
  assert.equal(unchangedOrder.status, "Pending");
  assert.equal(unchangedOrder.deliveryId, null);
  await User.updateOne(
    { _id: availableDelivery._id },
    { $set: { isAvailable: true } },
  );

  const invalidAssignment = await fetch(
    `${baseUrl}/api/orders/not-an-id/assign-delivery`,
    { method: "PATCH", headers: commerceHeaders },
  );
  assert.equal(invalidAssignment.status, 400);

  const assignResponse = await fetch(
    `${baseUrl}/api/orders/${pendingOrderId}/assign-delivery`,
    { method: "PATCH", headers: commerceHeaders },
  );
  const assignedOrder = await assignResponse.json();
  assert.equal(assignResponse.status, 200);
  assert.equal(assignedOrder.status, "InProgress");
  assert.equal(assignedOrder.deliveryId, String(availableDelivery._id));
  assert.equal(assignedOrder.canAssignDelivery, false);
  assert.equal((await User.findById(availableDelivery._id)).isAvailable, false);
  assert.equal(
    (
      await fetch(
        `${baseUrl}/api/orders/${pendingOrderId}/assign-delivery`,
        { method: "PATCH", headers: commerceHeaders },
      )
    ).status,
    400,
  );

  const deliveryHeaders = { Authorization: `Bearer ${availableDeliveryToken}` };
  const deliveryListResponse = await fetch(
    `${baseUrl}/api/orders/delivery?status=InProgress`,
    { headers: deliveryHeaders },
  );
  const deliveryList = await deliveryListResponse.json();
  assert.equal(deliveryListResponse.status, 200);
  assert.equal(deliveryList.pagination.total, 1);
  const listedOrder = deliveryList.items.find((item) => item.id === pendingOrderId);
  assert.ok(listedOrder);
  assert.equal(listedOrder.addressSnapshot.street, "1 Main Street");

  const deliveryDetailResponse = await fetch(
    `${baseUrl}/api/orders/delivery/${pendingOrderId}`,
    { headers: deliveryHeaders },
  );
  const deliveryDetail = await deliveryDetailResponse.json();
  assert.equal(deliveryDetailResponse.status, 200);
  assert.equal(deliveryDetail.addressSnapshot.street, "1 Main Street");

  assert.equal(
    (
      await fetch(`${baseUrl}/api/orders/delivery/${pendingOrderId}`, {
        headers: { Authorization: `Bearer ${busyDeliveryToken}` },
      })
    ).status,
    404,
  );
  assert.equal(
    (
      await fetch(`${baseUrl}/api/orders/delivery/not-an-id`, {
        headers: deliveryHeaders,
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await fetch(`${baseUrl}/api/orders/${pendingOrderId}/complete`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${busyDeliveryToken}` },
      })
    ).status,
    404,
  );

  const completeResponse = await fetch(
    `${baseUrl}/api/orders/${pendingOrderId}/complete`,
    { method: "PATCH", headers: deliveryHeaders },
  );
  const completedOrder = await completeResponse.json();
  assert.equal(completeResponse.status, 200);
  assert.equal(completedOrder.status, "Completed");
  assert.equal(Object.hasOwn(completedOrder, "addressId"), false);
  assert.equal(Object.hasOwn(completedOrder, "addressSnapshot"), false);
  assert.equal((await User.findById(availableDelivery._id)).isAvailable, true);

  const completedDetailResponse = await fetch(
    `${baseUrl}/api/orders/delivery/${pendingOrderId}`,
    { headers: deliveryHeaders },
  );
  const completedDetail = await completedDetailResponse.json();
  assert.equal(completedDetailResponse.status, 200);
  assert.equal(Object.hasOwn(completedDetail, "addressId"), false);
  assert.equal(Object.hasOwn(completedDetail, "addressSnapshot"), false);
  assert.equal(Object.hasOwn(completedDetail, "address"), false);

  const completedListResponse = await fetch(
    `${baseUrl}/api/orders/delivery?status=Completed`,
    { headers: deliveryHeaders },
  );
  let completedList = await completedListResponse.json();
  assert.equal(completedList.pagination.total, 1);
  assert.equal(completedList.items[0].id, pendingOrderId);
  assert.equal(Object.hasOwn(completedList.items[0], "addressSnapshot"), false);

  assert.equal(
    (
      await fetch(`${baseUrl}/api/orders/${pendingOrderId}/complete`, {
        method: "PATCH",
        headers: deliveryHeaders,
      })
    ).status,
    400,
  );

  const commerceCompletedDetail = await fetch(
    `${baseUrl}/api/orders/commerce/${pendingOrderId}`,
    { headers: commerceHeaders },
  );
  assert.equal(
    (await commerceCompletedDetail.json()).canAssignDelivery,
    false,
  );

  const reassignResponse = await fetch(
    `${baseUrl}/api/orders/${secondClientOrderId}/assign-delivery`,
    { method: "PATCH", headers: commerceHeaders },
  );
  const reassignedOrder = await reassignResponse.json();
  assert.equal(reassignResponse.status, 200);
  assert.equal(reassignedOrder.status, "InProgress");
  assert.equal(reassignedOrder.deliveryId, String(availableDelivery._id));
  assert.equal((await User.findById(availableDelivery._id)).isAvailable, false);

  const secondCompleteResponse = await fetch(
    `${baseUrl}/api/orders/${secondClientOrderId}/complete`,
    { method: "PATCH", headers: deliveryHeaders },
  );
  assert.equal(secondCompleteResponse.status, 200);
  assert.equal((await User.findById(availableDelivery._id)).isAvailable, true);

  const allCompletedResponse = await fetch(
    `${baseUrl}/api/orders/delivery?status=Completed&page=1&pageSize=1`,
    { headers: deliveryHeaders },
  );
  completedList = await allCompletedResponse.json();
  assert.equal(completedList.pagination.total, 2);
  assert.equal(completedList.items[0].id, secondClientOrderId);
  assert.equal(completedList.items.length, 1);
});

test("Swagger /api/docs.json includes Client Orders routes", async () => {
  const response = await fetch(`${baseUrl}/api/docs.json`);
  const spec = await response.json();

  assert.equal(response.status, 200);
  assert.ok(spec.paths?.["/api/orders"]?.post);
  assert.ok(spec.paths?.["/api/orders/my-orders"]?.get);
  assert.ok(spec.paths?.["/api/orders/my-orders/{id}"]?.get);
  assert.ok(spec.paths?.["/api/orders/commerce"]?.get);
  assert.ok(spec.paths?.["/api/orders/commerce/{id}"]?.get);
  assert.ok(spec.paths?.["/api/orders/delivery"]?.get);
  assert.ok(spec.paths?.["/api/orders/delivery/{id}"]?.get);
  assert.ok(spec.paths?.["/api/orders/{id}/assign-delivery"]?.patch);
  assert.ok(spec.paths?.["/api/orders/{id}/complete"]?.patch);
});
