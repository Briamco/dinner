import Category from "../models/category.model.js";
import Commerce from "../models/commerce.model.js";
import Order from "../models/order.model.js";
import Product from "../models/product.model.js";
import User from "../models/user.model.js";
import AppError from "../utils/AppError.js";
import { ORDER_STATUSES, USER_ROLES } from "../utils/constants.js";
import { removeUploadedFile, toWebUploadPath } from "../middlewares/upload.js";
import { isObjectId } from "../utils/validation.js";

function userId(user) {
  if (!user?.id || !isObjectId(user.id)) throw new AppError("Sesión inválida.", 401);
  return user.id;
}

export async function getCommerce(user) {
  const commerce = await Commerce.findOne({ userId: userId(user) }).lean();
  if (!commerce) throw new AppError("Comercio no encontrado.", 404);
  return commerce;
}

export async function listOrders(user) {
  const commerce = await getCommerce(user);
  return Order.find({ commerceId: commerce._id }).sort({ createdAt: -1 }).lean();
}

export async function getOrder(user, orderId) {
  const commerce = await getCommerce(user);
  if (!isObjectId(orderId)) throw new AppError("Pedido no encontrado.", 404);
  const order = await Order.findOne({ _id: orderId, commerceId: commerce._id })
    .populate("commerceId", "name logo")
    .lean();
  if (!order) throw new AppError("Pedido no encontrado.", 404);
  return order;
}

export async function assignDelivery(user, orderId) {
  const order = await getOrder(user, orderId);
  if (order.status !== ORDER_STATUSES.PENDING) {
    throw new AppError("Solo se pueden asignar pedidos pendientes.", 400);
  }

  const delivery = await User.findOneAndUpdate(
    { role: USER_ROLES.DELIVERY, isActive: true, isAvailable: true },
    { $set: { isAvailable: false } },
    { new: true, sort: { createdAt: 1 } },
  ).lean();
  if (!delivery) throw new AppError("No hay delivery disponible en este momento. Intenta más tarde.", 409);

  try {
    const assigned = await Order.findOneAndUpdate(
      { _id: order._id, status: ORDER_STATUSES.PENDING, deliveryId: null },
      { $set: { deliveryId: delivery._id, status: ORDER_STATUSES.IN_PROGRESS, assignedAt: new Date() } },
      { new: true },
    ).lean();
    if (!assigned) {
      await User.findByIdAndUpdate(delivery._id, { $set: { isAvailable: true } });
      throw new AppError("El pedido ya fue asignado. Actualiza la página.", 409);
    }
    return assigned;
  } catch (error) {
    await User.findByIdAndUpdate(delivery._id, { $set: { isAvailable: true } });
    throw error;
  }
}

export async function getProfile(user) {
  const commerce = await Commerce.findOne({ userId: userId(user) }).populate("userId", "email").lean();
  if (!commerce) throw new AppError("Comercio no encontrado.", 404);
  return { ...commerce, email: commerce.userId?.email || "" };
}

export async function updateProfile(user, data, file) {
  const commerce = await Commerce.findOne({ userId: userId(user) });
  if (!commerce) throw new AppError("Comercio no encontrado.", 404);
  const previousLogo = commerce.logo;
  commerce.phone = data.phone;
  commerce.openingTime = data.openingTime;
  commerce.closingTime = data.closingTime;
  if (file) commerce.logo = toWebUploadPath("commerces", file.filename);
  await commerce.save();
  await User.findByIdAndUpdate(commerce.userId, { email: String(data.email).trim().toLowerCase() }, { runValidators: true });
  if (file && previousLogo !== commerce.logo) removeUploadedFile(previousLogo);
}

export async function listCategories(user) {
  const commerce = await getCommerce(user);
  const categories = await Category.find({ commerceId: commerce._id }).sort({ name: 1 }).lean();
  return Promise.all(categories.map(async (category) => ({
    ...category,
    id: String(category._id),
    productsCount: await Product.countDocuments({ categoryId: category._id }),
  })));
}

export async function getCategory(user, id) {
  const commerce = await getCommerce(user);
  if (!isObjectId(id)) throw new AppError("Categoría no encontrada.", 404);
  const category = await Category.findOne({ _id: id, commerceId: commerce._id }).lean();
  if (!category) throw new AppError("Categoría no encontrada.", 404);
  return category;
}

export async function saveCategory(user, id, data) {
  const commerce = await getCommerce(user);
  if (id) {
    const category = await Category.findOneAndUpdate(
      { _id: id, commerceId: commerce._id },
      { name: data.name, description: data.description },
      { new: true, runValidators: true },
    );
    if (!category) throw new AppError("Categoría no encontrada.", 404);
    return category;
  }
  return Category.create({ commerceId: commerce._id, name: data.name, description: data.description });
}

export async function deleteCategory(user, id) {
  const category = await getCategory(user, id);
  if (await Product.exists({ categoryId: category._id })) throw new AppError("No puedes eliminar una categoría que tiene productos.", 409);
  await Category.deleteOne({ _id: category._id });
}

export async function listProducts(user) {
  const commerce = await getCommerce(user);
  return Product.find({ commerceId: commerce._id }).populate("categoryId", "name").sort({ name: 1 }).lean();
}

export async function getProduct(user, id) {
  const commerce = await getCommerce(user);
  if (!isObjectId(id)) throw new AppError("Producto no encontrado.", 404);
  const product = await Product.findOne({ _id: id, commerceId: commerce._id }).populate("categoryId", "name").lean();
  if (!product) throw new AppError("Producto no encontrado.", 404);
  return product;
}

export async function saveProduct(user, id, data, file) {
  const commerce = await getCommerce(user);
  const category = await Category.findOne({ _id: data.categoryId, commerceId: commerce._id }).lean();
  if (!category) throw new AppError("La categoría no pertenece a este comercio.", 400);
  if (id) {
    const product = await Product.findOne({ _id: id, commerceId: commerce._id });
    if (!product) throw new AppError("Producto no encontrado.", 404);
    const previousImage = product.image;
    Object.assign(product, { name: data.name, description: data.description, price: data.price, categoryId: data.categoryId });
    if (file) product.image = toWebUploadPath("products", file.filename);
    await product.save();
    if (file && previousImage !== product.image) removeUploadedFile(previousImage);
    return product;
  }
  if (!file) throw new AppError("La imagen del producto es requerida.", 400);
  return Product.create({ commerceId: commerce._id, categoryId: data.categoryId, name: data.name, description: data.description, price: data.price, image: toWebUploadPath("products", file.filename) });
}

export async function deleteProduct(user, id) {
  const product = await getProduct(user, id);
  await Product.deleteOne({ _id: product._id });
  removeUploadedFile(product.image);
}
