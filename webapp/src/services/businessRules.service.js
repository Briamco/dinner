import AppError from "../utils/AppError.js";
import { ORDER_STATUSES } from "../utils/constants.js";
import { round2 } from "../utils/validation.js";

export function calculateOrderTotals(items, itbisPercentage) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError("El pedido debe contener al menos un producto.", 400);
  }

  const parsedItbis = Number(itbisPercentage);
  if (!Number.isFinite(parsedItbis) || parsedItbis < 0 || parsedItbis > 100) {
    throw new AppError("El porcentaje de ITBIS no es válido.", 400);
  }

  let subtotal = 0;
  const normalizedItems = items.map((item) => {
    const quantity = Number(item?.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new AppError("Cada producto del pedido debe tener una cantidad entera mayor a 0.", 400);
    }

    const rawPrice = item?.unitPrice ?? item?.price;
    const unitPrice = Number(rawPrice);
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      throw new AppError("Cada producto del pedido debe tener un precio unitario válido.", 400);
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
    throw new AppError("Se requiere al menos un producto válido.", 400);
  }

  const commerceIds = new Set();
  for (const product of products) {
    if (!product || product.isActive === false) {
      throw new AppError("Todos los productos del pedido deben existir y estar activos.", 400);
    }
    commerceIds.add(String(product.commerceId));
  }

  if (commerceIds.size !== 1) {
    throw new AppError("Todos los productos de un pedido deben pertenecer al mismo comercio.", 400);
  }

  const [commerceId] = commerceIds;
  if (expectedCommerceId && String(expectedCommerceId) !== commerceId) {
    throw new AppError("Los productos no pertenecen al comercio indicado.", 400);
  }

  return commerceId;
}

export function assertUserCanBeModified(targetUser, actingAdminId) {
  if (!targetUser) {
    throw new AppError("Usuario no encontrado.", 404);
  }

  if (targetUser.isDefaultAdmin) {
    throw new AppError("El administrador por defecto no puede ser modificado.", 403);
  }

  if (
    actingAdminId &&
    String(targetUser._id || targetUser.id) === String(actingAdminId)
  ) {
    throw new AppError("El administrador autenticado no puede editar ni inactivar su propia cuenta.", 403);
  }
}

export function assertAccountIsActive(user) {
  if (!user || !user.isActive) {
    throw new AppError(
      "Su cuenta está inactiva, revise su correo o contacte a un administrador.",
      401,
    );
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
