import Category from "../models/category.model.js";
import Commerce from "../models/commerce.model.js";
import Product from "../models/product.model.js";
import {
  removeUploadedFile,
  toWebUploadPath,
} from "../middlewares/upload.js";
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

function formatProduct(product) {
  return {
    id: String(product._id),
    name: product.name,
    description: product.description,
    price: product.price,
    image: product.image,
    categoryId: String(product.categoryId),
    commerceId: String(product.commerceId),
    isActive: Boolean(product.isActive),
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}

async function assertCategoryBelongsToCommerce(categoryId, commerceId) {
  if (!isObjectId(categoryId)) {
    throw new AppError("Invalid category identifier", 400);
  }

  const category = await Category.findOne({
    _id: categoryId,
    commerceId,
  })
    .select("_id")
    .lean();
  if (!category) {
    throw new AppError("Category not found", 404);
  }

  return category._id;
}

async function findMyProductOrFail(productId, commerceId) {
  if (!isObjectId(productId)) {
    throw new AppError("Invalid product identifier", 400);
  }

  const product = await Product.findOne({
    _id: productId,
    commerceId,
  });
  if (!product) {
    throw new AppError("Product not found", 404);
  }

  return product;
}

function parseIsActiveFilter(value) {
  if (value === undefined) return undefined;
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  throw new AppError("isActive must be true or false", 400);
}

function parsePrice(value) {
  const price = Number(value);
  if (!Number.isFinite(price) || price < 0.01) {
    throw new AppError("price must be a number greater than 0", 400);
  }
  return price;
}

export async function listMyProducts(query = {}, reqUser = null) {
  const commerceId = await resolveCommerceIdOrFail(reqUser);
  const { page, pageSize, skip, search, sort } = parseListQuery(query, {
    allowedSortFields: [
      "name",
      "price",
      "createdAt",
      "updatedAt",
      "isActive",
    ],
    defaultSortBy: "createdAt",
    defaultSortDirection: "desc",
  });

  const filter = { commerceId };
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: regex }, { description: regex }];
  }
  if (query.categoryId !== undefined) {
    if (!isObjectId(query.categoryId)) {
      throw new AppError("Invalid category identifier", 400);
    }
    filter.categoryId = query.categoryId;
  }
  const isActive = parseIsActiveFilter(query.isActive);
  if (isActive !== undefined) {
    filter.isActive = isActive;
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort({ ...sort, _id: 1 })
      .skip(skip)
      .limit(pageSize)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return buildPaginatedResponse({
    items: products.map(formatProduct),
    total,
    page,
    pageSize,
  });
}

export async function getMyProductById(productId, reqUser = null) {
  const commerceId = await resolveCommerceIdOrFail(reqUser);
  const product = await findMyProductOrFail(productId, commerceId);
  return formatProduct(product.toObject());
}

export async function createProduct(data = {}, file = null, reqUser = null) {
  const commerceId = await resolveCommerceIdOrFail(reqUser);
  if (!file) {
    throw new AppError("Product image is required", 400);
  }

  const categoryId = await assertCategoryBelongsToCommerce(
    data.categoryId,
    commerceId,
  );
  const product = await Product.create({
    commerceId,
    categoryId,
    name: cleanText(data.name),
    description: cleanText(data.description),
    price: parsePrice(data.price),
    image: toWebUploadPath("products", file.filename),
  });

  return formatProduct(product.toObject());
}

export async function updateMyProduct(
  productId,
  data = {},
  file = null,
  reqUser = null,
) {
  const commerceId = await resolveCommerceIdOrFail(reqUser);
  const product = await findMyProductOrFail(productId, commerceId);
  const categoryId = await assertCategoryBelongsToCommerce(
    data.categoryId,
    commerceId,
  );
  const previousImage = product.image;

  product.name = cleanText(data.name);
  product.description = cleanText(data.description);
  product.price = parsePrice(data.price);
  product.categoryId = categoryId;
  if (file) {
    product.image = toWebUploadPath("products", file.filename);
  }

  await product.save();

  if (file && previousImage && previousImage !== product.image) {
    removeUploadedFile(previousImage);
  }

  return formatProduct(product.toObject());
}

export async function deleteMyProduct(productId, reqUser = null) {
  const commerceId = await resolveCommerceIdOrFail(reqUser);
  const product = await findMyProductOrFail(productId, commerceId);
  await product.deleteOne();
  removeUploadedFile(product.image);
}
