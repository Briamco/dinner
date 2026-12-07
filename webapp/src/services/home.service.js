import mongoose from "mongoose";
import Commerce from "../models/commerce.model.js";
import CommerceType from "../models/commerceType.model.js";
import Product from "../models/product.model.js";
import "../models/user.model.js";
import { USER_ROLES } from "../utils/constants.js";
import { isObjectId } from "../utils/validation.js";

const FALLBACK_IMAGE = "/images/dinner.svg";

function emptyHomeData(search = "") {
  return {
    commerceTypes: [],
    commerces: [],
    heroImages: [],
    heroPrimaryImage: null,
    heroSecondaryImages: [],
    activeType: null,
    search: String(search ?? "").trim(),
    hasFilters: false,
    stats: {
      commerceTypesCount: 0,
      commercesCount: 0,
      productsCount: 0,
    },
  };
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function collectHeroImages(commerces, commerceTypes) {
  const seen = new Set();
  const images = [];

  const pushImage = (src, alt) => {
    if (!src || src === FALLBACK_IMAGE || seen.has(src) || images.length >= 3) {
      return;
    }
    seen.add(src);
    images.push({ src, alt });
  };

  for (const commerce of commerces) {
    if (commerce.sampleImage) {
      pushImage(commerce.sampleImage, `Plato destacado de ${commerce.name}`);
    }
  }
  for (const commerce of commerces) {
    if (commerce.logo) {
      pushImage(commerce.logo, commerce.name);
    }
  }
  for (const type of commerceTypes) {
    if (type.icon) {
      pushImage(type.icon, type.name);
    }
  }

  return images;
}

/**
 * Obtiene los datos reales desde MongoDB para la página principal pública de Dinner.
 */
export async function getPublicHomeData({ search = "", commerceTypeId = "" } = {}) {
  const trimmedSearch = String(search ?? "").trim();

  if (mongoose.connection.readyState !== 1) {
    return emptyHomeData(trimmedSearch);
  }

  const [rawTypes, rawCommerces, productStats] = await Promise.all([
    CommerceType.find({ isActive: true }).sort({ name: 1 }).lean(),
    Commerce.find({})
      .populate({ path: "userId", select: "isActive role" })
      .populate({ path: "commerceTypeId", select: "name icon isActive" })
      .sort({ name: 1 })
      .lean(),
    Product.aggregate([
      { $match: { isActive: true } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: "$commerceId",
          productCount: { $sum: 1 },
          minPrice: { $min: "$price" },
          sampleImage: { $first: "$image" },
        },
      },
    ]),
  ]);

  const statsByCommerce = new Map(
    productStats.map((entry) => [
      String(entry._id),
      {
        productCount: entry.productCount || 0,
        minPrice: entry.minPrice ?? null,
        sampleImage: entry.sampleImage || null,
      },
    ]),
  );

  const activeCommerces = rawCommerces
    .filter(
      (commerce) =>
        commerce.userId?.isActive &&
        commerce.userId.role === USER_ROLES.COMMERCE &&
        commerce.commerceTypeId?.isActive !== false,
    )
    .map((commerce) => {
      const id = String(commerce._id);
      const typeId = String(commerce.commerceTypeId?._id || commerce.commerceTypeId || "");
      const stats = statsByCommerce.get(id) || {
        productCount: 0,
        minPrice: null,
        sampleImage: null,
      };
      return {
        ...commerce,
        id,
        commerceTypeId: typeId,
        commerceTypeName: commerce.commerceTypeId?.name || "Comercio",
        logo: commerce.logo || FALLBACK_IMAGE,
        productCount: stats.productCount,
        minPrice: stats.minPrice,
        sampleImage: stats.sampleImage,
      };
    });

  const countByType = new Map();
  let totalProducts = 0;
  for (const commerce of activeCommerces) {
    totalProducts += commerce.productCount;
    if (commerce.commerceTypeId) {
      countByType.set(
        commerce.commerceTypeId,
        (countByType.get(commerce.commerceTypeId) || 0) + 1,
      );
    }
  }

  const selectedTypeId = isObjectId(commerceTypeId) ? String(commerceTypeId) : "";

  const commerceTypes = rawTypes.map((type) => {
    const id = String(type._id);
    return {
      ...type,
      id,
      icon: type.icon || FALLBACK_IMAGE,
      commerceCount: countByType.get(id) || 0,
      isSelected: selectedTypeId === id,
    };
  });

  const activeType = commerceTypes.find((type) => type.isSelected) || null;
  const heroImages = collectHeroImages(activeCommerces, commerceTypes);

  let filteredCommerces = activeCommerces;
  if (activeType) {
    filteredCommerces = filteredCommerces.filter(
      (commerce) => commerce.commerceTypeId === activeType.id,
    );
  }
  if (trimmedSearch) {
    const pattern = new RegExp(escapeRegex(trimmedSearch), "i");
    filteredCommerces = filteredCommerces.filter(
      (commerce) =>
        pattern.test(commerce.name || "") ||
        pattern.test(commerce.description || "") ||
        pattern.test(commerce.commerceTypeName || ""),
    );
  }

  return {
    commerceTypes,
    commerces: filteredCommerces,
    heroImages,
    heroPrimaryImage: heroImages[0] || null,
    heroSecondaryImages: heroImages.slice(1, 3),
    activeType,
    search: trimmedSearch,
    hasFilters: Boolean(activeType || trimmedSearch),
    stats: {
      commerceTypesCount: commerceTypes.length,
      commercesCount: activeCommerces.length,
      productsCount: totalProducts,
    },
  };
}
