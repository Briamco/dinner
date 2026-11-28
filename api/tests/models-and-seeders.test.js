import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const tempUploadsDir = mkdtempSync(path.join(tmpdir(), "apicenar-models-uploads-"));
process.env.UPLOADS_DIR = tempUploadsDir;
process.env.MAIL_MODE = "mock";

const { connectDatabase, disconnectDatabase, mongoose } = await import(
  "../src/config/database.js"
);
const { defaultAdminConfig } = await import("../src/config/env.js");
const { ensureUploadDirs } = await import("../src/middlewares/upload.js");
const { default: models } = await import("../src/models/index.js");
const {
  Address,
  Category,
  Commerce,
  CommerceType,
  Configuration,
  Favorite,
  Order,
  Product,
  Role,
  User,
} = models;
const { seedDatabase } = await import("../src/services/seeder.service.js");
const { deleteCommerceTypeCascade } = await import(
  "../src/services/commerceType.service.js"
);
const {
  assertAccountIsActive,
  assertProductsBelongToSameCommerce,
  assertUserCanBeModified,
  calculateOrderTotals,
  formatOrderForDelivery,
} = await import("../src/services/businessRules.service.js");
const { ORDER_STATUSES, USER_ROLES } = await import("../src/utils/constants.js");
const { comparePassword } = await import("../src/utils/password.js");

const testDbName = `apicenar_test_${Date.now()}_${process.pid}`;
const testDbUri = `mongodb://127.0.0.1:27017/${testDbName}`;

function createDummyUpload(folder, filename) {
  ensureUploadDirs();
  writeFileSync(path.join(tempUploadsDir, folder, filename), "test-image");
  return `/uploads/${folder}/${filename}`;
}

before(async () => {
  await connectDatabase(testDbUri);
  await Promise.all([
    Role.createIndexes(),
    User.createIndexes(),
    CommerceType.createIndexes(),
    Commerce.createIndexes(),
    Category.createIndexes(),
    Product.createIndexes(),
    Address.createIndexes(),
    Favorite.createIndexes(),
    Configuration.createIndexes(),
    Order.createIndexes(),
  ]);
});

after(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await disconnectDatabase();
  }
  rmSync(tempUploadsDir, { recursive: true, force: true });
});

test("models/index.js autocarga los 10 modelos sin colisiones", () => {
  const expectedModels = [
    "Role",
    "User",
    "CommerceType",
    "Commerce",
    "Category",
    "Product",
    "Address",
    "Favorite",
    "Configuration",
    "Order",
  ];
  for (const name of expectedModels) {
    assert.ok(models[name], `Debe existir el modelo ${name}`);
    assert.equal(models[name].modelName, name);
  }
});

test("seedDatabase es idempotente y crea 4 roles, Admin por defecto e ITBIS=18", async () => {
  const firstRun = await seedDatabase();
  assert.equal(firstRun.defaultAdmin.created, true);
  assert.equal(await Role.countDocuments(), 4);

  const adminWithSecret = await User.findById(firstRun.defaultAdmin.user._id).select(
    "+password",
  );
  assert.equal(adminWithSecret.role, USER_ROLES.ADMIN);
  assert.equal(adminWithSecret.isActive, true);
  assert.equal(adminWithSecret.isDefaultAdmin, true);
  assert.equal(
    await comparePassword(defaultAdminConfig.password, adminWithSecret.password),
    true,
  );

  assert.equal(await Configuration.getItbisRate(), 18);

  await Configuration.findOneAndUpdate({ key: "ITBIS" }, { value: "16" });

  const secondRun = await seedDatabase();
  assert.equal(secondRun.defaultAdmin.created, false);
  assert.equal(await Role.countDocuments(), 4);
  assert.equal(await User.countDocuments({ isDefaultAdmin: true }), 1);
  assert.equal(await Configuration.getItbisRate(), 16);

  await Configuration.findOneAndUpdate({ key: "ITBIS" }, { value: "18" });
});

test("Admin por defecto es inmutable e imposible de eliminar", async () => {
  const defaultAdmin = await User.findOne({ isDefaultAdmin: true });
  assert.ok(defaultAdmin);

  defaultAdmin.firstName = "Hackeado";
  await assert.rejects(
    () => defaultAdmin.save(),
    (err) => err.statusCode === 403,
  );

  await assert.rejects(
    () => User.updateOne({ _id: defaultAdmin._id }, { $set: { isActive: false } }),
    (err) => err.statusCode === 403,
  );

  await assert.rejects(
    () =>
      User.findOneAndUpdate(
        { _id: defaultAdmin._id },
        { $set: { email: "otro@eventia.com.do" } },
      ),
    (err) => err.statusCode === 403,
  );

  await assert.rejects(
    () => User.deleteOne({ _id: defaultAdmin._id }),
    (err) => err.statusCode === 403,
  );

  await assert.rejects(
    () => defaultAdmin.deleteOne(),
    (err) => err.statusCode === 403,
  );
});

test("Restricciones e índices únicos de User, Commerce, Favorite, Configuration, Address y Order", async () => {
  const client = await User.create({
    firstName: "Ana",
    lastName: "Gómez",
    userName: "ana.client",
    email: "ana@eventia.com.do",
    password: "Password123!",
    phone: "8091112233",
    role: USER_ROLES.CLIENT,
    isActive: true,
  });
  assert.ok(client.roleId);
  assert.equal(client.toJSON().password, undefined);

  await assert.rejects(
    () =>
      User.create({
        firstName: "Ana2",
        lastName: "Otra",
        userName: "ANA.CLIENT",
        email: "ana2@eventia.com.do",
        password: "Password123!",
        phone: "8091112234",
        role: USER_ROLES.CLIENT,
      }),
    (err) => err.code === 11000,
  );

  await assert.rejects(
    () =>
      User.create({
        firstName: "Ana3",
        lastName: "Otra",
        userName: "ana.other",
        email: "ANA@eventia.com.do",
        password: "Password123!",
        phone: "8091112235",
        role: USER_ROLES.CLIENT,
      }),
    (err) => err.code === 11000,
  );

  const type = await CommerceType.create({
    name: "Restaurante Índice",
    description: "Comida",
    icon: "/uploads/commerce-types/rest.png",
  });

  const commerceOwner = await User.create({
    userName: "owner.idx",
    email: "owner.idx@eventia.com.do",
    password: "Password123!",
    phone: "8092223344",
    role: USER_ROLES.COMMERCE,
    isActive: true,
  });

  const commerce = await Commerce.create({
    userId: commerceOwner._id,
    commerceTypeId: type._id,
    name: "Pizzería Central",
    phone: "8092223344",
    openingTime: "09:00",
    closingTime: "22:00",
    logo: "/uploads/commerces/logo.png",
  });

  await assert.rejects(
    () =>
      Commerce.create({
        userId: commerceOwner._id,
        commerceTypeId: type._id,
        name: "Segundo Comercio",
        phone: "8092223345",
        openingTime: "09:00",
        closingTime: "22:00",
        logo: "/uploads/commerces/logo2.png",
      }),
    (err) => err.code === 11000,
  );

  await Favorite.create({ clientId: client._id, commerceId: commerce._id });
  await assert.rejects(
    () => Favorite.create({ clientId: client._id, commerceId: commerce._id }),
    (err) => err.code === 11000,
  );

  await assert.rejects(() =>
    Configuration.create({
      key: "ITBIS",
      value: "18",
      type: "number",
    }),
  );

  await assert.rejects(
    () =>
      Configuration.create({
        key: "BAD_BOOL",
        value: "not-a-bool",
        type: "boolean",
      }),
    (err) => err.name === "ValidationError",
  );

  const address = await Address.create({
    clientId: client._id,
    label: "Casa",
    street: "Calle 27 #10",
    sector: "Mirador Norte",
    city: "Santo Domingo",
    reference: "Apt 3B",
  });
  assert.match(address.description, /Calle 27 #10/);

  const category = await Category.create({
    name: "Pizzas",
    description: "Artesanales",
    commerceId: commerce._id,
  });
  const product = await Product.create({
    name: "Margarita",
    description: "Clásica",
    price: 450,
    image: "/uploads/products/pizza.png",
    categoryId: category._id,
    commerceId: commerce._id,
  });

  const delivery = await User.create({
    firstName: "Luis",
    lastName: "Repartidor",
    userName: "luis.delivery",
    email: "luis.delivery@eventia.com.do",
    password: "Password123!",
    phone: "8093334455",
    role: USER_ROLES.DELIVERY,
    isActive: true,
    isAvailable: false,
  });

  await Order.create({
    clientId: client._id,
    commerceId: commerce._id,
    deliveryId: delivery._id,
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
    subtotal: 450,
    itbisPercentage: 18,
    itbisAmount: 81,
    total: 531,
    status: ORDER_STATUSES.IN_PROGRESS,
    assignedAt: new Date(),
  });

  await assert.rejects(
    () =>
      Order.create({
        clientId: client._id,
        commerceId: commerce._id,
        deliveryId: delivery._id,
        addressId: address._id,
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
        subtotal: 450,
        itbisPercentage: 18,
        itbisAmount: 81,
        total: 531,
        status: ORDER_STATUSES.IN_PROGRESS,
        assignedAt: new Date(),
      }),
    (err) => err.code === 11000,
  );

  const completedOrder = await Order.create({
    clientId: client._id,
    commerceId: commerce._id,
    deliveryId: delivery._id,
    addressId: address._id,
    addressSnapshot: { label: "Casa", description: "Calle 27 #10" },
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
    subtotal: 450,
    itbisPercentage: 18,
    itbisAmount: 81,
    total: 531,
    status: ORDER_STATUSES.COMPLETED,
    completedAt: new Date(),
  });

  const formattedCompleted = formatOrderForDelivery(completedOrder);
  assert.equal(formattedCompleted.addressId, undefined);
  assert.equal(formattedCompleted.addressSnapshot, undefined);
});

test("businessRules.service valida totales, comercio único, cuenta activa y protección admin", async () => {
  const totals = calculateOrderTotals(
    [
      { productId: "1", unitPrice: 100, quantity: 2 },
      { productId: "2", unitPrice: 50, quantity: 1 },
    ],
    18,
  );
  assert.equal(totals.subtotal, 250);
  assert.equal(totals.itbisAmount, 45);
  assert.equal(totals.total, 295);

  assert.throws(
    () =>
      assertProductsBelongToSameCommerce([
        { commerceId: "c1", isActive: true },
        { commerceId: "c2", isActive: true },
      ]),
    (err) => err.statusCode === 400,
  );

  assert.throws(
    () => assertAccountIsActive({ isActive: false }),
    (err) => err.statusCode === 401,
  );

  const defaultAdmin = await User.findOne({ isDefaultAdmin: true });
  assert.throws(
    () => assertUserCanBeModified(defaultAdmin, "other-admin-id"),
    (err) => err.statusCode === 403,
  );

  assert.throws(
    () =>
      assertUserCanBeModified(
        { _id: "admin-2", isDefaultAdmin: false },
        "admin-2",
      ),
    (err) => err.statusCode === 403,
  );
});

test("deleteCommerceTypeCascade realiza hard delete completo en cascada sin afectar otros tipos", async () => {
  await assert.rejects(
    () => deleteCommerceTypeCascade(new mongoose.Types.ObjectId().toString()),
    (err) => err.statusCode === 404,
  );

  const typeAIcon = createDummyUpload("commerce-types", "type-a.png");
  const typeBIcon = createDummyUpload("commerce-types", "type-b.png");
  const commerceALogo = createDummyUpload("commerces", "com-a.png");
  const commerceBLogo = createDummyUpload("commerces", "com-b.png");
  const productAImg = createDummyUpload("products", "prod-a.png");
  const productBImg = createDummyUpload("products", "prod-b.png");

  const typeA = await CommerceType.create({
    name: "Tipo A Cascada",
    description: "Será eliminado",
    icon: typeAIcon,
  });
  const typeB = await CommerceType.create({
    name: "Tipo B Intacto",
    description: "Permanece",
    icon: typeBIcon,
  });

  const userComA = await User.create({
    userName: "com.a.cascade",
    email: "com.a.cascade@eventia.com.do",
    password: "Password123!",
    phone: "8094440001",
    role: USER_ROLES.COMMERCE,
    isActive: true,
  });
  const userComB = await User.create({
    userName: "com.b.cascade",
    email: "com.b.cascade@eventia.com.do",
    password: "Password123!",
    phone: "8094440002",
    role: USER_ROLES.COMMERCE,
    isActive: true,
  });

  const comA = await Commerce.create({
    userId: userComA._id,
    commerceTypeId: typeA._id,
    name: "Comercio A",
    phone: "8094440001",
    openingTime: "08:00",
    closingTime: "20:00",
    logo: commerceALogo,
  });
  const comB = await Commerce.create({
    userId: userComB._id,
    commerceTypeId: typeB._id,
    name: "Comercio B",
    phone: "8094440002",
    openingTime: "08:00",
    closingTime: "20:00",
    logo: commerceBLogo,
  });

  const catA = await Category.create({
    name: "Cat A",
    description: "Desc A",
    commerceId: comA._id,
  });
  const catB = await Category.create({
    name: "Cat B",
    description: "Desc B",
    commerceId: comB._id,
  });

  const prodA = await Product.create({
    name: "Prod A",
    description: "Desc Prod A",
    price: 200,
    image: productAImg,
    categoryId: catA._id,
    commerceId: comA._id,
  });
  const prodB = await Product.create({
    name: "Prod B",
    description: "Desc Prod B",
    price: 300,
    image: productBImg,
    categoryId: catB._id,
    commerceId: comB._id,
  });

  const client = await User.findOne({ role: USER_ROLES.CLIENT });
  const address = await Address.findOne({ clientId: client._id });

  const deliveryCascade = await User.create({
    firstName: "Carlos",
    lastName: "Cascada",
    userName: "carlos.cascade",
    email: "carlos.cascade@eventia.com.do",
    password: "Password123!",
    phone: "8095550001",
    role: USER_ROLES.DELIVERY,
    isActive: true,
    isAvailable: false,
  });

  await Favorite.create({ clientId: client._id, commerceId: comA._id });
  await Favorite.create({ clientId: client._id, commerceId: comB._id });

  await Order.create({
    clientId: client._id,
    commerceId: comA._id,
    deliveryId: deliveryCascade._id,
    addressId: address._id,
    items: [
      {
        productId: prodA._id,
        name: prodA.name,
        image: prodA.image,
        unitPrice: prodA.price,
        quantity: 1,
        lineTotal: prodA.price,
      },
    ],
    subtotal: 200,
    itbisPercentage: 18,
    itbisAmount: 36,
    total: 236,
    status: ORDER_STATUSES.IN_PROGRESS,
    assignedAt: new Date(),
  });

  await Order.create({
    clientId: client._id,
    commerceId: comB._id,
    addressId: address._id,
    items: [
      {
        productId: prodB._id,
        name: prodB.name,
        image: prodB.image,
        unitPrice: prodB.price,
        quantity: 1,
        lineTotal: prodB.price,
      },
    ],
    subtotal: 300,
    itbisPercentage: 18,
    itbisAmount: 54,
    total: 354,
    status: ORDER_STATUSES.PENDING,
  });

  const result = await deleteCommerceTypeCascade(typeA._id.toString());
  assert.equal(result.deletedCounts.commerceTypes, 1);
  assert.equal(result.deletedCounts.commerces, 1);
  assert.equal(result.deletedCounts.commerceUsers, 1);
  assert.equal(result.deletedCounts.categories, 1);
  assert.equal(result.deletedCounts.products, 1);
  assert.equal(result.deletedCounts.orders, 1);
  assert.equal(result.deletedCounts.favorites, 1);
  assert.equal(result.deletedCounts.releasedDeliveries, 1);

  assert.equal(await CommerceType.findById(typeA._id), null);
  assert.equal(await Commerce.findById(comA._id), null);
  assert.equal(await User.findById(userComA._id), null);
  assert.equal(await Category.findById(catA._id), null);
  assert.equal(await Product.findById(prodA._id), null);
  assert.equal(await Order.countDocuments({ commerceId: comA._id }), 0);
  assert.equal(await Favorite.countDocuments({ commerceId: comA._id }), 0);

  const releasedDelivery = await User.findById(deliveryCascade._id);
  assert.equal(releasedDelivery.isAvailable, true);

  assert.ok(await CommerceType.findById(typeB._id));
  assert.ok(await Commerce.findById(comB._id));
  assert.ok(await User.findById(userComB._id));
  assert.ok(await Category.findById(catB._id));
  assert.ok(await Product.findById(prodB._id));
  assert.equal(await Order.countDocuments({ commerceId: comB._id }), 1);
  assert.equal(await Favorite.countDocuments({ commerceId: comB._id }), 1);
  assert.ok(await User.findOne({ isDefaultAdmin: true }));

  assert.equal(existsSync(path.join(tempUploadsDir, "commerce-types", "type-a.png")), false);
  assert.equal(existsSync(path.join(tempUploadsDir, "commerces", "com-a.png")), false);
  assert.equal(existsSync(path.join(tempUploadsDir, "products", "prod-a.png")), false);
  assert.equal(existsSync(path.join(tempUploadsDir, "commerce-types", "type-b.png")), true);
  assert.equal(existsSync(path.join(tempUploadsDir, "commerces", "com-b.png")), true);
  assert.equal(existsSync(path.join(tempUploadsDir, "products", "prod-b.png")), true);
});
