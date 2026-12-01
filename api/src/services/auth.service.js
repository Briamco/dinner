import { randomBytes } from "node:crypto";
import { appUrl } from "../config/env.js";
import { toWebUploadPath } from "../middlewares/upload.js";
import Commerce from "../models/commerce.model.js";
import CommerceType from "../models/commerceType.model.js";
import Role from "../models/role.model.js";
import User from "../models/user.model.js";
import AppError from "../utils/AppError.js";
import { USER_ROLES } from "../utils/constants.js";
import { signAccessToken } from "../utils/jwt.js";
import { cleanText, isObjectId, normalizeKey } from "../utils/validation.js";
import { assertAccountIsActive } from "./businessRules.service.js";
import {
  sendActivationEmail,
  sendPasswordResetEmail,
} from "./email.service.js";

const ACTIVATION_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_PASSWORD_TOKEN_TTL_MS = 60 * 60 * 1000;

function generateTokenWithExpiry(ttlMs) {
  return {
    token: randomBytes(32).toString("hex"),
    expiresAt: new Date(Date.now() + ttlMs),
  };
}

function buildFrontendTokenUrl(pathname, token) {
  return `${appUrl}${pathname}?token=${encodeURIComponent(token)}`;
}

async function resolveRoleOrFail(roleName) {
  const roleDoc = await Role.findOne({ name: roleName }).select("_id name").lean();
  if (!roleDoc) {
    throw new AppError(`Role ${roleName} not found in database`, 500);
  }
  return roleDoc;
}

async function assertUniqueUserFields({ userName, email }) {
  const normalizedUserName = normalizeKey(userName);
  const normalizedEmail = normalizeKey(email);

  const [existingUserName, existingEmail] = await Promise.all([
    User.findOne({ userName: normalizedUserName }).select("_id").lean(),
    User.findOne({ email: normalizedEmail }).select("_id").lean(),
  ]);

  if (existingUserName) {
    throw new AppError("Username is already in use", 409);
  }
  if (existingEmail) {
    throw new AppError("Email is already registered", 409);
  }
}

function formatRegisteredUser(user) {
  return {
    id: String(user._id),
    firstName: user.firstName || "",
    lastName: user.lastName || "",
    userName: user.userName,
    email: user.email,
    phone: user.phone || "",
    profileImage: user.profileImage || null,
    role: user.role,
    isActive: Boolean(user.isActive),
    ...(user.role === USER_ROLES.DELIVERY
      ? { isAvailable: Boolean(user.isAvailable) }
      : {}),
    createdAt: user.createdAt,
  };
}

function formatRegisteredCommerce(commerce) {
  return {
    id: String(commerce._id),
    userId: String(commerce.userId),
    commerceTypeId: String(commerce.commerceTypeId),
    name: commerce.name,
    description: commerce.description || "",
    phone: commerce.phone,
    openingTime: commerce.openingTime,
    closingTime: commerce.closingTime,
    logo: commerce.logo,
    createdAt: commerce.createdAt,
  };
}

async function dispatchActivationEmail(user, recipientName) {
  const activationUrl = buildFrontendTokenUrl(
    "/confirm-email",
    user.activationToken,
  );
  await sendActivationEmail({
    to: user.email,
    name: recipientName,
    token: user.activationToken,
    activationUrl,
  });
}

async function registerStandardUser({ role, data, file }) {
  if (!file) {
    throw new AppError("Profile image is required", 400);
  }

  await assertUniqueUserFields({
    userName: data.userName,
    email: data.email,
  });

  const roleDoc = await resolveRoleOrFail(role);
  const activation = generateTokenWithExpiry(ACTIVATION_TOKEN_TTL_MS);

  const user = await User.create({
    firstName: cleanText(data.firstName),
    lastName: cleanText(data.lastName),
    userName: normalizeKey(data.userName),
    email: normalizeKey(data.email),
    password: data.password,
    phone: cleanText(data.phone),
    profileImage: toWebUploadPath("profiles", file.filename),
    roleId: roleDoc._id,
    role,
    isActive: false,
    ...(role === USER_ROLES.DELIVERY ? { isAvailable: true } : {}),
    activationToken: activation.token,
    activationTokenExpiresAt: activation.expiresAt,
  });

  try {
    const fullName = `${user.firstName} ${user.lastName}`.trim() || user.userName;
    await dispatchActivationEmail(user, fullName);
  } catch (error) {
    await User.deleteOne({ _id: user._id });
    throw error;
  }

  return {
    message:
      "Account created successfully. Please check your email to activate your account.",
    user: formatRegisteredUser(user),
  };
}

export async function registerClient(data, file) {
  return registerStandardUser({
    role: USER_ROLES.CLIENT,
    data,
    file,
  });
}

export async function registerDelivery(data, file) {
  return registerStandardUser({
    role: USER_ROLES.DELIVERY,
    data,
    file,
  });
}

export async function registerCommerce(data, file) {
  if (!file) {
    throw new AppError("Commerce logo is required", 400);
  }

  if (!isObjectId(data.commerceTypeId)) {
    throw new AppError("Invalid commerceTypeId", 400);
  }

  const commerceType = await CommerceType.findOne({
    _id: data.commerceTypeId,
    isActive: true,
  })
    .select("_id")
    .lean();
  if (!commerceType) {
    throw new AppError(
      "Selected commerce type does not exist or is inactive",
      400,
    );
  }

  await assertUniqueUserFields({
    userName: data.userName,
    email: data.email,
  });

  const commerceRole = await resolveRoleOrFail(USER_ROLES.COMMERCE);
  const activation = generateTokenWithExpiry(ACTIVATION_TOKEN_TTL_MS);

  const user = await User.create({
    userName: normalizeKey(data.userName),
    email: normalizeKey(data.email),
    password: data.password,
    phone: cleanText(data.phone),
    roleId: commerceRole._id,
    role: USER_ROLES.COMMERCE,
    isActive: false,
    activationToken: activation.token,
    activationTokenExpiresAt: activation.expiresAt,
  });

  let commerce;
  try {
    commerce = await Commerce.create({
      userId: user._id,
      commerceTypeId: commerceType._id,
      name: cleanText(data.name),
      description: cleanText(data.description),
      phone: cleanText(data.phone),
      openingTime: cleanText(data.openingTime),
      closingTime: cleanText(data.closingTime),
      logo: toWebUploadPath("commerces", file.filename),
    });

    await dispatchActivationEmail(user, commerce.name || user.userName);
  } catch (error) {
    if (commerce?._id) {
      await Commerce.deleteOne({ _id: commerce._id });
    }
    await User.deleteOne({ _id: user._id });
    throw error;
  }

  return {
    message:
      "Commerce account created successfully. Please check your email to activate your account.",
    user: formatRegisteredUser(user),
    commerce: formatRegisteredCommerce(commerce),
  };
}

export async function confirmEmail(token) {
  const normalizedToken = cleanText(token);
  const user = await User.findOne({ activationToken: normalizedToken }).select(
    "+activationToken +activationTokenExpiresAt",
  );

  if (!user) {
    throw new AppError("Activation token not found", 404);
  }

  if (user.isActive) {
    throw new AppError("Activation token has already been used", 400);
  }

  if (
    !user.activationTokenExpiresAt ||
    user.activationTokenExpiresAt.getTime() <= Date.now()
  ) {
    throw new AppError("Activation token has expired", 400);
  }

  user.isActive = true;
  user.activationToken = null;
  user.activationTokenExpiresAt = null;
  await user.save();

  return {
    message: "Account confirmed successfully. You can now log in.",
  };
}

export async function login({ userNameOrEmail, password }) {
  const identifier = normalizeKey(userNameOrEmail);
  const user = await User.findOne({
    $or: [{ email: identifier }, { userName: identifier }],
  }).select("+password");

  if (!user) {
    throw new AppError("Invalid credentials", 401);
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new AppError("Invalid credentials", 401);
  }

  assertAccountIsActive(user);

  const { token, expiresAt } = signAccessToken({
    sub: String(user._id),
    role: user.role,
    userName: user.userName,
  });

  return {
    token,
    expiresAt,
    user: {
      id: String(user._id),
      userName: user.userName,
      email: user.email,
      role: user.role,
    },
  };
}

export async function forgotPassword(userNameOrEmail) {
  const identifier = normalizeKey(userNameOrEmail);
  const user = await User.findOne({
    $or: [{ email: identifier }, { userName: identifier }],
  }).select("+resetPasswordToken +resetPasswordTokenExpiresAt");

  if (user && !user.isDefaultAdmin) {
    const reset = generateTokenWithExpiry(RESET_PASSWORD_TOKEN_TTL_MS);
    user.resetPasswordToken = reset.token;
    user.resetPasswordTokenExpiresAt = reset.expiresAt;
    await user.save();

    const recipientName =
      `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.userName;
    await sendPasswordResetEmail({
      to: user.email,
      name: recipientName,
      token: reset.token,
      resetUrl: buildFrontendTokenUrl("/reset-password", reset.token),
    });
  }

  return {
    message:
      "If an account matches that username or email, a password reset email has been sent.",
  };
}

export async function resetPassword({ token, password }) {
  const normalizedToken = cleanText(token);
  const user = await User.findOne({
    resetPasswordToken: normalizedToken,
  }).select("+resetPasswordToken +resetPasswordTokenExpiresAt +password");

  if (!user) {
    throw new AppError("Reset password token not found", 404);
  }

  if (
    !user.resetPasswordTokenExpiresAt ||
    user.resetPasswordTokenExpiresAt.getTime() <= Date.now()
  ) {
    throw new AppError("Reset password token has expired", 400);
  }

  user.password = password;
  user.resetPasswordToken = null;
  user.resetPasswordTokenExpiresAt = null;
  await user.save();

  return {
    message: "Password has been reset successfully.",
  };
}
