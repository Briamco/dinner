import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Category description is required"],
      trim: true,
    },
    commerceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Commerce",
      required: [true, "commerceId is required"],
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
