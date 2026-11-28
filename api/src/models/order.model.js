import mongoose from "mongoose";
import { ORDER_STATUSES, ORDER_STATUS_VALUES } from "../utils/constants.js";
import { round2 } from "../utils/validation.js";

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "productId is required"],
    },
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
    },
    image: {
      type: String,
      trim: true,
      default: null,
    },
    unitPrice: {
      type: Number,
      required: [true, "unitPrice is required"],
      min: [0, "unitPrice cannot be negative"],
      set: round2,
    },
    quantity: {
      type: Number,
      required: [true, "quantity is required"],
      min: [1, "quantity must be at least 1"],
      validate: {
        validator: Number.isInteger,
        message: "quantity must be an integer",
      },
    },
    lineTotal: {
      type: Number,
      required: [true, "lineTotal is required"],
      min: [0, "lineTotal cannot be negative"],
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
      required: [true, "clientId is required"],
    },
    commerceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Commerce",
      required: [true, "commerceId is required"],
    },
    deliveryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    addressId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Address",
      required: [true, "addressId is required"],
    },
    addressSnapshot: {
      type: addressSnapshotSchema,
      default: () => ({}),
    },
    items: {
      type: [orderItemSchema],
      required: [true, "Order items are required"],
      validate: {
        validator(value) {
          return Array.isArray(value) && value.length > 0;
        },
        message: "Order must contain at least one item",
      },
    },
    subtotal: {
      type: Number,
      required: [true, "subtotal is required"],
      min: [0, "subtotal cannot be negative"],
      set: round2,
    },
    itbisPercentage: {
      type: Number,
      required: [true, "itbisPercentage is required"],
      min: [0, "itbisPercentage cannot be negative"],
      max: [100, "itbisPercentage cannot exceed 100"],
    },
    itbisAmount: {
      type: Number,
      required: [true, "itbisAmount is required"],
      min: [0, "itbisAmount cannot be negative"],
      set: round2,
    },
    total: {
      type: Number,
      required: [true, "total is required"],
      min: [0, "total cannot be negative"],
      set: round2,
    },
    status: {
      type: String,
      required: [true, "status is required"],
      enum: {
        values: ORDER_STATUS_VALUES,
        message: "Invalid order status",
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
