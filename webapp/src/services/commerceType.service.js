import { mongoose } from "../config/database.js";
import { removeUploadedFile } from "../middlewares/upload.js";
import Category from "../models/category.model.js";
import Commerce from "../models/commerce.model.js";
import CommerceType from "../models/commerceType.model.js";
import Favorite from "../models/favorite.model.js";
import Order from "../models/order.model.js";
import Product from "../models/product.model.js";
import User from "../models/user.model.js";
import AppError from "../utils/AppError.js";
import { ORDER_STATUSES, USER_ROLES } from "../utils/constants.js";
import { isObjectId } from "../utils/validation.js";

function isUnsupportedTransactionError(error) {
  return (
    error?.code === 20 ||
    /Transaction numbers are only allowed/i.test(error?.message || "")
  );
}

export async function deleteCommerceTypeCascade(commerceTypeId) {
  if (!isObjectId(commerceTypeId)) {
    throw new AppError("El identificador del tipo de comercio no es válido.", 400);
  }

  async function runCascade(session = null) {
    const opts = session ? { session } : {};

    const commerceType = await CommerceType.findById(commerceTypeId, null, opts);
    if (!commerceType) {
      throw new AppError("Tipo de comercio no encontrado.", 404);
    }

    const commerces = await Commerce.find(
      { commerceTypeId: commerceType._id },
      "_id userId logo",
      opts,
    );

    const commerceIds = commerces.map((commerce) => commerce._id);
    const commerceUserIds = commerces.map((commerce) => commerce.userId);
    const commerceLogos = commerces.map((commerce) => commerce.logo);

    const products = commerceIds.length
      ? await Product.find({ commerceId: { $in: commerceIds } }, "_id image", opts)
      : [];
    const productImages = products.map((product) => product.image);

    const inProgressOrders = commerceIds.length
      ? await Order.find(
          {
            commerceId: { $in: commerceIds },
            status: ORDER_STATUSES.IN_PROGRESS,
            deliveryId: { $ne: null },
          },
          "deliveryId",
          opts,
        )
      : [];

    const affectedDeliveryIds = [
      ...new Set(inProgressOrders.map((order) => String(order.deliveryId))),
    ];

    const favoritesRes = commerceIds.length
      ? await Favorite.deleteMany({ commerceId: { $in: commerceIds } }, opts)
      : { deletedCount: 0 };

    const ordersRes = commerceIds.length
      ? await Order.deleteMany({ commerceId: { $in: commerceIds } }, opts)
      : { deletedCount: 0 };

    let releasedDeliveries = 0;
    if (affectedDeliveryIds.length > 0) {
      const stillBusyQuery = Order.distinct("deliveryId", {
        deliveryId: { $in: affectedDeliveryIds },
        status: ORDER_STATUSES.IN_PROGRESS,
      });
      if (session) stillBusyQuery.session(session);
      const stillBusyIds = new Set(
        (await stillBusyQuery).map((id) => String(id)),
      );

      const deliveryIdsToRelease = affectedDeliveryIds.filter(
        (id) => !stillBusyIds.has(id),
      );

      if (deliveryIdsToRelease.length > 0) {
        const releaseRes = await User.updateMany(
          {
            _id: { $in: deliveryIdsToRelease },
            role: USER_ROLES.DELIVERY,
          },
          { $set: { isAvailable: true } },
          opts,
        );
        releasedDeliveries = releaseRes.modifiedCount || 0;
      }
    }

    const productsRes = commerceIds.length
      ? await Product.deleteMany({ commerceId: { $in: commerceIds } }, opts)
      : { deletedCount: 0 };

    const categoriesRes = commerceIds.length
      ? await Category.deleteMany({ commerceId: { $in: commerceIds } }, opts)
      : { deletedCount: 0 };

    const commercesRes = commerceIds.length
      ? await Commerce.deleteMany({ _id: { $in: commerceIds } }, opts)
      : { deletedCount: 0 };

    const commerceUsersRes = commerceUserIds.length
      ? await User.deleteMany(
          {
            _id: { $in: commerceUserIds },
            role: USER_ROLES.COMMERCE,
            isDefaultAdmin: { $ne: true },
          },
          opts,
        )
      : { deletedCount: 0 };

    await CommerceType.deleteOne({ _id: commerceType._id }, opts);

    return {
      deletedCommerceTypeId: String(commerceType._id),
      filesToRemove: [
        commerceType.icon,
        ...commerceLogos,
        ...productImages,
      ].filter(Boolean),
      deletedCounts: {
        commerceTypes: 1,
        commerces: commercesRes.deletedCount || 0,
        commerceUsers: commerceUsersRes.deletedCount || 0,
        categories: categoriesRes.deletedCount || 0,
        products: productsRes.deletedCount || 0,
        orders: ordersRes.deletedCount || 0,
        favorites: favoritesRes.deletedCount || 0,
        releasedDeliveries,
      },
    };
  }

  let result;
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      result = await runCascade(session);
    });
  } catch (error) {
    if (!isUnsupportedTransactionError(error)) {
      throw error;
    }
    result = await runCascade(null);
  } finally {
    await session.endSession();
  }

  for (const webPath of result.filesToRemove) {
    removeUploadedFile(webPath);
  }

  return {
    deletedCommerceTypeId: result.deletedCommerceTypeId,
    deletedCounts: result.deletedCounts,
  };
}
