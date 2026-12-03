import Address from "../models/address.model.js";
import Commerce from "../models/commerce.model.js";
import Configuration from "../models/configuration.model.js";
import Order from "../models/order.model.js";
import Product from "../models/product.model.js";
import AppError from "../utils/AppError.js";
import { USER_ROLES } from "../utils/constants.js";
import { buildPaginatedResponse, parseListQuery } from "../utils/pagination.js";
import { isObjectId } from "../utils/validation.js";
import {
  assertProductsBelongToSameCommerce,
  calculateOrderTotals,
} from "./businessRules.service.js";

function resolveClientIdOrFail(reqUser) {
  const clientId =
    reqUser?.sub || reqUser?.id || reqUser?._id || reqUser?.userId || null;
  if (!clientId || !isObjectId(clientId)) {
    throw new AppError("Unauthorized", 401);
  }
  return String(clientId);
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
  const { page, pageSize, skip } = parseListQuery(query, {
    defaultSortBy: "createdAt",
    defaultSortDirection: "desc",
  });
  const filter = { clientId };
  if (query.status) {
    filter.status = query.status;
  }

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
    items: orders.map(formatOrderSummary),
    total,
    page,
    pageSize,
  });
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
