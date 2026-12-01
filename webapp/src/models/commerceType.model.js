import mongoose from "mongoose";

const commerceTypeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "El nombre del tipo de comercio es requerido."],
      trim: true,
      unique: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    icon: {
      type: String,
      required: [true, "El ícono del tipo de comercio es requerido."],
      trim: true,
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

commerceTypeSchema.index({ isActive: 1 });

const CommerceType =
  mongoose.models.CommerceType ||
  mongoose.model("CommerceType", commerceTypeSchema);

export { CommerceType };
export default CommerceType;
