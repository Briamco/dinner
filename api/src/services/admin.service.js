import Commerce from "../models/commerce.model.js";
import CommerceType from "../models/commerceType.model.js";
import Order from "../models/order.model.js";
import Product from "../models/product.model.js";
import Role from "../models/role.model.js";
import User from "../models/user.model.js";
import { removeUploadedFile, toWebUploadPath } from "../middlewares/upload.js";
import AppError from "../utils/AppError.js";
import { ORDER_STATUSES, USER_ROLES } from "../utils/constants.js";
import { buildPaginatedResponse, parseListQuery } from "../utils/pagination.js";
import { isObjectId } from "../utils/validation.js";
import { assertUserCanBeModified } from "./businessRules.service.js";
import { deleteCommerceTypeCascade } from "./commerceType.service.js";

function escapeRegex(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function getActingAdminId(reqUser) {
  return reqUser?.sub || reqUser?.id || reqUser?._id || reqUser?.userId || null;
}

function parseBooleanFilter(value) {
  if (value === undefined || value === null || value === "") return undefined;
  const normalized = String(value).trim().toLowerCase();
  if (normalized === "true") return true;
  if (normalized === "false") return false;
  return undefined;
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
  return { active, inactive };
}

function sanitizeAdmin(user, actingAdminId = null) {
  const id = String(user._id);
  const isSelf = Boolean(actingAdminId && id === String(actingAdminId));
  return {
    id,
    firstName: user.firstName,
    lastName: user.lastName,
    cedula: user.cedula || "",
    userName: user.userName,
    email: user.email,
    phone: user.phone || "",
    role: user.role,
    isActive: Boolean(user.isActive),
    isDefaultAdmin: Boolean(user.isDefaultAdmin),
    canEdit: !user.isDefaultAdmin && !isSelf,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function formatCommerceType(doc, commercesCount = 0) {
  return {
    id: String(doc._id),
    name: doc.name,
    description: doc.description || "",
    icon: doc.icon,
    isActive: Boolean(doc.isActive),
    commercesCount,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function assertUniqueUserFields({ userName, email, excludeUserId = null }) {
  const normalizedUserName = String(userName || "").trim().toLowerCase();
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const excludeFilter = excludeUserId ? { _id: { $ne: excludeUserId } } : {};

  const [existingUserName, existingEmail] = await Promise.all([
    User.findOne({ userName: normalizedUserName, ...excludeFilter }).select("_id").lean(),
    User.findOne({ email: normalizedEmail, ...excludeFilter }).select("_id").lean(),
  ]);

  if (existingUserName) {
    throw new AppError("Username is already in use", 409);
  }
  if (existingEmail) {
    throw new AppError("Email is already registered", 409);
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
    orders: {
      total: totalOrders,
      today: todayOrders,
    },
    commerces,
    clients,
    deliveries,
    products: {
      total: totalProducts,
    },
  };
}

export async function listClients(query = {}) {
  const { page, pageSize, skip, search, sort } = parseListQuery(query, {
    allowedSortFields: ["createdAt", "firstName", "lastName", "email", "isActive"],
    defaultSortBy: "createdAt",
    defaultSortDirection: "desc",
  });

  const filter = { role: USER_ROLES.CLIENT };
  const isActiveFilter = parseBooleanFilter(query.isActive);
  if (isActiveFilter !== undefined) {
    filter.isActive = isActiveFilter;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { firstName: regex },
      { lastName: regex },
      { userName: regex },
      { email: regex },
      { phone: regex },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort(sort).skip(skip).limit(pageSize).lean(),
    User.countDocuments(filter),
  ]);

  const userIds = users.map((user) => user._id);
  const orderCounts = userIds.length
    ? await aggregateCountByField(Order, { clientId: { $in: userIds } }, "clientId")
    : new Map();

  const items = users.map((user) => ({
    id: String(user._id),
    firstName: user.firstName,
    lastName: user.lastName,
    userName: user.userName,
    email: user.email,
    phone: user.phone || "",
    isActive: Boolean(user.isActive),
    ordersCount: orderCounts.get(String(user._id)) || 0,
    createdAt: user.createdAt,
  }));

  return buildPaginatedResponse({ items, total, page, pageSize });
}

export async function listDeliveries(query = {}) {
  const { page, pageSize, skip, search, sort } = parseListQuery(query, {
    allowedSortFields: ["createdAt", "firstName", "lastName", "email", "isActive"],
    defaultSortBy: "createdAt",
    defaultSortDirection: "desc",
  });

  const filter = { role: USER_ROLES.DELIVERY };
  const isActiveFilter = parseBooleanFilter(query.isActive);
  if (isActiveFilter !== undefined) {
    filter.isActive = isActiveFilter;
  }

  const isAvailableFilter = parseBooleanFilter(query.isAvailable);
  if (isAvailableFilter !== undefined) {
    filter.isAvailable = isAvailableFilter;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { firstName: regex },
      { lastName: regex },
      { userName: regex },
      { email: regex },
      { phone: regex },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort(sort).skip(skip).limit(pageSize).lean(),
    User.countDocuments(filter),
  ]);

  const userIds = users.map((user) => user._id);
  const deliveredCounts = userIds.length
    ? await aggregateCountByField(
        Order,
        {
          deliveryId: { $in: userIds },
          status: ORDER_STATUSES.COMPLETED,
        },
        "deliveryId",
      )
    : new Map();

  const items = users.map((user) => ({
    id: String(user._id),
    firstName: user.firstName,
    lastName: user.lastName,
    userName: user.userName,
    email: user.email,
    phone: user.phone || "",
    isActive: Boolean(user.isActive),
    isAvailable: Boolean(user.isAvailable),
    deliveredOrdersCount: deliveredCounts.get(String(user._id)) || 0,
    createdAt: user.createdAt,
  }));

  return buildPaginatedResponse({ items, total, page, pageSize });
}

export async function listCommerces(query = {}) {
  const { page, pageSize, skip, search, sort } = parseListQuery(query, {
    allowedSortFields: ["createdAt", "name"],
    defaultSortBy: "createdAt",
    defaultSortDirection: "desc",
  });

  const baseMatch = {};
  if (query.commerceTypeId && isObjectId(query.commerceTypeId)) {
    const typeDoc = await CommerceType.findById(query.commerceTypeId).select("_id").lean();
    if (!typeDoc) {
      return buildPaginatedResponse({ items: [], total: 0, page, pageSize });
    }
    baseMatch.commerceTypeId = typeDoc._id;
  } else if (query.commerceTypeId) {
    return buildPaginatedResponse({ items: [], total: 0, page, pageSize });
  }

  const pipeline = [
    ...(Object.keys(baseMatch).length ? [{ $match: baseMatch }] : []),
    {
      $lookup: {
        from: User.collection.name,
        localField: "userId",
        foreignField: "_id",
        as: "owner",
      },
    },
    { $unwind: { path: "$owner", preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: CommerceType.collection.name,
        localField: "commerceTypeId",
        foreignField: "_id",
        as: "commerceType",
      },
    },
    { $unwind: { path: "$commerceType", preserveNullAndEmptyArrays: true } },
  ];

  const postLookupMatch = {};
  const isActiveFilter = parseBooleanFilter(query.isActive);
  if (isActiveFilter !== undefined) {
    postLookupMatch["owner.isActive"] = isActiveFilter;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    postLookupMatch.$or = [
      { name: regex },
      { phone: regex },
      { "owner.email": regex },
      { "owner.userName": regex },
    ];
  }

  if (Object.keys(postLookupMatch).length > 0) {
    pipeline.push({ $match: postLookupMatch });
  }

  pipeline.push({
    $facet: {
      items: [{ $sort: sort }, { $skip: skip }, { $limit: pageSize }],
      totalCount: [{ $count: "total" }],
    },
  });

  const [aggregated] = await Commerce.aggregate(pipeline);
  const commerces = aggregated?.items || [];
  const total = aggregated?.totalCount?.[0]?.total || 0;

  const commerceIds = commerces.map((commerce) => commerce._id);
  const orderCounts = commerceIds.length
    ? await aggregateCountByField(Order, { commerceId: { $in: commerceIds } }, "commerceId")
    : new Map();

  const items = commerces.map((commerce) => ({
    id: String(commerce._id),
    userId: commerce.owner?._id ? String(commerce.owner._id) : null,
    name: commerce.name,
    description: commerce.description || "",
    logo: commerce.logo,
    phone: commerce.phone,
    openingTime: commerce.openingTime,
    closingTime: commerce.closingTime,
    email: commerce.owner?.email || "",
    isActive: Boolean(commerce.owner?.isActive),
    commerceType: commerce.commerceType
      ? {
          id: String(commerce.commerceType._id),
          name: commerce.commerceType.name,
          icon: commerce.commerceType.icon,
        }
      : null,
    ordersCount: orderCounts.get(String(commerce._id)) || 0,
    createdAt: commerce.createdAt,
  }));

  return buildPaginatedResponse({ items, total, page, pageSize });
}

export async function listAdmins(query = {}, actingAdminId = null) {
  const { page, pageSize, skip, search, sort } = parseListQuery(query, {
    allowedSortFields: ["createdAt", "firstName", "lastName", "userName", "email"],
    defaultSortBy: "createdAt",
    defaultSortDirection: "desc",
  });

  const filter = { role: USER_ROLES.ADMIN };
  const isActiveFilter = parseBooleanFilter(query.isActive);
  if (isActiveFilter !== undefined) {
    filter.isActive = isActiveFilter;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { firstName: regex },
      { lastName: regex },
      { cedula: regex },
      { userName: regex },
      { email: regex },
    ];
  }

  const [admins, total] = await Promise.all([
    User.find(filter).sort(sort).skip(skip).limit(pageSize).lean(),
    User.countDocuments(filter),
  ]);

  const items = admins.map((admin) => sanitizeAdmin(admin, actingAdminId));
  return buildPaginatedResponse({ items, total, page, pageSize });
}

export async function createAdmin(data) {
  await assertUniqueUserFields({
    userName: data.userName,
    email: data.email,
  });

  const adminRole = await Role.findOne({ name: USER_ROLES.ADMIN }).lean();
  if (!adminRole) {
    throw new AppError("Admin role not found in database", 500);
  }

  const created = await User.create({
    firstName: String(data.firstName || "").trim(),
    lastName: String(data.lastName || "").trim(),
    cedula: String(data.cedula || "").trim(),
    userName: String(data.userName || "").trim().toLowerCase(),
    email: String(data.email || "").trim().toLowerCase(),
    phone: String(data.phone || "").trim(),
    password: data.password,
    roleId: adminRole._id,
    role: USER_ROLES.ADMIN,
    isActive: true,
    isDefaultAdmin: false,
  });

  return sanitizeAdmin(created.toObject());
}

export async function updateAdmin(adminId, data, actingAdminId = null) {
  if (!isObjectId(adminId)) {
    throw new AppError("Administrator not found", 404);
  }

  const admin = await User.findOne({ _id: adminId, role: USER_ROLES.ADMIN });
  if (!admin) {
    throw new AppError("Administrator not found", 404);
  }

  assertUserCanBeModified(admin, actingAdminId);

  await assertUniqueUserFields({
    userName: data.userName,
    email: data.email,
    excludeUserId: admin._id,
  });

  admin.firstName = String(data.firstName || "").trim();
  admin.lastName = String(data.lastName || "").trim();
  if (data.cedula !== undefined) {
    admin.cedula = String(data.cedula || "").trim();
  }
  if (data.phone !== undefined) {
    admin.phone = String(data.phone || "").trim();
  }
  admin.userName = String(data.userName || "").trim().toLowerCase();
  admin.email = String(data.email || "").trim().toLowerCase();

  if (data.password && String(data.password).trim().length > 0) {
    admin.password = data.password;
  }

  await admin.save();
  return sanitizeAdmin(admin.toObject(), actingAdminId);
}

export async function updateUserStatus(userId, isActive, actingAdminId = null) {
  if (!isObjectId(userId)) {
    throw new AppError("User not found", 404);
  }

  const user = await User.findById(userId);
  assertUserCanBeModified(user, actingAdminId);

  user.isActive = Boolean(isActive);
  await user.save();

  return {
    id: String(user._id),
    firstName: user.firstName,
    lastName: user.lastName,
    userName: user.userName,
    email: user.email,
    role: user.role,
    isActive: Boolean(user.isActive),
    updatedAt: user.updatedAt,
  };
}

export async function listCommerceTypes(query = {}) {
  const { page, pageSize, skip, search, sort } = parseListQuery(query, {
    allowedSortFields: ["name", "createdAt", "updatedAt"],
    defaultSortBy: "name",
    defaultSortDirection: "asc",
  });

  const filter = {};
  const isActiveFilter = parseBooleanFilter(query.isActive);
  if (isActiveFilter !== undefined) {
    filter.isActive = isActiveFilter;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: regex }, { description: regex }];
  }

  const [types, total] = await Promise.all([
    CommerceType.find(filter).sort(sort).skip(skip).limit(pageSize).lean(),
    CommerceType.countDocuments(filter),
  ]);

  const typeIds = types.map((type) => type._id);
  const commerceCounts = typeIds.length
    ? await aggregateCountByField(
        Commerce,
        { commerceTypeId: { $in: typeIds } },
        "commerceTypeId",
      )
    : new Map();

  const items = types.map((type) =>
    formatCommerceType(type, commerceCounts.get(String(type._id)) || 0),
  );

  return buildPaginatedResponse({ items, total, page, pageSize });
}

export async function getCommerceTypeById(id) {
  if (!isObjectId(id)) {
    throw new AppError("Commerce type not found", 404);
  }

  const commerceType = await CommerceType.findById(id).lean();
  if (!commerceType) {
    throw new AppError("Commerce type not found", 404);
  }

  const commercesCount = await Commerce.countDocuments({
    commerceTypeId: commerceType._id,
  });

  return formatCommerceType(commerceType, commercesCount);
}

export async function createCommerceType(data, file) {
  if (!file) {
    throw new AppError("Commerce type icon is required", 400);
  }

  const normalizedName = String(data.name || "").trim();
  const existing = await CommerceType.findOne({
    name: { $regex: new RegExp(`^${escapeRegex(normalizedName)}$`, "i") },
  })
    .select("_id")
    .lean();

  if (existing) {
    throw new AppError("Commerce type name already exists", 409);
  }

  const parsedIsActive = parseBooleanFilter(data.isActive);
  const created = await CommerceType.create({
    name: normalizedName,
    description: String(data.description || "").trim(),
    icon: toWebUploadPath("commerce-types", file.filename),
    ...(parsedIsActive !== undefined ? { isActive: parsedIsActive } : {}),
  });

  return formatCommerceType(created.toObject(), 0);
}

export async function updateCommerceType(id, data, file) {
  if (!isObjectId(id)) {
    throw new AppError("Commerce type not found", 404);
  }

  const commerceType = await CommerceType.findById(id);
  if (!commerceType) {
    throw new AppError("Commerce type not found", 404);
  }

  const normalizedName = String(data.name || "").trim();
  const existing = await CommerceType.findOne({
    _id: { $ne: commerceType._id },
    name: { $regex: new RegExp(`^${escapeRegex(normalizedName)}$`, "i") },
  })
    .select("_id")
    .lean();

  if (existing) {
    throw new AppError("Commerce type name already exists", 409);
  }

  const previousIcon = commerceType.icon;
  commerceType.name = normalizedName;
  if (data.description !== undefined) {
    commerceType.description = String(data.description || "").trim();
  }
  const parsedIsActive = parseBooleanFilter(data.isActive);
  if (parsedIsActive !== undefined) {
    commerceType.isActive = parsedIsActive;
  }
  if (file) {
    commerceType.icon = toWebUploadPath("commerce-types", file.filename);
  }

  await commerceType.save();

  if (file && previousIcon && previousIcon !== commerceType.icon) {
    removeUploadedFile(previousIcon);
  }

  const commercesCount = await Commerce.countDocuments({
    commerceTypeId: commerceType._id,
  });

  return formatCommerceType(commerceType.toObject(), commercesCount);
}

export async function deleteCommerceType(id) {
  return deleteCommerceTypeCascade(id);
}
