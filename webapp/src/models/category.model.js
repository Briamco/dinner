import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "El nombre de la categoría es requerido."],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "La descripción de la categoría es requerida."],
      trim: true,
    },
    commerceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Commerce",
      required: [true, "El comercio es requerido."],
    },
  },
  {
    timestamps: true,
  },
);

categorySchema.index({ commerceId: 1, name: 1 });

const Category =
  mongoose.models.Category || mongoose.model("Category", categorySchema);

export { Category };
export default Category;
