import Address from "../models/address.model.js";
import Category from "../models/category.model.js";
import Commerce from "../models/commerce.model.js";
import CommerceType from "../models/commerceType.model.js";
import Configuration from "../models/configuration.model.js";
import Favorite from "../models/favorite.model.js";
import Order from "../models/order.model.js";
import Product from "../models/product.model.js";
import User from "../models/user.model.js";
import AppError from "../utils/AppError.js";
import { toWebUploadPath } from "../middlewares/upload.js";
import { ORDER_STATUSES, USER_ROLES } from "../utils/constants.js";
import { isObjectId } from "../utils/validation.js";
import {
  assertProductsBelongToSameCommerce,
  calculateOrderTotals,
} from "./businessRules.service.js";

function clientId(user) {
  if (!user?.id || !isObjectId(user.id))
    throw new AppError("Sesión inválida.", 401);
  return user.id;
}

function imageUrl(value) {
  return value || "/images/appcenar.svg";
}

export async function listHomeData() {
  return CommerceType.find({ isActive: true }).sort({ name: 1 }).lean();
}

export async function listCommerces(commerceTypeId, search = "") {
  if (!isObjectId(commerceTypeId))
    throw new AppError("Tipo de comercio no encontrado.", 404);
  const type = await CommerceType.findOne({
    _id: commerceTypeId,
    isActive: true,
  }).lean();
  if (!type) throw new AppError("Tipo de comercio no encontrado.", 404);

  const filter = { commerceTypeId: type._id };
  if (search.trim())
    filter.name = new RegExp(
      search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
  const commerces = await Commerce.find(filter)
    .populate({ path: "userId", select: "isActive role" })
    .sort({ name: 1 })
    .lean();
  return {
    type,
    commerces: commerces
      .filter(
        (commerce) =>
          commerce.userId?.isActive &&
          commerce.userId.role === USER_ROLES.COMMERCE,
      )
      .map((commerce) => ({
        ...commerce,
        id: String(commerce._id),
        logo: imageUrl(commerce.logo),
      })),
  };
}

export async function getCatalog(commerceId, user) {
  if (!isObjectId(commerceId))
    throw new AppError("Comercio no encontrado.", 404);
  const commerce = await Commerce.findById(commerceId)
    .populate({ path: "userId", select: "isActive role" })
    .populate("commerceTypeId", "name icon")
    .lean();
  if (
    !commerce ||
    !commerce.userId?.isActive ||
    commerce.userId.role !== USER_ROLES.COMMERCE
  ) {
    throw new AppError("Comercio no encontrado.", 404);
  }

  const [categories, products, favorite] = await Promise.all([
    Category.find({ commerceId }).sort({ name: 1 }).lean(),
    Product.find({ commerceId, isActive: true }).sort({ name: 1 }).lean(),
    Favorite.exists({ clientId: clientId(user), commerceId }),
  ]);
  const productsByCategory = new Map();
  for (const product of products) {
    const key = String(product.categoryId);
    if (!productsByCategory.has(key)) productsByCategory.set(key, []);
    productsByCategory.get(key).push({
      ...product,
      id: String(product._id),
      image: imageUrl(product.image),
      inCart: false,
    });
  }
  return {
    commerce: {
      ...commerce,
      id: String(commerce._id),
      commerceTypeId: String(
        commerce.commerceTypeId?._id || commerce.commerceTypeId,
      ),
      logo: imageUrl(commerce.logo),
      isFavorite: Boolean(favorite),
    },
    categories: categories
      .map((category) => ({
        ...category,
        products: productsByCategory.get(String(category._id)) || [],
      }))
      .filter((category) => category.products.length),
  };
}

export async function getCheckoutData(commerceId, user, cart) {
  const catalog = await getCatalog(commerceId, user);
  const addresses = await Address.find({ clientId: clientId(user) })
    .sort({ createdAt: -1 })
    .lean();
  const subtotal = cart.items.reduce((sum, item) => sum + item.unitPrice, 0);
  const itbisPercentage = await Configuration.getItbisRate();
  const itbisAmount = Number((subtotal * (itbisPercentage / 100)).toFixed(2));
  return {
    ...catalog,
    addresses,
    subtotal,
    itbisPercentage,
    itbisAmount,
    total: Number((subtotal + itbisAmount).toFixed(2)),
  };
}

export async function toggleFavorite(commerceId, user) {
  const id = clientId(user);
  const existing = await Favorite.findOne({ clientId: id, commerceId });
  if (existing) await existing.deleteOne();
  else await Favorite.create({ clientId: id, commerceId });
}

export async function createOrder(user, cart, addressId) {
  const id = clientId(user);
  if (!cart?.commerceId || !Array.isArray(cart.items) || !cart.items.length) {
    throw new AppError("El pedido debe contener al menos un producto.", 400);
  }
  if (!isObjectId(addressId))
    throw new AppError("Selecciona una dirección válida.", 400);
  const address = await Address.findOne({
    _id: addressId,
    clientId: id,
  }).lean();
  if (!address) throw new AppError("La dirección seleccionada no existe.", 400);

  const productIds = cart.items.map((item) => item.productId);
  const products = await Product.find({
    _id: { $in: productIds },
    isActive: true,
  }).lean();
  const commerceId = assertProductsBelongToSameCommerce(
    products,
    cart.commerceId,
  );
  if (products.length !== productIds.length)
    throw new AppError("Uno de los productos ya no está disponible.", 400);

  const productMap = new Map(
    products.map((product) => [String(product._id), product]),
  );
  const items = cart.items.map((item) => {
    const product = productMap.get(String(item.productId));
    return {
      productId: product._id,
      name: product.name,
      image: product.image,
      unitPrice: product.price,
      quantity: 1,
    };
  });
  const totals = calculateOrderTotals(
    items,
    await Configuration.getItbisRate(),
  );
  await Order.create({
    clientId: id,
    commerceId,
    addressId: address._id,
    addressSnapshot: address,
    items: totals.items,
    subtotal: totals.subtotal,
    itbisPercentage: totals.itbisPercentage,
    itbisAmount: totals.itbisAmount,
    total: totals.total,
    status: ORDER_STATUSES.PENDING,
  });
}

export function normalizeCart(cart) {
  return cart && Array.isArray(cart.items)
    ? cart
    : { commerceId: null, items: [] };
}

export async function getProductForCart(productId, commerceId) {
  const product = await Product.findOne({
    _id: productId,
    commerceId,
    isActive: true,
  }).lean();
  if (!product) throw new AppError("Producto no disponible.", 404);
  return product;
}

export async function getProfile(user) {
  const profile = await User.findById(clientId(user)).lean();
  if (!profile) throw new AppError("Cliente no encontrado.", 404);
  return profile;
}

export async function updateProfile(user, data, image) {
  const update = {
    firstName: data.firstName,
    lastName: data.lastName,
    phone: data.phone,
  };
  if (image) update.profileImage = toWebUploadPath("profiles", image.filename);
  return User.findByIdAndUpdate(clientId(user), update, { new: true, runValidators: true }).lean();
}

export async function listOrders(user) {
  return Order.find({ clientId: clientId(user) })
    .populate("commerceId", "name logo")
    .sort({ createdAt: -1 })
    .lean();
}

export async function getOrder(user, orderId) {
  if (!isObjectId(orderId)) throw new AppError("Pedido no encontrado.", 404);
  const order = await Order.findOne({ _id: orderId, clientId: clientId(user) })
    .populate("commerceId", "name logo")
    .lean();
  if (!order) throw new AppError("Pedido no encontrado.", 404);
  return order;
}

export async function listAddresses(user) {
  return Address.find({ clientId: clientId(user) }).sort({ createdAt: -1 }).lean();
}

export async function getAddress(user, addressId) {
  if (!isObjectId(addressId)) throw new AppError("Dirección no encontrada.", 404);
  const address = await Address.findOne({ _id: addressId, clientId: clientId(user) }).lean();
  if (!address) throw new AppError("Dirección no encontrada.", 404);
  return address;
}

export async function createAddress(user, data) {
  return Address.create({ clientId: clientId(user), label: data.label, description: data.description });
}

export async function updateAddress(user, addressId, data) {
  const address = await Address.findOneAndUpdate(
    { _id: addressId, clientId: clientId(user) },
    { label: data.label, description: data.description },
    { new: true, runValidators: true },
  ).lean();
  if (!address) throw new AppError("Dirección no encontrada.", 404);
  return address;
}

export async function deleteAddress(user, addressId) {
  const result = await Address.deleteOne({ _id: addressId, clientId: clientId(user) });
  if (!result.deletedCount) throw new AppError("Dirección no encontrada.", 404);
}

export async function listFavorites(user) {
  return Favorite.find({ clientId: clientId(user) })
    .populate({ path: "commerceId", select: "name description logo" })
    .sort({ createdAt: -1 })
    .lean();
}

export async function removeFavorite(user, commerceId) {
  await Favorite.deleteOne({ clientId: clientId(user), commerceId });
}
