import AppError from "../utils/AppError.js";
import { ORDER_STATUSES } from "../utils/constants.js";
import { round2 } from "../utils/validation.js";

export function calculateOrderTotals(items, itbisPercentage) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError("Order must contain at least one item", 400);
  }

  const parsedItbis = Number(itbisPercentage);
  if (!Number.isFinite(parsedItbis) || parsedItbis < 0 || parsedItbis > 100) {
    throw new AppError("Invalid ITBIS percentage", 400);
  }

  let subtotal = 0;
  const normalizedItems = items.map((item) => {
    const quantity = Number(item?.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new AppError("Each order item must have an integer quantity > 0", 400);
    }

    const rawPrice = item?.unitPrice ?? item?.price;
    const unitPrice = Number(rawPrice);
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      throw new AppError("Each order item must have a valid unit price", 400);
    }

    const normalizedUnitPrice = round2(unitPrice);
    const lineTotal = round2(normalizedUnitPrice * quantity);
    subtotal = round2(subtotal + lineTotal);

    return {
      ...item,
      unitPrice: normalizedUnitPrice,
      quantity,
      lineTotal,
    };
  });

  const itbisAmount = round2(subtotal * (parsedItbis / 100));
  const total = round2(subtotal + itbisAmount);

  return {
    subtotal,
    itbisPercentage: parsedItbis,
    itbisAmount,
    total,
    items: normalizedItems,
  };
}

export function assertProductsBelongToSameCommerce(
  products,
  expectedCommerceId = null,
) {
  if (!Array.isArray(products) || products.length === 0) {
    throw new AppError("At least one valid product is required", 400);
  }

  const commerceIds = new Set();
  for (const product of products) {
    if (!product || product.isActive === false) {
      throw new AppError("All products in the order must exist and be active", 400);
    }
    commerceIds.add(String(product.commerceId));
  }

  if (commerceIds.size !== 1) {
    throw new AppError("All products in an order must belong to the same commerce", 400);
  }

  const [commerceId] = commerceIds;
  if (expectedCommerceId && String(expectedCommerceId) !== commerceId) {
    throw new AppError("Products do not belong to the specified commerce", 400);
  }

  return commerceId;
}

export function assertUserCanBeModified(targetUser, actingAdminId) {
  if (!targetUser) {
    throw new AppError("User not found", 404);
  }

  if (targetUser.isDefaultAdmin) {
    throw new AppError("Default administrator cannot be modified", 403);
  }

  if (
    actingAdminId &&
    String(targetUser._id || targetUser.id) === String(actingAdminId)
  ) {
    throw new AppError("Authenticated administrator cannot modify their own account", 403);
  }
}

export function assertAccountIsActive(user) {
  if (!user || !user.isActive) {
    throw new AppError("Account is inactive. Please verify your email or contact an administrator.", 401);
  }
}

export function formatOrderForDelivery(order) {
  if (!order) return null;
  const plain = typeof order.toObject === "function" ? order.toObject() : { ...order };

  if (plain.status === ORDER_STATUSES.COMPLETED) {
    delete plain.addressId;
    delete plain.addressSnapshot;
    delete plain.address;
  }

  return plain;
}
