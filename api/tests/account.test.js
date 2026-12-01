import assert from "node:assert/strict";
import { once } from "node:events";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const tempUploadsDir = mkdtempSync(
  path.join(tmpdir(), "apicenar-account-uploads-"),
);
process.env.UPLOADS_DIR = tempUploadsDir;
process.env.MAIL_MODE = "mock";

const { connectDatabase, disconnectDatabase } = await import(
  "../src/config/database.js"
);
const { ensureUploadDirs } = await import("../src/middlewares/upload.js");
const { default: models } = await import("../src/models/index.js");
const { Commerce, CommerceType, Role, User } = models;
const { seedDatabase } = await import("../src/services/seeder.service.js");
const { USER_ROLES } = await import("../src/utils/constants.js");
const { signAccessToken } = await import("../src/utils/jwt.js");
const { default: app } = await import("../src/app.js");

let server;
let baseUrl;
let commerceType;
let clientUser;
let deliveryUser;
let commerceUser;
let secondaryAdminUser;
let commerceDoc;
let clientToken = "";
let deliveryToken = "";
let commerceToken = "";
let adminToken = "";

const createdUserIds = [];
const createdCommerceIds = [];
const createdCommerceTypeIds = [];

const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);

function seedUploadFile(folder, filename) {
  ensureUploadDirs();
  writeFileSync(path.join(tempUploadsDir, folder, filename), TINY_PNG);
  return `/uploads/${folder}/${filename}`;
}

function webUploadToDiskPath(webPath) {
  const relative = webPath.replace(/^\/uploads\//, "");
  return path.join(tempUploadsDir, relative);
}

function buildImageBlob(filename = "image.png") {
  return {
    blob: new Blob([TINY_PNG], { type: "image/png" }),
    filename,
  };
}

before(async () => {
  ensureUploadDirs();
  await connectDatabase();
  await seedDatabase();

  const [adminRole, clientRole, deliveryRole, commerceRole] = await Promise.all([
    Role.findOne({ name: USER_ROLES.ADMIN }),
    Role.findOne({ name: USER_ROLES.CLIENT }),
    Role.findOne({ name: USER_ROLES.DELIVERY }),
    Role.findOne({ name: USER_ROLES.COMMERCE }),
  ]);

  const suffix = `${Date.now()}_${process.pid}`;

  commerceType = await CommerceType.create({
    name: `AccType_${suffix}`,
    description: "Account test commerce type",
    icon: "/uploads/commerce-types/acc-type.png",
    isActive: true,
  });
  createdCommerceTypeIds.push(commerceType._id);

  const initialClientImg = seedUploadFile(
    "profiles",
    `initial-client-${suffix}.png`,
  );
  const initialDeliveryImg = seedUploadFile(
    "profiles",
    `initial-delivery-${suffix}.png`,
  );
  const initialCommerceLogo = seedUploadFile(
    "commerces",
    `initial-logo-${suffix}.png`,
  );

  clientUser = await User.create({
    firstName: "Maria",
    lastName: "Perez",
    userName: `acc_client_${suffix}`,
    email: `acc_client_${suffix}@test.local`,
    phone: "8095553001",
    profileImage: initialClientImg,
    password: "Password123!",
    roleId: clientRole._id,
    role: USER_ROLES.CLIENT,
    isActive: true,
  });

  deliveryUser = await User.create({
    firstName: "Pedro",
    lastName: "Gomez",
    userName: `acc_delivery_${suffix}`,
    email: `acc_delivery_${suffix}@test.local`,
    phone: "8095553002",
    profileImage: initialDeliveryImg,
    password: "Password123!",
    roleId: deliveryRole._id,
    role: USER_ROLES.DELIVERY,
    isActive: true,
    isAvailable: true,
  });

  commerceUser = await User.create({
    userName: `acc_commerce_${suffix}`,
    email: `acc_commerce_${suffix}@test.local`,
    phone: "8095553003",
    password: "Password123!",
    roleId: commerceRole._id,
    role: USER_ROLES.COMMERCE,
    isActive: true,
  });

  commerceDoc = await Commerce.create({
    userId: commerceUser._id,
    commerceTypeId: commerceType._id,
    name: `Acc Store ${suffix}`,
    description: "Store description",
    phone: "8095553003",
    openingTime: "08:00",
    closingTime: "20:00",
    logo: initialCommerceLogo,
  });

  secondaryAdminUser = await User.create({
    firstName: "Sec",
    lastName: "Admin",
    userName: `acc_admin_${suffix}`,
    email: `acc_admin_${suffix}@test.local`,
    phone: "8095553004",
    password: "Password123!",
    roleId: adminRole._id,
    role: USER_ROLES.ADMIN,
    isActive: true,
    isDefaultAdmin: false,
  });

  createdUserIds.push(
    clientUser._id,
    deliveryUser._id,
    commerceUser._id,
    secondaryAdminUser._id,
  );
  createdCommerceIds.push(commerceDoc._id);

  clientToken = signAccessToken({
    sub: String(clientUser._id),
    role: USER_ROLES.CLIENT,
    userName: clientUser.userName,
  }).token;
  deliveryToken = signAccessToken({
    sub: String(deliveryUser._id),
    role: USER_ROLES.DELIVERY,
    userName: deliveryUser.userName,
  }).token;
  commerceToken = signAccessToken({
    sub: String(commerceUser._id),
    role: USER_ROLES.COMMERCE,
    userName: commerceUser.userName,
  }).token;
  adminToken = signAccessToken({
    sub: String(secondaryAdminUser._id),
    role: USER_ROLES.ADMIN,
    userName: secondaryAdminUser.userName,
  }).token;

  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (createdCommerceIds.length) {
    await Commerce.deleteMany({ _id: { $in: createdCommerceIds } });
  }
  if (createdUserIds.length) {
    await User.deleteMany({ _id: { $in: createdUserIds } });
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

test("GET and PATCH /api/account/me require JWT (401)", async () => {
  const getRes = await fetch(`${baseUrl}/api/account/me`);
  assert.equal(getRes.status, 401);

  const patchRes = await fetch(`${baseUrl}/api/account/me`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ firstName: "NoAuth" }),
  });
  assert.equal(patchRes.status, 401);
});

test("GET /api/account/me returns role-specific sanitized profiles", async () => {
  const clientRes = await fetch(`${baseUrl}/api/account/me`, {
    headers: { Authorization: `Bearer ${clientToken}` },
  });
  const clientBody = await clientRes.json();
  assert.equal(clientRes.status, 200);
  assert.equal(clientBody.id, String(clientUser._id));
  assert.equal(clientBody.role, USER_ROLES.CLIENT);
  assert.equal(clientBody.password, undefined);
  assert.equal(clientBody.isAvailable, undefined);
  assert.equal(clientBody.commerce, undefined);

  const deliveryRes = await fetch(`${baseUrl}/api/account/me`, {
    headers: { Authorization: `Bearer ${deliveryToken}` },
  });
  const deliveryBody = await deliveryRes.json();
  assert.equal(deliveryRes.status, 200);
  assert.equal(deliveryBody.role, USER_ROLES.DELIVERY);
  assert.equal(deliveryBody.isAvailable, true);

  const commerceRes = await fetch(`${baseUrl}/api/account/me`, {
    headers: { Authorization: `Bearer ${commerceToken}` },
  });
  const commerceBody = await commerceRes.json();
  assert.equal(commerceRes.status, 200);
  assert.equal(commerceBody.role, USER_ROLES.COMMERCE);
  assert.equal(commerceBody.commerce.id, String(commerceDoc._id));
  assert.equal(commerceBody.commerce.commerceType.id, String(commerceType._id));
  assert.equal(commerceBody.commerce.commerceType.name, commerceType.name);

  const adminRes = await fetch(`${baseUrl}/api/account/me`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const adminBody = await adminRes.json();
  assert.equal(adminRes.status, 200);
  assert.equal(adminBody.role, USER_ROLES.ADMIN);
  assert.equal(adminBody.password, undefined);
});

test("PATCH /api/account/me updates Client and Delivery profiles with and without profileImage and removes previous file", async () => {
  const previousClientImg = clientUser.profileImage;
  assert.equal(existsSync(webUploadToDiskPath(previousClientImg)), true);

  // Update Client without file
  const noFileForm = new FormData();
  noFileForm.append("firstName", "MariaUpdated");
  noFileForm.append("lastName", "PerezUpdated");
  noFileForm.append("phone", "8095554001");

  const noFileRes = await fetch(`${baseUrl}/api/account/me`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${clientToken}` },
    body: noFileForm,
  });
  const noFileBody = await noFileRes.json();
  assert.equal(noFileRes.status, 200);
  assert.equal(noFileBody.firstName, "MariaUpdated");
  assert.equal(noFileBody.lastName, "PerezUpdated");
  assert.equal(noFileBody.phone, "8095554001");
  assert.equal(noFileBody.profileImage, previousClientImg);
  assert.equal(existsSync(webUploadToDiskPath(previousClientImg)), true);

  // Update Client with new profileImage -> old file removed
  const withFileForm = new FormData();
  const newClientImg = buildImageBlob("new-client.png");
  withFileForm.append("firstName", "MariaFinal");
  withFileForm.append("profileImage", newClientImg.blob, newClientImg.filename);

  const withFileRes = await fetch(`${baseUrl}/api/account/me`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${clientToken}` },
    body: withFileForm,
  });
  const withFileBody = await withFileRes.json();
  assert.equal(withFileRes.status, 200);
  assert.equal(withFileBody.firstName, "MariaFinal");
  assert.match(withFileBody.profileImage, /^\/uploads\/profiles\//);
  assert.notEqual(withFileBody.profileImage, previousClientImg);
  assert.equal(existsSync(webUploadToDiskPath(previousClientImg)), false);
  assert.equal(existsSync(webUploadToDiskPath(withFileBody.profileImage)), true);

  // Update Delivery profile with new profileImage
  const previousDeliveryImg = deliveryUser.profileImage;
  const deliveryForm = new FormData();
  const newDeliveryImg = buildImageBlob("new-delivery.png");
  deliveryForm.append("firstName", "PedroUpdated");
  deliveryForm.append("phone", "8095554002");
  deliveryForm.append(
    "profileImage",
    newDeliveryImg.blob,
    newDeliveryImg.filename,
  );

  const deliveryRes = await fetch(`${baseUrl}/api/account/me`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${deliveryToken}` },
    body: deliveryForm,
  });
  const deliveryBody = await deliveryRes.json();
  assert.equal(deliveryRes.status, 200);
  assert.equal(deliveryBody.firstName, "PedroUpdated");
  assert.equal(deliveryBody.isAvailable, true);
  assert.equal(existsSync(webUploadToDiskPath(previousDeliveryImg)), false);
  assert.equal(existsSync(webUploadToDiskPath(deliveryBody.profileImage)), true);
});

test("PATCH /api/account/me updates Commerce profile, deletes old logo, rejects duplicate email (409) and invalid schedule (400)", async () => {
  const previousLogo = commerceDoc.logo;
  assert.equal(existsSync(webUploadToDiskPath(previousLogo)), true);

  // Invalid schedule -> 400 and cleans up uploaded logo
  const logosBeforeInvalid = readdirSync(
    path.join(tempUploadsDir, "commerces"),
  ).length;
  const invalidScheduleForm = new FormData();
  const badScheduleLogo = buildImageBlob("bad-schedule.png");
  invalidScheduleForm.append("openingTime", "25:99");
  invalidScheduleForm.append("logo", badScheduleLogo.blob, badScheduleLogo.filename);

  const invalidScheduleRes = await fetch(`${baseUrl}/api/account/me`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${commerceToken}` },
    body: invalidScheduleForm,
  });
  assert.equal(invalidScheduleRes.status, 400);
  assert.equal(
    readdirSync(path.join(tempUploadsDir, "commerces")).length,
    logosBeforeInvalid,
  );

  // Duplicate email -> 409 and cleans up uploaded logo
  const dupEmailForm = new FormData();
  const dupEmailLogo = buildImageBlob("dup-email.png");
  dupEmailForm.append("email", clientUser.email);
  dupEmailForm.append("logo", dupEmailLogo.blob, dupEmailLogo.filename);

  const dupEmailRes = await fetch(`${baseUrl}/api/account/me`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${commerceToken}` },
    body: dupEmailForm,
  });
  assert.equal(dupEmailRes.status, 409);
  assert.equal(
    readdirSync(path.join(tempUploadsDir, "commerces")).length,
    logosBeforeInvalid,
  );

  // Valid update without logo
  const updateNoLogoForm = new FormData();
  updateNoLogoForm.append("phone", "8095554003");
  updateNoLogoForm.append("openingTime", "09:30");
  updateNoLogoForm.append("closingTime", "21:45");

  const noLogoRes = await fetch(`${baseUrl}/api/account/me`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${commerceToken}` },
    body: updateNoLogoForm,
  });
  const noLogoBody = await noLogoRes.json();
  assert.equal(noLogoRes.status, 200);
  assert.equal(noLogoBody.phone, "8095554003");
  assert.equal(noLogoBody.commerce.phone, "8095554003");
  assert.equal(noLogoBody.commerce.openingTime, "09:30");
  assert.equal(noLogoBody.commerce.closingTime, "21:45");
  assert.equal(noLogoBody.commerce.logo, previousLogo);

  // Valid update with new email and new logo -> previous logo removed
  const updatedEmail = `updated_commerce_${Date.now()}@test.local`;
  const withLogoForm = new FormData();
  const newLogo = buildImageBlob("new-logo.png");
  withLogoForm.append("email", updatedEmail);
  withLogoForm.append("logo", newLogo.blob, newLogo.filename);

  const withLogoRes = await fetch(`${baseUrl}/api/account/me`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${commerceToken}` },
    body: withLogoForm,
  });
  const withLogoBody = await withLogoRes.json();
  assert.equal(withLogoRes.status, 200);
  assert.equal(withLogoBody.email, updatedEmail);
  assert.match(withLogoBody.commerce.logo, /^\/uploads\/commerces\//);
  assert.notEqual(withLogoBody.commerce.logo, previousLogo);
  assert.equal(existsSync(webUploadToDiskPath(previousLogo)), false);
  assert.equal(
    existsSync(webUploadToDiskPath(withLogoBody.commerce.logo)),
    true,
  );
});

test("Swagger /api/docs.json includes GET and PATCH /api/account/me", async () => {
  const res = await fetch(`${baseUrl}/api/docs.json`);
  const spec = await res.json();

  assert.equal(res.status, 200);
  assert.ok(spec.paths?.["/api/account/me"]?.get);
  assert.ok(spec.paths?.["/api/account/me"]?.patch);
});
