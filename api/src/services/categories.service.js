import Category from "../models/category.model.js";
import Commerce from "../models/commerce.model.js";
import Product from "../models/product.model.js";
import AppError from "../utils/AppError.js";
import { buildPaginatedResponse, parseListQuery } from "../utils/pagination.js";
import { cleanText, isObjectId } from "../utils/validation.js";

function escapeRegex(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function resolveAuthenticatedUserId(reqUser) {
  return reqUser?.sub || reqUser?.id || reqUser?._id || reqUser?.userId || null;
}

async function resolveCommerceIdOrFail(reqUser) {
  const userId = resolveAuthenticatedUserId(reqUser);
  if (!userId || !isObjectId(userId)) {
    throw new AppError("Unauthorized", 401);
  }

  const commerce = await Commerce.findOne({ userId }).select("_id").lean();
  if (!commerce) {
    throw new AppError("Commerce not found", 404);
  }

  return commerce._id;
}

function formatCategory(category, productsCount) {
  return {
    id: String(category._id),
    name: category.name,
    description: category.description,
    commerceId: String(category.commerceId),
    productsCount,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
  };
}

async function countProductsByCategory(categoryIds) {
  if (categoryIds.length === 0) return new Map();

  const counts = await Product.aggregate([
    { $match: { categoryId: { $in: categoryIds } } },
    { $group: { _id: "$categoryId", count: { $sum: 1 } } },
  ]);

  return new Map(counts.map(({ _id, count }) => [String(_id), count]));
}

async function findMyCategoryOrFail(categoryId, commerceId) {
  if (!isObjectId(categoryId)) {
    throw new AppError("Invalid category identifier", 400);
  }

  const category = await Category.findOne({
    _id: categoryId,
    commerceId,
  });
  if (!category) {
    throw new AppError("Category not found", 404);
  }

  return category;
}

export async function listMyCategories(query = {}, reqUser = null) {
  const commerceId = await resolveCommerceIdOrFail(reqUser);
  const { page, pageSize, skip, search, sort } = parseListQuery(query, {
    allowedSortFields: ["name", "createdAt", "updatedAt"],
    defaultSortBy: "name",
    defaultSortDirection: "asc",
  });

  const filter = { commerceId };
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: regex }, { description: regex }];
  }

  const [categories, total] = await Promise.all([
    Category.find(filter)
      .sort({ ...sort, _id: 1 })
      .skip(skip)
      .limit(pageSize)
      .lean(),
    Category.countDocuments(filter),
  ]);
  const productCounts = await countProductsByCategory(
    categories.map((category) => category._id),
  );

  return buildPaginatedResponse({
    items: categories.map((category) =>
      formatCategory(
        category,
        productCounts.get(String(category._id)) || 0,
      ),
    ),
    total,
    page,
    pageSize,
  });
}

export async function getMyCategoryById(categoryId, reqUser = null) {
  const commerceId = await resolveCommerceIdOrFail(reqUser);
  const category = await findMyCategoryOrFail(categoryId, commerceId);
  const productsCount = await Product.countDocuments({
    categoryId: category._id,
  });

  return formatCategory(category, productsCount);
}

export async function createCategory(data = {}, reqUser = null) {
  const commerceId = await resolveCommerceIdOrFail(reqUser);
  const category = await Category.create({
    commerceId,
    name: cleanText(data.name),
    description: cleanText(data.description),
  });

  return formatCategory(category.toObject(), 0);
}

export async function updateMyCategory(categoryId, data = {}, reqUser = null) {
  const commerceId = await resolveCommerceIdOrFail(reqUser);
  const category = await findMyCategoryOrFail(categoryId, commerceId);

  category.name = cleanText(data.name);
  category.description = cleanText(data.description);
  await category.save();

  const productsCount = await Product.countDocuments({
    categoryId: category._id,
  });
  return formatCategory(category.toObject(), productsCount);
}

export async function deleteMyCategory(categoryId, reqUser = null) {
  const commerceId = await resolveCommerceIdOrFail(reqUser);
  const category = await findMyCategoryOrFail(categoryId, commerceId);
  const productsCount = await Product.countDocuments({
    categoryId: category._id,
  });

  if (productsCount > 0) {
    throw new AppError("Category has associated products", 409);
  }

  await category.deleteOne();
}
