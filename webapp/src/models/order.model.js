import mongoose from "mongoose";
import { ORDER_STATUSES, ORDER_STATUS_VALUES } from "../utils/constants.js";
import { round2 } from "../utils/validation.js";

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "El producto es requerido."],
    },
    name: {
      type: String,
      required: [true, "El nombre del producto es requerido."],
      trim: true,
    },
    image: {
      type: String,
      trim: true,
      default: null,
    },
    unitPrice: {
      type: Number,
      required: [true, "El precio unitario es requerido."],
      min: [0, "El precio unitario no puede ser negativo."],
      set: round2,
    },
    quantity: {
      type: Number,
      required: [true, "La cantidad es requerida."],
      min: [1, "La cantidad debe ser al menos 1."],
      validate: {
        validator: Number.isInteger,
        message: "La cantidad debe ser un número entero.",
      },
    },
    lineTotal: {
      type: Number,
      required: [true, "El total de línea es requerido."],
      min: [0, "El total de línea no puede ser negativo."],
      set: round2,
    },
  },
  { _id: false },
);

const addressSnapshotSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "" },
    street: { type: String, trim: true, default: "" },
    sector: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    reference: { type: String, trim: true, default: "" },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "El cliente es requerido."],
    },
    commerceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Commerce",
      required: [true, "El comercio es requerido."],
    },
    deliveryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    addressId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Address",
      required: [true, "La dirección es requerida."],
    },
    addressSnapshot: {
      type: addressSnapshotSchema,
      default: () => ({}),
    },
    items: {
      type: [orderItemSchema],
      required: [true, "Los productos del pedido son requeridos."],
      validate: {
        validator(value) {
          return Array.isArray(value) && value.length > 0;
        },
        message: "El pedido debe contener al menos un producto.",
      },
    },
    subtotal: {
      type: Number,
      required: [true, "El subtotal es requerido."],
      min: [0, "El subtotal no puede ser negativo."],
      set: round2,
    },
    itbisPercentage: {
      type: Number,
      required: [true, "El porcentaje de ITBIS es requerido."],
      min: [0, "El ITBIS no puede ser negativo."],
      max: [100, "El ITBIS no puede exceder 100."],
    },
    itbisAmount: {
      type: Number,
      required: [true, "El monto de ITBIS es requerido."],
      min: [0, "El monto de ITBIS no puede ser negativo."],
      set: round2,
    },
    total: {
      type: Number,
      required: [true, "El total es requerido."],
      min: [0, "El total no puede ser negativo."],
      set: round2,
    },
    status: {
      type: String,
      required: [true, "El estado del pedido es requerido."],
      enum: {
        values: ORDER_STATUS_VALUES,
        message: "El estado del pedido no es válido.",
      },
      default: ORDER_STATUSES.PENDING,
    },
    assignedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

orderSchema.index({ clientId: 1, createdAt: -1 });
orderSchema.index({ commerceId: 1, status: 1, createdAt: -1 });
orderSchema.index({ deliveryId: 1, status: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index(
  { deliveryId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: ORDER_STATUSES.IN_PROGRESS,
      deliveryId: { $type: "objectId" },
    },
  },
);

const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);

export { Order };
export default Order;
