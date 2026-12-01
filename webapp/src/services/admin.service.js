import Commerce from "../models/commerce.model.js";
import CommerceType from "../models/commerceType.model.js";
import Configuration from "../models/configuration.model.js";
import Order from "../models/order.model.js";
import Product from "../models/product.model.js";
import Role from "../models/role.model.js";
import User from "../models/user.model.js";
import { removeUploadedFile, toWebUploadPath } from "../middlewares/upload.js";
import AppError from "../utils/AppError.js";
import {
  CONFIG_KEYS,
  CONFIG_VALUE_TYPES,
  DEFAULT_ITBIS,
  ORDER_STATUSES,
  USER_ROLES,
} from "../utils/constants.js";
import { isObjectId } from "../utils/validation.js";
import { assertUserCanBeModified } from "./businessRules.service.js";
import { deleteCommerceTypeCascade } from "./commerceType.service.js";

function createValidationError(errors) {
  const error = new Error("Validation error");
  error.code = "VALIDATION_ERROR";
  error.errors = Array.isArray(errors) ? errors : [errors];
  return error;
}

function getTodayRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

async function aggregateCountByField(Model, match, groupField) {
  const rows = await Model.aggregate([
    { $match: match },
    { $group: { _id: `$${groupField}`, count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((row) => [String(row._id), row.count]));
}

async function countUsersByStatus(role) {
  const [active, inactive] = await Promise.all([
    User.countDocuments({ role, isActive: true }),
    User.countDocuments({ role, isActive: false }),
  ]);
  return { active, inactive, total: active + inactive };
}

async function assertUniqueUserFields({ userName, email, excludeUserId = null }) {
  const normalizedUserName = String(userName || "").trim().toLowerCase();
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const excludeFilter = excludeUserId ? { _id: { $ne: excludeUserId } } : {};

  const [existingUserName, existingEmail] = await Promise.all([
    User.findOne({ userName: normalizedUserName, ...excludeFilter }).select("_id").lean(),
    User.findOne({ email: normalizedEmail, ...excludeFilter }).select("_id").lean(),
  ]);

  const errors = [];
  if (existingUserName) {
    errors.push("El nombre de usuario ya está en uso.");
  }
  if (existingEmail) {
    errors.push("El correo electrónico ya está registrado.");
  }
  if (errors.length > 0) {
    throw createValidationError(errors);
  }
}

export async function getDashboardMetrics() {
  const { start, end } = getTodayRange();

  const [
    totalOrders,
    todayOrders,
    commerces,
    clients,
    deliveries,
    totalProducts,
  ] = await Promise.all([
    Order.countDocuments(),
    Order.countDocuments({ createdAt: { $gte: start, $lte: end } }),
    countUsersByStatus(USER_ROLES.COMMERCE),
    countUsersByStatus(USER_ROLES.CLIENT),
    countUsersByStatus(USER_ROLES.DELIVERY),
    Product.countDocuments(),
  ]);

  return {
    totalOrders,
    todayOrders,
    commerces,
    clients,
    deliveries,
    totalProducts,
  };
}

export async function listClients() {
  const [users, orderCounts] = await Promise.all([
    User.find({ role: USER_ROLES.CLIENT })
      .sort({ createdAt: -1 })
      .lean(),
    aggregateCountByField(Order, {}, "clientId"),
  ]);

  return users.map((user) => ({
    ...user,
    id: String(user._id),
    ordersCount: orderCounts.get(String(user._id)) || 0,
    statusLabel: user.isActive ? "Activo" : "Inactivo",
  }));
}

export async function listDeliveries() {
  const [users, deliveredCounts] = await Promise.all([
    User.find({ role: USER_ROLES.DELIVERY })
      .sort({ createdAt: -1 })
      .lean(),
    aggregateCountByField(
      Order,
      { status: ORDER_STATUSES.COMPLETED, deliveryId: { $ne: null } },
      "deliveryId",
    ),
  ]);

  return users.map((user) => ({
    ...user,
    id: String(user._id),
    deliveredCount: deliveredCounts.get(String(user._id)) || 0,
    statusLabel: user.isActive ? "Activo" : "Inactivo",
  }));
}

export async function listCommerces() {
  const [commerces, orderCounts] = await Promise.all([
    Commerce.find()
      .populate("userId", "email isActive userName")
      .populate("commerceTypeId", "name")
      .sort({ createdAt: -1 })
      .lean(),
    aggregateCountByField(Order, {}, "commerceId"),
  ]);

  return commerces.map((commerce) => {
    const owner = commerce.userId || {};
    const isActive = Boolean(owner.isActive);
    return {
      ...commerce,
      id: String(commerce._id),
      ownerId: owner._id ? String(owner._id) : null,
      email: owner.email || "—",
      isActive,
      statusLabel: isActive ? "Activo" : "Inactivo",
      ordersCount: orderCounts.get(String(commerce._id)) || 0,
    };
  });
}

export async function toggleUserStatus(userId, expectedRole, actingAdminId) {
  if (!isObjectId(userId)) {
    throw new AppError("El identificador del usuario no es válido.", 400);
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("Usuario no encontrado.", 404);
  }

  if (expectedRole && user.role !== expectedRole) {
    throw new AppError("El usuario no corresponde al tipo solicitado.", 400);
  }

  assertUserCanBeModified(user, actingAdminId);

  user.isActive = !user.isActive;
  await user.save();

  return user;
}

export async function getItbisConfiguration() {
  const config = await Configuration.findOne({ key: CONFIG_KEYS.ITBIS }).lean();
  if (!config) {
    return {
      key: CONFIG_KEYS.ITBIS,
      value: String(DEFAULT_ITBIS),
      numericValue: DEFAULT_ITBIS,
      description: "Porcentaje de ITBIS aplicado a los pedidos",
    };
  }
  return {
    ...config,
    numericValue: Number(config.value),
  };
}

export async function updateItbisConfiguration(rawValue) {
  const parsed = Number(rawValue);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
    throw createValidationError(["El ITBIS debe ser un número entre 0 y 100."]);
  }

  let config = await Configuration.findOne({ key: CONFIG_KEYS.ITBIS });
  if (config) {
    config.value = String(parsed);
    config.type = CONFIG_VALUE_TYPES.NUMBER;
    await config.save();
  } else {
    config = await Configuration.create({
      key: CONFIG_KEYS.ITBIS,
      value: String(parsed),
      type: CONFIG_VALUE_TYPES.NUMBER,
      description: "Porcentaje de ITBIS aplicado a los pedidos",
    });
  }

  return {
    ...config.toObject(),
    numericValue: Number(config.value),
  };
}

export async function listAdmins(actingAdminId) {
  const admins = await User.find({ role: USER_ROLES.ADMIN })
    .sort({ isDefaultAdmin: -1, createdAt: -1 })
    .lean();

  return admins.map((admin) => {
    const id = String(admin._id);
    const isSelf = Boolean(actingAdminId && id === String(actingAdminId));
    const isProtected = Boolean(admin.isDefaultAdmin || isSelf);

    return {
      ...admin,
      id,
      isSelf,
      isProtected,
      statusLabel: admin.isActive ? "Activo" : "Inactivo",
    };
  });
}

export async function getAdminById(adminId) {
  if (!isObjectId(adminId)) return null;
  const admin = await User.findOne({
    _id: adminId,
    role: USER_ROLES.ADMIN,
  }).lean();
  if (!admin) return null;
  return {
    ...admin,
    id: String(admin._id),
  };
}

export async function createAdmin(data) {
  await assertUniqueUserFields({
    userName: data.userName,
    email: data.email,
  });

  const adminRole = await Role.findOne({ name: USER_ROLES.ADMIN }).lean();
  if (!adminRole) {
    throw new AppError("No se encontró el rol Admin en la base de datos.", 500);
  }

  const created = await User.create({
    firstName: String(data.firstName || "").trim(),
    lastName: String(data.lastName || "").trim(),
    cedula: String(data.cedula || "").trim(),
    userName: String(data.userName || "").trim().toLowerCase(),
    email: String(data.email || "").trim().toLowerCase(),
    password: data.password,
    roleId: adminRole._id,
    role: USER_ROLES.ADMIN,
    isActive: true,
    isDefaultAdmin: false,
  });

  return created;
}

export async function updateAdmin(adminId, data, actingAdminId) {
  if (!isObjectId(adminId)) {
    throw new AppError("El identificador del administrador no es válido.", 400);
  }

  const admin = await User.findOne({ _id: adminId, role: USER_ROLES.ADMIN });
  assertUserCanBeModified(admin, actingAdminId);

  await assertUniqueUserFields({
    userName: data.userName,
    email: data.email,
    excludeUserId: admin._id,
  });

  admin.firstName = String(data.firstName || "").trim();
  admin.lastName = String(data.lastName || "").trim();
  admin.cedula = String(data.cedula || "").trim();
  admin.userName = String(data.userName || "").trim().toLowerCase();
  admin.email = String(data.email || "").trim().toLowerCase();

  if (data.password && String(data.password).trim().length > 0) {
    admin.password = data.password;
  }

  await admin.save();
  return admin;
}

export async function listCommerceTypes() {
  const [types, commerceCounts] = await Promise.all([
    CommerceType.find().sort({ name: 1 }).lean(),
    aggregateCountByField(Commerce, {}, "commerceTypeId"),
  ]);

  return types.map((type) => ({
    ...type,
    id: String(type._id),
    commercesCount: commerceCounts.get(String(type._id)) || 0,
  }));
}

export async function getCommerceTypeById(commerceTypeId) {
  if (!isObjectId(commerceTypeId)) return null;
  const commerceType = await CommerceType.findById(commerceTypeId).lean();
  if (!commerceType) return null;
  const commercesCount = await Commerce.countDocuments({
    commerceTypeId: commerceType._id,
  });
  return {
    ...commerceType,
    id: String(commerceType._id),
    commercesCount,
  };
}

export async function createCommerceType(data, file) {
  if (!file) {
    throw createValidationError(["El ícono del tipo de comercio es requerido."]);
  }

  const normalizedName = String(data.name || "").trim();
  const existing = await CommerceType.findOne({
    name: { $regex: new RegExp(`^${normalizedName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
  })
    .select("_id")
    .lean();

  if (existing) {
    throw createValidationError(["Ya existe un tipo de comercio con ese nombre."]);
  }

  return CommerceType.create({
    name: normalizedName,
    description: String(data.description || "").trim(),
    icon: toWebUploadPath("commerce-types", file.filename),
  });
}

export async function updateCommerceType(commerceTypeId, data, file) {
  if (!isObjectId(commerceTypeId)) {
    throw new AppError("El identificador del tipo de comercio no es válido.", 400);
  }

  const commerceType = await CommerceType.findById(commerceTypeId);
  if (!commerceType) {
    throw new AppError("Tipo de comercio no encontrado.", 404);
  }

  const normalizedName = String(data.name || "").trim();
  const existing = await CommerceType.findOne({
    _id: { $ne: commerceType._id },
    name: { $regex: new RegExp(`^${normalizedName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
  })
    .select("_id")
    .lean();

  if (existing) {
    throw createValidationError(["Ya existe un tipo de comercio con ese nombre."]);
  }

  const previousIcon = commerceType.icon;
  commerceType.name = normalizedName;
  commerceType.description = String(data.description || "").trim();

  if (file) {
    commerceType.icon = toWebUploadPath("commerce-types", file.filename);
  }

  await commerceType.save();

  if (file && previousIcon && previousIcon !== commerceType.icon) {
    removeUploadedFile(previousIcon);
  }

  return commerceType;
}

export async function deleteCommerceType(commerceTypeId) {
  return deleteCommerceTypeCascade(commerceTypeId);
}
