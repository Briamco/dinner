import { randomBytes } from "node:crypto";
import { appUrl } from "../config/env.js";
import Commerce from "../models/commerce.model.js";
import CommerceType from "../models/commerceType.model.js";
import Role from "../models/role.model.js";
import User from "../models/user.model.js";
import AppError from "../utils/AppError.js";
import { USER_ROLES } from "../utils/constants.js";
import { normalizeKey } from "../utils/validation.js";
import {
  sendActivationEmail,
  sendPasswordResetEmail,
} from "./email.service.js";
import { seedRoles } from "./seeder.service.js";

const ACTIVATION_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;

function createValidationError(errors) {
  const err = new AppError(errors[0] || "Datos inválidos.", 400);
  err.code = "VALIDATION_ERROR";
  err.errors = errors;
  return err;
}

function generateToken() {
  return randomBytes(32).toString("hex");
}

async function resolveRole(roleName) {
  let roleDoc = await Role.findOne({ name: roleName });
  if (!roleDoc) {
    const seeded = await seedRoles();
    roleDoc = seeded[roleName];
  }
  return roleDoc;
}

async function generateUniqueCommerceUserName(commerceName) {
  const baseSlug =
    String(commerceName || "comercio")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "comercio";

  let candidate = baseSlug;
  let suffix = 1;
  while (await User.exists({ userName: candidate })) {
    candidate = `${baseSlug}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

export async function authenticateUser({ identifier, password }) {
  const normalized = normalizeKey(identifier);
  if (!normalized || !password) {
    return { ok: false, error: "Credenciales inválidas." };
  }

  const user = await User.findOne({
    $or: [{ email: normalized }, { userName: normalized }],
  }).select("+password");

  if (!user || !(await user.comparePassword(password))) {
    return { ok: false, error: "Credenciales inválidas." };
  }

  if (!user.isActive) {
    return {
      ok: false,
      error:
        "Su cuenta está inactiva; revise su correo o contacte a un administrador.",
    };
  }

  let commerce = null;
  if (user.role === USER_ROLES.COMMERCE) {
    commerce = await Commerce.findOne({ userId: user._id })
      .select("_id name logo")
      .lean();
  }

  return {
    ok: true,
    user: {
      id: String(user._id),
      firstName: user.firstName,
      lastName: user.lastName,
      userName: user.userName,
      email: user.email,
      role: user.role,
      profileImage: user.profileImage || null,
      ...(commerce ? { commerceId: String(commerce._id) } : {}),
    },
  };
}

export async function registerClientOrDelivery({
  firstName,
  lastName,
  phone,
  email,
  userName,
  role,
  password,
  profileImage = null,
}) {
  const normalizedEmail = normalizeKey(email);
  const normalizedUserName = normalizeKey(userName);

  const [existingEmail, existingUserName] = await Promise.all([
    User.exists({ email: normalizedEmail }),
    User.exists({ userName: normalizedUserName }),
  ]);

  const errors = [];
  if (existingEmail) {
    errors.push("El correo electrónico ya está registrado.");
  }
  if (existingUserName) {
    errors.push("El nombre de usuario ya está en uso.");
  }
  if (errors.length > 0) {
    throw createValidationError(errors);
  }

  const roleDoc = await resolveRole(role);
  const activationToken = generateToken();
  const activationTokenExpiresAt = new Date(Date.now() + ACTIVATION_TTL_MS);

  const user = await User.create({
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    phone: phone.trim(),
    email: normalizedEmail,
    userName: normalizedUserName,
    role,
    roleId: roleDoc._id,
    password,
    profileImage,
    isActive: false,
    isAvailable: true,
    activationToken,
    activationTokenExpiresAt,
  });

  const activationUrl = `${appUrl}/auth/activate/${activationToken}`;
  await sendActivationEmail({
    to: user.email,
    name: `${user.firstName} ${user.lastName}`.trim() || user.userName,
    activationUrl,
  });

  return { user };
}

export async function registerCommerce({
  name,
  phone,
  email,
  openingTime,
  closingTime,
  commerceTypeId,
  password,
  logo,
}) {
  const normalizedEmail = normalizeKey(email);
  const [existingEmail, commerceType] = await Promise.all([
    User.exists({ email: normalizedEmail }),
    CommerceType.findById(commerceTypeId).lean(),
  ]);

  const errors = [];
  if (existingEmail) {
    errors.push("El correo electrónico ya está registrado.");
  }
  if (!commerceType) {
    errors.push("El tipo de comercio seleccionado no existe.");
  }
  if (!logo) {
    errors.push("El logo del comercio es requerido.");
  }
  if (errors.length > 0) {
    throw createValidationError(errors);
  }

  const roleDoc = await resolveRole(USER_ROLES.COMMERCE);
  const userName = await generateUniqueCommerceUserName(name);
  const activationToken = generateToken();
  const activationTokenExpiresAt = new Date(Date.now() + ACTIVATION_TTL_MS);

  const user = await User.create({
    firstName: name.trim(),
    lastName: "",
    phone: phone.trim(),
    email: normalizedEmail,
    userName,
    role: USER_ROLES.COMMERCE,
    roleId: roleDoc._id,
    password,
    isActive: false,
    activationToken,
    activationTokenExpiresAt,
  });

  let commerce;
  try {
    commerce = await Commerce.create({
      userId: user._id,
      commerceTypeId: commerceType._id,
      name: name.trim(),
      phone: phone.trim(),
      openingTime: openingTime.trim(),
      closingTime: closingTime.trim(),
      logo,
    });
  } catch (error) {
    await User.deleteOne({ _id: user._id });
    throw error;
  }

  const activationUrl = `${appUrl}/auth/activate/${activationToken}`;
  await sendActivationEmail({
    to: user.email,
    name: commerce.name,
    activationUrl,
  });

  return { user, commerce };
}

export async function activateAccountByToken(token) {
  if (!token) {
    return {
      ok: false,
      error: "El enlace de activación es inválido o ha expirado.",
    };
  }

  const user = await User.findOne({ activationToken: token }).select(
    "+activationToken +activationTokenExpiresAt",
  );

  if (
    !user ||
    !user.activationTokenExpiresAt ||
    user.activationTokenExpiresAt < new Date()
  ) {
    return {
      ok: false,
      error: "El enlace de activación es inválido o ha expirado.",
    };
  }

  user.isActive = true;
  user.activationToken = null;
  user.activationTokenExpiresAt = null;
  await user.save();

  return { ok: true, user };
}

export async function requestPasswordReset(identifier) {
  const normalized = normalizeKey(identifier);
  if (!normalized) {
    return { sent: false };
  }

  const user = await User.findOne({
    $or: [{ email: normalized }, { userName: normalized }],
  });

  if (!user || user.isDefaultAdmin) {
    return { sent: false };
  }

  const resetToken = generateToken();
  user.resetPasswordToken = resetToken;
  user.resetPasswordTokenExpiresAt = new Date(Date.now() + RESET_TTL_MS);
  await user.save();

  const resetUrl = `${appUrl}/auth/reset-password/${resetToken}`;
  await sendPasswordResetEmail({
    to: user.email,
    name: `${user.firstName} ${user.lastName}`.trim() || user.userName,
    resetUrl,
  });

  return { sent: true };
}

export async function verifyResetPasswordToken(token) {
  if (!token) return null;

  const user = await User.findOne({ resetPasswordToken: token }).select(
    "+resetPasswordToken +resetPasswordTokenExpiresAt",
  );

  if (
    !user ||
    !user.resetPasswordTokenExpiresAt ||
    user.resetPasswordTokenExpiresAt < new Date()
  ) {
    return null;
  }

  return user;
}

export async function resetPasswordWithToken(token, newPassword) {
  const user = await verifyResetPasswordToken(token);
  if (!user) {
    return {
      ok: false,
      error: "El enlace de restablecimiento es inválido o ha expirado.",
    };
  }

  user.password = newPassword;
  user.resetPasswordToken = null;
  user.resetPasswordTokenExpiresAt = null;
  await user.save();

  return { ok: true, user };
}
