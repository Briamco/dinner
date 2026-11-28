import mongoose from "mongoose";
import { round2 } from "../utils/validation.js";

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "El nombre del producto es requerido."],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "La descripción del producto es requerida."],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, "El precio del producto es requerido."],
      min: [0.01, "El precio del producto debe ser mayor a 0."],
      set: round2,
    },
    image: {
      type: String,
      required: [true, "La imagen del producto es requerida."],
      trim: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "La categoría es requerida."],
    },
    commerceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Commerce",
      required: [true, "El comercio es requerido."],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

productSchema.index({ commerceId: 1, categoryId: 1 });
productSchema.index({ commerceId: 1, isActive: 1 });
productSchema.index({ categoryId: 1 });

const Product =
  mongoose.models.Product || mongoose.model("Product", productSchema);

export { Product };
export default Product;
