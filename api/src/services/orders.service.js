import Address from "../models/address.model.js";
import Commerce from "../models/commerce.model.js";
import Configuration from "../models/configuration.model.js";
import Order from "../models/order.model.js";
import Product from "../models/product.model.js";
import User from "../models/user.model.js";
import AppError from "../utils/AppError.js";
import { ORDER_STATUSES, USER_ROLES } from "../utils/constants.js";
import { buildPaginatedResponse, parseListQuery } from "../utils/pagination.js";
import { isObjectId } from "../utils/validation.js";
import {
  assertProductsBelongToSameCommerce,
  calculateOrderTotals,
} from "./businessRules.service.js";

function resolveClientIdOrFail(reqUser) {
  const clientId = resolveUserId(reqUser);
  if (!clientId) {
    throw new AppError("Unauthorized", 401);
  }
  return clientId;
}

function resolveUserId(reqUser) {
  const userId =
    reqUser?.sub || reqUser?.id || reqUser?._id || reqUser?.userId || null;
  if (!userId || !isObjectId(userId)) {
    return null;
  }
  return String(userId);
}

function resolveCommerceIdOrFail(reqUser) {
  const commerceId = resolveUserId(reqUser);
  if (!commerceId) {
    throw new AppError("Unauthorized", 401);
  }
  return commerceId;
}

function resolveDeliveryIdOrFail(reqUser) {
  const deliveryId = resolveUserId(reqUser);
  if (!deliveryId) {
    throw new AppError("Unauthorized", 401);
  }
  return deliveryId;
}

function formatCommerce(commerce) {
  if (!commerce) return null;
  return {
    id: String(commerce._id),
    name: commerce.name,
    logo: commerce.logo,
  };
}

function formatOrderSummary(order) {
  return {
    id: String(order._id),
    status: order.status,
    commerce: formatCommerce(order.commerceId),
    total: order.total,
    itemsCount: order.items.reduce((count, item) => count + item.quantity, 0),
    createdAt: order.createdAt,
  };
}

function formatOrderDetail(order) {
  return {
    id: String(order._id),
    clientId: String(order.clientId),
    commerceId: String(order.commerceId?._id || order.commerceId),
    commerce: formatCommerce(order.commerceId),
    deliveryId: order.deliveryId ? String(order.deliveryId) : null,
    addressId: String(order.addressId),
    addressSnapshot: order.addressSnapshot,
    items: order.items.map((item) => ({
      productId: String(item.productId),
      name: item.name,
      image: item.image,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
    })),
    subtotal: order.subtotal,
    itbisPercentage: order.itbisPercentage,
    itbisAmount: order.itbisAmount,
    total: order.total,
    status: order.status,
    assignedAt: order.assignedAt,
    completedAt: order.completedAt,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

function formatCommerceOrderSummary(order) {
  return {
    ...formatOrderSummary(order),
    clientId: String(order.clientId),
  };
}

function formatDeliveryOrderSummary(order) {
  const summary = {
    ...formatOrderSummary(order),
    commerceId: String(order.commerceId?._id || order.commerceId),
    clientId: String(order.clientId),
  };
  if (order.status === ORDER_STATUSES.IN_PROGRESS) {
    summary.addressSnapshot = order.addressSnapshot;
  }
  return summary;
}

function formatDeliveryOrderDetail(order) {
  const detail = formatOrderDetail(order);
  if (order.status !== ORDER_STATUSES.IN_PROGRESS) {
    delete detail.addressId;
    delete detail.addressSnapshot;
    delete detail.address;
  }
  return detail;
}

function formatCommerceOrderDetail(order) {
  return {
    ...formatOrderDetail(order),
    canAssignDelivery: order.status === ORDER_STATUSES.PENDING,
  };
}

async function listOrders(filter, query, formatItem) {
  const { page, pageSize, skip } = parseListQuery(query, {
    defaultSortBy: "createdAt",
    defaultSortDirection: "desc",
  });
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(pageSize)
      .populate("commerceId", "name logo")
      .lean(),
    Order.countDocuments(filter),
  ]);

  return buildPaginatedResponse({
    items: orders.map(formatItem),
    total,
    page,
    pageSize,
  });
}

export async function createOrder(data = {}, reqUser = null) {
  const clientId = resolveClientIdOrFail(reqUser);
  const address = await Address.findById(data.addressId).lean();
  if (!address) {
    throw new AppError("Address not found", 404);
  }
  if (String(address.clientId) !== clientId) {
    throw new AppError(
      "Address does not belong to the authenticated client",
      400,
    );
  }

  const productIds = [...new Set(data.items.map((item) => String(item.productId)))];
  const products = await Product.find({ _id: { $in: productIds } }).lean();
  if (
    products.length !== productIds.length ||
    products.some((product) => product.isActive !== true)
  ) {
    throw new AppError("All products in the order must exist and be active", 400);
  }

  const commerceId = assertProductsBelongToSameCommerce(products);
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
    throw new AppError("All products in the order must belong to an active commerce", 400);
  }

  const productsById = new Map(
    products.map((product) => [String(product._id), product]),
  );
  const pricedItems = data.items.map((item) => {
    const product = productsById.get(String(item.productId));
    return {
      productId: product._id,
      name: product.name,
      image: product.image,
      unitPrice: product.price,
      quantity: Number(item.quantity),
    };
  });
  const totals = calculateOrderTotals(
    pricedItems,
    await Configuration.getItbisRate(),
  );

  const order = await Order.create({
    clientId,
    commerceId,
    addressId: address._id,
    addressSnapshot: {
      label: address.label,
      description: address.description,
      street: address.street,
      sector: address.sector,
      city: address.city,
      reference: address.reference,
    },
    ...totals,
  });

  return {
    id: String(order._id),
    status: order.status,
    commerceId: String(order.commerceId),
    clientId: String(order.clientId),
    addressId: String(order.addressId),
    subtotal: order.subtotal,
    itbisPercentage: order.itbisPercentage,
    itbisAmount: order.itbisAmount,
    total: order.total,
    createdAt: order.createdAt,
  };
}

export async function listMyOrders(query = {}, reqUser = null) {
  const clientId = resolveClientIdOrFail(reqUser);
  const filter = { clientId };
  if (query.status) {
    filter.status = query.status;
  }

  return listOrders(filter, query, formatOrderSummary);
}

export async function listCommerceOrders(query = {}, reqUser = null) {
  const commerceUserId = resolveCommerceIdOrFail(reqUser);
  const commerce = await Commerce.findOne({ userId: commerceUserId }, "_id").lean();
  const filter = { commerceId: commerce?._id || null };
  if (query.status) {
    filter.status = query.status;
  }
  return listOrders(filter, query, formatCommerceOrderSummary);
}

export async function getMyOrderById(id, reqUser = null) {
  const clientId = resolveClientIdOrFail(reqUser);
  if (!isObjectId(id)) {
    throw new AppError("Invalid order identifier", 400);
  }

  const order = await Order.findOne({ _id: id, clientId })
    .populate("commerceId", "name logo")
    .lean();
  if (!order) {
    throw new AppError("Order not found", 404);
  }

  return formatOrderDetail(order);
}

export async function getCommerceOrderById(id, reqUser = null) {
  const commerceUserId = resolveCommerceIdOrFail(reqUser);
  if (!isObjectId(id)) {
    throw new AppError("Invalid order identifier", 400);
  }

  const commerce = await Commerce.findOne({ userId: commerceUserId }, "_id").lean();
  const order = commerce
    ? await Order.findOne({ _id: id, commerceId: commerce._id })
        .populate("commerceId", "name logo")
        .lean()
    : null;
  if (!order) {
    throw new AppError("Order not found", 404);
  }

  return formatCommerceOrderDetail(order);
}

export async function assignDeliveryToOrder(id, reqUser = null) {
  const commerceUserId = resolveCommerceIdOrFail(reqUser);
  if (!isObjectId(id)) {
    throw new AppError("Invalid order identifier", 400);
  }

  const commerce = await Commerce.findOne({ userId: commerceUserId }, "_id").lean();
  const filter = commerce
    ? { _id: id, commerceId: commerce._id }
    : { _id: id, commerceId: null };
  const order = await Order.findOne(filter);
  if (!order) {
    throw new AppError("Order not found", 404);
  }
  if (order.status !== ORDER_STATUSES.PENDING) {
    throw new AppError("Only Pending orders can be assigned to delivery", 400);
  }

  const activeDeliveryIds = await Order.distinct("deliveryId", {
    status: ORDER_STATUSES.IN_PROGRESS,
    deliveryId: { $ne: null },
  });
  const unavailableCandidates = new Set(activeDeliveryIds.map(String));
  let delivery = null;

  while (true) {
    const candidate = await User.findOne({
      _id: { $nin: [...unavailableCandidates] },
      role: USER_ROLES.DELIVERY,
      isActive: true,
      isAvailable: true,
    })
      .sort({ _id: 1 })
      .select("_id")
      .lean();
    if (!candidate) {
      throw new AppError("No delivery available", 409);
    }

    unavailableCandidates.add(String(candidate._id));
    delivery = await User.findOneAndUpdate(
      {
        _id: candidate._id,
        role: USER_ROLES.DELIVERY,
        isActive: true,
        isAvailable: true,
      },
      { $set: { isAvailable: false } },
      { new: true, projection: { _id: 1 } },
    );
    if (delivery) {
      break;
    }
  }

  let assignedOrder = null;
  try {
    assignedOrder = await Order.findOneAndUpdate(
      {
        _id: id,
        commerceId: commerce?._id || null,
        status: ORDER_STATUSES.PENDING,
      },
      {
        $set: {
          deliveryId: delivery._id,
          status: ORDER_STATUSES.IN_PROGRESS,
          assignedAt: new Date(),
        },
      },
      { new: true },
    ).populate("commerceId", "name logo");
    if (!assignedOrder) {
      const currentOrder = await Order.findOne(filter).select("status").lean();
      if (!currentOrder) {
        throw new AppError("Order not found", 404);
      }
      throw new AppError("Only Pending orders can be assigned to delivery", 400);
    }
    return formatCommerceOrderDetail(assignedOrder);
  } finally {
    if (!assignedOrder) {
      const activeAssignment = await Order.exists({
        deliveryId: delivery._id,
        status: ORDER_STATUSES.IN_PROGRESS,
      });
      if (!activeAssignment) {
        await User.updateOne(
          { _id: delivery._id, isAvailable: false },
          { $set: { isAvailable: true } },
        );
      }
    }
  }
}

export async function listDeliveryOrders(query = {}, reqUser = null) {
  const deliveryId = resolveDeliveryIdOrFail(reqUser);
  const filter = { deliveryId };
  if (query.status) {
    filter.status = query.status;
  }
  return listOrders(filter, query, formatDeliveryOrderSummary);
}

export async function getDeliveryOrderById(id, reqUser = null) {
  const deliveryId = resolveDeliveryIdOrFail(reqUser);
  if (!isObjectId(id)) {
    throw new AppError("Invalid order identifier", 400);
  }

  const order = await Order.findOne({ _id: id, deliveryId })
    .populate("commerceId", "name logo")
    .lean();
  if (!order) {
    throw new AppError("Order not found", 404);
  }

  return formatDeliveryOrderDetail(order);
}

export async function completeOrder(id, reqUser = null) {
  const deliveryId = resolveDeliveryIdOrFail(reqUser);
  if (!isObjectId(id)) {
    throw new AppError("Invalid order identifier", 400);
  }

  const filter = { _id: id, deliveryId };
  const order = await Order.findOne(filter);
  if (!order) {
    throw new AppError("Order not found", 404);
  }
  if (order.status !== ORDER_STATUSES.IN_PROGRESS) {
    throw new AppError("Only InProgress orders can be completed", 400);
  }

  const completedOrder = await Order.findOneAndUpdate(
    { ...filter, status: ORDER_STATUSES.IN_PROGRESS },
    {
      $set: {
        status: ORDER_STATUSES.COMPLETED,
        completedAt: new Date(),
      },
    },
    { new: true },
  );
  if (!completedOrder) {
    throw new AppError("Only InProgress orders can be completed", 400);
  }

  await User.updateOne(
    { _id: deliveryId, role: USER_ROLES.DELIVERY },
    { $set: { isAvailable: true } },
  );

  return formatDeliveryOrderDetail(completedOrder);
}
