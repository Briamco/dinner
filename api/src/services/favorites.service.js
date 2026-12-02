import Commerce from "../models/commerce.model.js";
import Favorite from "../models/favorite.model.js";
import AppError from "../utils/AppError.js";
import { USER_ROLES } from "../utils/constants.js";
import { buildPaginatedResponse, parseListQuery } from "../utils/pagination.js";
import { isObjectId } from "../utils/validation.js";

function resolveClientIdOrFail(reqUser) {
  const clientId =
    reqUser?.sub || reqUser?.id || reqUser?._id || reqUser?.userId || null;
  if (!clientId || !isObjectId(clientId)) {
    throw new AppError("Unauthorized", 401);
  }
  return clientId;
}

function formatCommerce(commerce) {
  if (!commerce) return null;

  const commerceType = commerce.commerceTypeId;
  return {
    id: String(commerce._id),
    name: commerce.name,
    description: commerce.description || "",
    logo: commerce.logo,
    phone: commerce.phone,
    openingTime: commerce.openingTime,
    closingTime: commerce.closingTime,
    commerceTypeId: commerceType?._id ? String(commerceType._id) : null,
    commerceType: commerceType
      ? {
          id: String(commerceType._id),
          name: commerceType.name,
          description: commerceType.description || "",
          icon: commerceType.icon,
        }
      : null,
  };
}

function formatFavorite(favorite) {
  const commerce = favorite.commerceId;
  return {
    id: String(favorite._id),
    commerceId: commerce?._id
      ? String(commerce._id)
      : String(favorite.commerceId),
    commerce: formatCommerce(commerce),
    createdAt: favorite.createdAt,
    updatedAt: favorite.updatedAt,
  };
}

export async function listMyFavorites(query = {}, reqUser = null) {
  const clientId = resolveClientIdOrFail(reqUser);
  const { page, pageSize, skip, sort } = parseListQuery(query, {
    allowedSortFields: ["createdAt", "updatedAt"],
    defaultSortBy: "createdAt",
    defaultSortDirection: "desc",
  });

  const filter = { clientId };
  const [favorites, total] = await Promise.all([
    Favorite.find(filter)
      .sort({ ...sort, _id: 1 })
      .skip(skip)
      .limit(pageSize)
      .populate({
        path: "commerceId",
        select:
          "name description logo phone openingTime closingTime commerceTypeId",
        populate: {
          path: "commerceTypeId",
          select: "name description icon",
        },
      })
      .lean(),
    Favorite.countDocuments(filter),
  ]);

  return buildPaginatedResponse({
    items: favorites.map(formatFavorite),
    total,
    page,
    pageSize,
  });
}

export async function createFavorite(data = {}, reqUser = null) {
  const clientId = resolveClientIdOrFail(reqUser);
  const { commerceId } = data;

  if (!isObjectId(commerceId)) {
    throw new AppError("Invalid commerce identifier", 400);
  }

  const commerce = await Commerce.findById(commerceId)
    .populate("userId", "role isActive")
    .populate("commerceTypeId", "isActive")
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

  const existing = await Favorite.exists({ clientId, commerceId });
  if (existing) {
    throw new AppError("Commerce is already in favorites", 409);
  }

  try {
    const favorite = await Favorite.create({ clientId, commerceId });
    const populated = await Favorite.findById(favorite._id)
      .populate({
        path: "commerceId",
        select:
          "name description logo phone openingTime closingTime commerceTypeId",
        populate: {
          path: "commerceTypeId",
          select: "name description icon",
        },
      })
      .lean();
    return formatFavorite(populated);
  } catch (error) {
    if (error?.code === 11000) {
      throw new AppError("Commerce is already in favorites", 409);
    }
    throw error;
  }
}

export async function deleteMyFavorite(commerceId, reqUser = null) {
  const clientId = resolveClientIdOrFail(reqUser);
  if (!isObjectId(commerceId)) {
    throw new AppError("Invalid commerce identifier", 400);
  }

  const deleted = await Favorite.findOneAndDelete({ clientId, commerceId });
  if (!deleted) {
    throw new AppError("Favorite not found", 404);
  }
}
