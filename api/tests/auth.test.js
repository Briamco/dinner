import assert from "node:assert/strict";
import { once } from "node:events";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const tempUploadsDir = mkdtempSync(path.join(tmpdir(), "apicenar-auth-uploads-"));
process.env.UPLOADS_DIR = tempUploadsDir;
process.env.MAIL_MODE = "mock";

const { connectDatabase, disconnectDatabase } = await import(
  "../src/config/database.js"
);
const { ensureUploadDirs } = await import("../src/middlewares/upload.js");
const { default: models } = await import("../src/models/index.js");
const { Commerce, CommerceType, User } = models;
const { seedDatabase } = await import("../src/services/seeder.service.js");
const { USER_ROLES } = await import("../src/utils/constants.js");
const { verifyAccessToken } = await import("../src/utils/jwt.js");
const { default: app } = await import("../src/app.js");

let server;
let baseUrl;
let activeCommerceType;
let inactiveCommerceType;

const createdUserIds = [];
const createdCommerceIds = [];
const createdCommerceTypeIds = [];

const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);

function buildImageBlob(filename = "avatar.png") {
  return {
    blob: new Blob([TINY_PNG], { type: "image/png" }),
    filename,
  };
}

function webUploadToDiskPath(webPath) {
  const relative = webPath.replace(/^\/uploads\//, "");
  return path.join(tempUploadsDir, relative);
}

before(async () => {
  ensureUploadDirs();
  await connectDatabase();
  await seedDatabase();

  const suffix = `${Date.now()}_${process.pid}`;
  activeCommerceType = await CommerceType.create({
    name: `AuthActiveType_${suffix}`,
    description: "Active type for auth tests",
    icon: "/uploads/commerce-types/auth-active.png",
    isActive: true,
  });
  inactiveCommerceType = await CommerceType.create({
    name: `AuthInactiveType_${suffix}`,
    description: "Inactive type for auth tests",
    icon: "/uploads/commerce-types/auth-inactive.png",
    isActive: false,
  });
  createdCommerceTypeIds.push(activeCommerceType._id, inactiveCommerceType._id);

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

test("POST /api/auth/register-* validates required files and payload fields (400)", async () => {
  const suffix = `${Date.now()}_${process.pid}_val`;

  const missingProfileForm = new FormData();
  missingProfileForm.append("firstName", "Ana");
  missingProfileForm.append("lastName", "Gomez");
  missingProfileForm.append("userName", `no_img_${suffix}`);
  missingProfileForm.append("email", `no_img_${suffix}@test.local`);
  missingProfileForm.append("password", "Password123!");
  missingProfileForm.append("confirmPassword", "Password123!");
  missingProfileForm.append("phone", "8095550001");

  const missingProfileRes = await fetch(`${baseUrl}/api/auth/register-client`, {
    method: "POST",
    body: missingProfileForm,
  });
  assert.equal(missingProfileRes.status, 400);

  const mismatchForm = new FormData();
  const { blob, filename } = buildImageBlob("mismatch.png");
  mismatchForm.append("firstName", "Ana");
  mismatchForm.append("lastName", "Gomez");
  mismatchForm.append("userName", `mismatch_${suffix}`);
  mismatchForm.append("email", `mismatch_${suffix}@test.local`);
  mismatchForm.append("password", "Password123!");
  mismatchForm.append("confirmPassword", "Different123!");
  mismatchForm.append("phone", "8095550001");
  mismatchForm.append("profileImage", blob, filename);

  const mismatchRes = await fetch(`${baseUrl}/api/auth/register-delivery`, {
    method: "POST",
    body: mismatchForm,
  });
  assert.equal(mismatchRes.status, 400);
  // Ensure failed validation cleaned up the uploaded file
  assert.equal(readdirSync(path.join(tempUploadsDir, "profiles")).length, 0);

  const missingLogoForm = new FormData();
  missingLogoForm.append("userName", `no_logo_${suffix}`);
  missingLogoForm.append("email", `no_logo_${suffix}@test.local`);
  missingLogoForm.append("password", "Password123!");
  missingLogoForm.append("confirmPassword", "Password123!");
  missingLogoForm.append("name", "No Logo Store");
  missingLogoForm.append("phone", "8095550002");
  missingLogoForm.append("openingTime", "08:00");
  missingLogoForm.append("closingTime", "22:00");
  missingLogoForm.append("commerceTypeId", String(activeCommerceType._id));

  const missingLogoRes = await fetch(`${baseUrl}/api/auth/register-commerce`, {
    method: "POST",
    body: missingLogoForm,
  });
  assert.equal(missingLogoRes.status, 400);

  const inactiveTypeForm = new FormData();
  const logoImg = buildImageBlob("inactive-type-logo.png");
  inactiveTypeForm.append("userName", `inactive_type_${suffix}`);
  inactiveTypeForm.append("email", `inactive_type_${suffix}@test.local`);
  inactiveTypeForm.append("password", "Password123!");
  inactiveTypeForm.append("confirmPassword", "Password123!");
  inactiveTypeForm.append("name", "Inactive Type Store");
  inactiveTypeForm.append("phone", "8095550003");
  inactiveTypeForm.append("openingTime", "08:00");
  inactiveTypeForm.append("closingTime", "22:00");
  inactiveTypeForm.append("commerceTypeId", String(inactiveCommerceType._id));
  inactiveTypeForm.append("logo", logoImg.blob, logoImg.filename);

  const inactiveTypeRes = await fetch(`${baseUrl}/api/auth/register-commerce`, {
    method: "POST",
    body: inactiveTypeForm,
  });
  assert.equal(inactiveTypeRes.status, 400);
  assert.equal(readdirSync(path.join(tempUploadsDir, "commerces")).length, 0);
});

test("POST /api/auth/register-client, register-delivery, and register-commerce create inactive users and reject duplicates (409)", async () => {
  const suffix = `${Date.now()}_${process.pid}_reg`;

  // 1. Register Client
  const clientForm = new FormData();
  const clientImg = buildImageBlob("client.png");
  clientForm.append("firstName", "Client");
  clientForm.append("lastName", "Tester");
  clientForm.append("userName", `auth_client_${suffix}`);
  clientForm.append("email", `auth_client_${suffix}@test.local`);
  clientForm.append("password", "Password123!");
  clientForm.append("confirmPassword", "Password123!");
  clientForm.append("phone", "8095551001");
  clientForm.append("profileImage", clientImg.blob, clientImg.filename);

  const clientRes = await fetch(`${baseUrl}/api/auth/register-client`, {
    method: "POST",
    body: clientForm,
  });
  const clientBody = await clientRes.json();
  assert.equal(clientRes.status, 201);
  assert.equal(clientBody.user.role, USER_ROLES.CLIENT);
  assert.equal(clientBody.user.isActive, false);
  assert.match(clientBody.user.profileImage, /^\/uploads\/profiles\//);
  assert.equal(existsSync(webUploadToDiskPath(clientBody.user.profileImage)), true);
  createdUserIds.push(clientBody.user.id);

  // Duplicate username/email -> 409 and cleans up uploaded file
  const dupForm = new FormData();
  const dupImg = buildImageBlob("dup.png");
  dupForm.append("firstName", "Dup");
  dupForm.append("lastName", "User");
  dupForm.append("userName", `auth_client_${suffix}`);
  dupForm.append("email", `other_${suffix}@test.local`);
  dupForm.append("password", "Password123!");
  dupForm.append("confirmPassword", "Password123!");
  dupForm.append("phone", "8095551009");
  dupForm.append("profileImage", dupImg.blob, dupImg.filename);

  const profilesBeforeDup = readdirSync(path.join(tempUploadsDir, "profiles")).length;
  const dupRes = await fetch(`${baseUrl}/api/auth/register-client`, {
    method: "POST",
    body: dupForm,
  });
  assert.equal(dupRes.status, 409);
  assert.equal(
    readdirSync(path.join(tempUploadsDir, "profiles")).length,
    profilesBeforeDup,
  );

  // 2. Register Delivery
  const deliveryForm = new FormData();
  const deliveryImg = buildImageBlob("delivery.png");
  deliveryForm.append("firstName", "Delivery");
  deliveryForm.append("lastName", "Tester");
  deliveryForm.append("userName", `auth_delivery_${suffix}`);
  deliveryForm.append("email", `auth_delivery_${suffix}@test.local`);
  deliveryForm.append("password", "Password123!");
  deliveryForm.append("confirmPassword", "Password123!");
  deliveryForm.append("phone", "8095551002");
  deliveryForm.append("profileImage", deliveryImg.blob, deliveryImg.filename);

  const deliveryRes = await fetch(`${baseUrl}/api/auth/register-delivery`, {
    method: "POST",
    body: deliveryForm,
  });
  const deliveryBody = await deliveryRes.json();
  assert.equal(deliveryRes.status, 201);
  assert.equal(deliveryBody.user.role, USER_ROLES.DELIVERY);
  assert.equal(deliveryBody.user.isActive, false);
  assert.equal(deliveryBody.user.isAvailable, true);
  createdUserIds.push(deliveryBody.user.id);

  // 3. Register Commerce
  const commerceForm = new FormData();
  const commerceImg = buildImageBlob("logo.png");
  commerceForm.append("userName", `auth_commerce_${suffix}`);
  commerceForm.append("email", `auth_commerce_${suffix}@test.local`);
  commerceForm.append("password", "Password123!");
  commerceForm.append("confirmPassword", "Password123!");
  commerceForm.append("name", `Auth Store ${suffix}`);
  commerceForm.append("description", "Fresh meals");
  commerceForm.append("phone", "8095551003");
  commerceForm.append("openingTime", "08:00");
  commerceForm.append("closingTime", "22:00");
  commerceForm.append("commerceTypeId", String(activeCommerceType._id));
  commerceForm.append("logo", commerceImg.blob, commerceImg.filename);

  const commerceRes = await fetch(`${baseUrl}/api/auth/register-commerce`, {
    method: "POST",
    body: commerceForm,
  });
  const commerceBody = await commerceRes.json();
  assert.equal(commerceRes.status, 201);
  assert.equal(commerceBody.user.role, USER_ROLES.COMMERCE);
  assert.equal(commerceBody.user.isActive, false);
  assert.equal(commerceBody.commerce.name, `Auth Store ${suffix}`);
  assert.match(commerceBody.commerce.logo, /^\/uploads\/commerces\//);
  assert.equal(existsSync(webUploadToDiskPath(commerceBody.commerce.logo)), true);
  createdUserIds.push(commerceBody.user.id);
  createdCommerceIds.push(commerceBody.commerce.id);
});

test("Confirm email, login, forgot password, and reset password flow", async () => {
  const suffix = `${Date.now()}_${process.pid}_flow`;
  const userName = `auth_flow_${suffix}`;
  const email = `auth_flow_${suffix}@test.local`;
  const initialPassword = "Password123!";
  const newPassword = "NewPassword456!";

  const regForm = new FormData();
  const img = buildImageBlob("flow.png");
  regForm.append("firstName", "Flow");
  regForm.append("lastName", "User");
  regForm.append("userName", userName);
  regForm.append("email", email);
  regForm.append("password", initialPassword);
  regForm.append("confirmPassword", initialPassword);
  regForm.append("phone", "8095552001");
  regForm.append("profileImage", img.blob, img.filename);

  const regRes = await fetch(`${baseUrl}/api/auth/register-client`, {
    method: "POST",
    body: regForm,
  });
  const regBody = await regRes.json();
  assert.equal(regRes.status, 201);
  createdUserIds.push(regBody.user.id);

  // Inactive user cannot log in -> 401
  const inactiveLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userNameOrEmail: email,
      password: initialPassword,
    }),
  });
  assert.equal(inactiveLoginRes.status, 401);

  // Unknown activation token -> 404
  const unknownTokenRes = await fetch(`${baseUrl}/api/auth/confirm-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: "non_existent_activation_token" }),
  });
  assert.equal(unknownTokenRes.status, 404);

  // Expired activation token -> 400
  const userDoc = await User.findById(regBody.user.id).select(
    "+activationToken +activationTokenExpiresAt",
  );
  const realActivationToken = userDoc.activationToken;
  assert.ok(realActivationToken);

  await User.updateOne(
    { _id: userDoc._id },
    { $set: { activationTokenExpiresAt: new Date(Date.now() - 60_000) } },
  );
  const expiredConfirmRes = await fetch(`${baseUrl}/api/auth/confirm-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: realActivationToken }),
  });
  assert.equal(expiredConfirmRes.status, 400);

  // Restore valid expiry and confirm -> 200
  await User.updateOne(
    { _id: userDoc._id },
    { $set: { activationTokenExpiresAt: new Date(Date.now() + 600_000) } },
  );
  const confirmRes = await fetch(`${baseUrl}/api/auth/confirm-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: realActivationToken }),
  });
  assert.equal(confirmRes.status, 200);

  // Reusing the same activation token fails (token was cleared -> 404)
  const reuseConfirmRes = await fetch(`${baseUrl}/api/auth/confirm-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: realActivationToken }),
  });
  assert.equal(reuseConfirmRes.status, 404);

  // Wrong password -> 401
  const wrongPassRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userNameOrEmail: userName,
      password: "WrongPassword!",
    }),
  });
  assert.equal(wrongPassRes.status, 401);

  // Valid login by userName -> 200 + JWT
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userNameOrEmail: userName,
      password: initialPassword,
    }),
  });
  const loginBody = await loginRes.json();
  assert.equal(loginRes.status, 200);
  assert.ok(loginBody.token);
  assert.ok(loginBody.expiresAt);
  assert.equal(loginBody.user.id, regBody.user.id);
  assert.equal(loginBody.user.userName, userName);
  assert.equal(loginBody.user.email, email);
  assert.equal(loginBody.user.role, USER_ROLES.CLIENT);

  const decoded = verifyAccessToken(loginBody.token);
  assert.equal(decoded.sub, regBody.user.id);
  assert.equal(decoded.role, USER_ROLES.CLIENT);

  // Forgot password -> 200
  const forgotRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userNameOrEmail: email }),
  });
  assert.equal(forgotRes.status, 200);

  const afterForgot = await User.findById(regBody.user.id).select(
    "+resetPasswordToken +resetPasswordTokenExpiresAt",
  );
  assert.ok(afterForgot.resetPasswordToken);

  // Unknown reset token -> 404
  const unknownResetRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      token: "missing_reset_token",
      password: newPassword,
      confirmPassword: newPassword,
    }),
  });
  assert.equal(unknownResetRes.status, 404);

  // Expired reset token -> 400
  await User.updateOne(
    { _id: afterForgot._id },
    { $set: { resetPasswordTokenExpiresAt: new Date(Date.now() - 60_000) } },
  );
  const expiredResetRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      token: afterForgot.resetPasswordToken,
      password: newPassword,
      confirmPassword: newPassword,
    }),
  });
  assert.equal(expiredResetRes.status, 400);

  // Valid reset password -> 200
  await User.updateOne(
    { _id: afterForgot._id },
    { $set: { resetPasswordTokenExpiresAt: new Date(Date.now() + 600_000) } },
  );
  const resetRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      token: afterForgot.resetPasswordToken,
      password: newPassword,
      confirmPassword: newPassword,
    }),
  });
  assert.equal(resetRes.status, 200);

  // Reset token cannot be reused -> 404
  const reuseResetRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      token: afterForgot.resetPasswordToken,
      password: newPassword,
      confirmPassword: newPassword,
    }),
  });
  assert.equal(reuseResetRes.status, 404);

  // Old password fails -> 401; new password succeeds -> 200
  const oldPassLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userNameOrEmail: email,
      password: initialPassword,
    }),
  });
  assert.equal(oldPassLoginRes.status, 401);

  const newPassLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userNameOrEmail: email,
      password: newPassword,
    }),
  });
  assert.equal(newPassLoginRes.status, 200);
});

test("Swagger /api/docs.json includes all Auth endpoints", async () => {
  const res = await fetch(`${baseUrl}/api/docs.json`);
  const spec = await res.json();

  assert.equal(res.status, 200);
  const expectedPaths = [
    "/api/auth/login",
    "/api/auth/register-client",
    "/api/auth/register-delivery",
    "/api/auth/register-commerce",
    "/api/auth/confirm-email",
    "/api/auth/forgot-password",
    "/api/auth/reset-password",
  ];
  for (const endpoint of expectedPaths) {
    assert.ok(spec.paths?.[endpoint], `Missing Swagger path: ${endpoint}`);
  }
});
