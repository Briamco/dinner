import { mongoose } from "../config/database.js";
import Category from "../models/category.model.js";
import Commerce from "../models/commerce.model.js";
import CommerceType from "../models/commerceType.model.js";
import Favorite from "../models/favorite.model.js";
import Product from "../models/product.model.js";
import User from "../models/user.model.js";
import AppError from "../utils/AppError.js";
import { USER_ROLES } from "../utils/constants.js";
import { buildPaginatedResponse, parseListQuery } from "../utils/pagination.js";
import { isObjectId } from "../utils/validation.js";

function escapeRegex(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function resolveAuthenticatedUserId(reqUser) {
  return reqUser?.sub || reqUser?.id || reqUser?._id || reqUser?.userId || null;
}

function formatCommerceTypeSummary(commerceType) {
  return {
    id: String(commerceType._id),
    name: commerceType.name,
    description: commerceType.description || "",
    icon: commerceType.icon,
    isActive: Boolean(commerceType.isActive),
    createdAt: commerceType.createdAt,
    updatedAt: commerceType.updatedAt,
  };
}

function formatCommerceForClient(commerce, commerceType, isFavorite = false) {
  return {
    id: String(commerce._id),
    name: commerce.name,
    description: commerce.description || "",
    logo: commerce.logo,
    phone: commerce.phone,
    openingTime: commerce.openingTime,
    closingTime: commerce.closingTime,
    commerceTypeId: String(commerceType._id),
    commerceType: {
      id: String(commerceType._id),
      name: commerceType.name,
      description: commerceType.description || "",
      icon: commerceType.icon,
    },
    isFavorite: Boolean(isFavorite),
    createdAt: commerce.createdAt,
    updatedAt: commerce.updatedAt,
  };
}

function formatProductForCatalog(product) {
  return {
    id: String(product._id),
    name: product.name,
    description: product.description || "",
    price: product.price,
    image: product.image,
    categoryId: String(product.categoryId),
    commerceId: String(product.commerceId),
    isActive: Boolean(product.isActive),
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}

export async function listActiveCommerceTypes(query = {}) {
  const { page, pageSize, skip, search, sort } = parseListQuery(query, {
    allowedSortFields: ["name", "createdAt", "updatedAt"],
    defaultSortBy: "name",
    defaultSortDirection: "asc",
  });

  const filter = { isActive: true };
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: regex }, { description: regex }];
  }

  const [commerceTypes, total] = await Promise.all([
    CommerceType.find(filter)
      .sort({ ...sort, _id: 1 })
      .skip(skip)
      .limit(pageSize)
      .lean(),
    CommerceType.countDocuments(filter),
  ]);

  const items = commerceTypes.map(formatCommerceTypeSummary);
  return buildPaginatedResponse({ items, total, page, pageSize });
}

export async function listActiveCommerces(query = {}, clientUser = null) {
  const { page, pageSize, skip, search, sort } = parseListQuery(query, {
    allowedSortFields: ["name", "createdAt", "updatedAt"],
    defaultSortBy: "name",
    defaultSortDirection: "asc",
  });

  const baseMatch = {};
  if (query.commerceTypeId) {
    if (!isObjectId(query.commerceTypeId)) {
      return buildPaginatedResponse({ items: [], total: 0, page, pageSize });
    }
    baseMatch.commerceTypeId = new mongoose.Types.ObjectId(
      String(query.commerceTypeId),
    );
  }

  if (search) {
    baseMatch.name = new RegExp(escapeRegex(search), "i");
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
    { $unwind: "$owner" },
    {
      $lookup: {
        from: CommerceType.collection.name,
        localField: "commerceTypeId",
        foreignField: "_id",
        as: "commerceType",
      },
    },
    { $unwind: "$commerceType" },
    {
      $match: {
        "owner.isActive": true,
        "owner.role": USER_ROLES.COMMERCE,
        "commerceType.isActive": true,
      },
    },
    {
      $facet: {
        items: [
          { $sort: { ...sort, _id: 1 } },
          { $skip: skip },
          { $limit: pageSize },
        ],
        totalCount: [{ $count: "total" }],
      },
    },
  ];

  const [aggregated] = await Commerce.aggregate(pipeline);
  const commerces = aggregated?.items || [];
  const total = aggregated?.totalCount?.[0]?.total || 0;

  const clientId = resolveAuthenticatedUserId(clientUser);
  const commerceIds = commerces.map((commerce) => commerce._id);

  let favoriteCommerceIds = new Set();
  if (commerceIds.length > 0 && clientId && isObjectId(clientId)) {
    const favorites = await Favorite.find({
      clientId,
      commerceId: { $in: commerceIds },
    })
      .select("commerceId")
      .lean();
    favoriteCommerceIds = new Set(
      favorites.map((favorite) => String(favorite.commerceId)),
    );
  }

  const items = commerces.map((commerce) =>
    formatCommerceForClient(
      commerce,
      commerce.commerceType,
      favoriteCommerceIds.has(String(commerce._id)),
    ),
  );

  return buildPaginatedResponse({ items, total, page, pageSize });
}

export async function getActiveCommerceCatalog(commerceId, clientUser = null) {
  if (!isObjectId(commerceId)) {
    throw new AppError("Commerce not found", 404);
  }

  const commerce = await Commerce.findById(commerceId)
    .populate("userId", "role isActive")
    .populate("commerceTypeId", "name description icon isActive")
    .lean();

  const owner = commerce?.userId;
  const commerceType = commerce?.commerceTypeId;

  if (
    !commerce ||
    commerce.isActive === false ||
    !owner ||
    owner.role !== USER_ROLES.COMMERCE ||
    owner.isActive !== true ||
    !commerceType ||
    commerceType.isActive !== true
  ) {
    throw new AppError("Commerce not found", 404);
  }

  const clientId = resolveAuthenticatedUserId(clientUser);

  const [categories, activeProducts, favoriteDoc] = await Promise.all([
    Category.find({ commerceId: commerce._id })
      .sort({ name: 1, createdAt: 1 })
      .lean(),
    Product.find({ commerceId: commerce._id, isActive: true })
      .sort({ name: 1, createdAt: 1 })
      .lean(),
    clientId && isObjectId(clientId)
      ? Favorite.exists({ clientId, commerceId: commerce._id })
      : Promise.resolve(null),
  ]);

  const productsByCategory = new Map();
  for (const product of activeProducts) {
    const categoryKey = String(product.categoryId);
    if (!productsByCategory.has(categoryKey)) {
      productsByCategory.set(categoryKey, []);
    }
    productsByCategory.get(categoryKey).push(formatProductForCatalog(product));
  }

  const groupedCategories = categories
    .map((category) => {
      const categoryId = String(category._id);
      const products = productsByCategory.get(categoryId) || [];
      return {
        id: categoryId,
        name: category.name,
        description: category.description || "",
        commerceId: String(category.commerceId),
        productsCount: products.length,
        products,
      };
    })
    .filter((category) => category.products.length > 0);

  return {
    commerce: formatCommerceForClient(
      commerce,
      commerceType,
      Boolean(favoriteDoc),
    ),
    categories: groupedCategories,
  };
}
