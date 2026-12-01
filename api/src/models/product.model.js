import mongoose from "mongoose";
import { round2 } from "../utils/validation.js";

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Product description is required"],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, "Product price is required"],
      min: [0.01, "Product price must be greater than 0"],
      set: round2,
    },
    image: {
      type: String,
      required: [true, "Product image is required"],
      trim: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "categoryId is required"],
    },
    commerceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Commerce",
      required: [true, "commerceId is required"],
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
