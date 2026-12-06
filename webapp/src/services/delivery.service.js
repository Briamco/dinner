import Order from "../models/order.model.js";
import User from "../models/user.model.js";
import AppError from "../utils/AppError.js";
import { ORDER_STATUSES, USER_ROLES } from "../utils/constants.js";
import { isObjectId } from "../utils/validation.js";

function userId(user) {
  if (!user?.id || !isObjectId(user.id)) throw new AppError("Sesión inválida.", 401);
  return user.id;
}

export async function listOrders(user) {
  return Order.find({ deliveryId: userId(user) })
    .populate("commerceId", "name logo")
    .sort({ createdAt: -1 })
    .lean();
}

export async function getOrder(user, orderId) {
  if (!isObjectId(orderId)) throw new AppError("Pedido no encontrado.", 404);
  const order = await Order.findOne({ _id: orderId, deliveryId: userId(user) })
    .populate("commerceId", "name logo")
    .lean();
  if (!order) throw new AppError("Pedido no encontrado.", 404);
  if (order.status === ORDER_STATUSES.COMPLETED) {
    delete order.addressId;
    delete order.addressSnapshot;
  }
  return order;
}

export async function completeOrder(user, orderId) {
  const order = await getOrder(user, orderId);
  if (order.status !== ORDER_STATUSES.IN_PROGRESS) throw new AppError("Solo puedes completar pedidos en proceso.", 400);
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, deliveryId: userId(user), status: ORDER_STATUSES.IN_PROGRESS },
    { $set: { status: ORDER_STATUSES.COMPLETED, completedAt: new Date() } },
    { new: true },
  ).lean();
  await User.findByIdAndUpdate(userId(user), { $set: { isAvailable: true } });
  return updated;
}

export async function getProfile(user) {
  const profile = await User.findOne({ _id: userId(user), role: USER_ROLES.DELIVERY }).lean();
  if (!profile) throw new AppError("Delivery no encontrado.", 404);
  return profile;
}

export async function updateProfile(user, data, file) {
  const update = { firstName: data.firstName, lastName: data.lastName, phone: data.phone };
  if (file) update.profileImage = `/uploads/profiles/${file.filename}`;
  return User.findOneAndUpdate({ _id: userId(user), role: USER_ROLES.DELIVERY }, update, { new: true, runValidators: true }).lean();
}
