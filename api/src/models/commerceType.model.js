import mongoose from "mongoose";

const commerceTypeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Commerce type name is required"],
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
      required: [true, "Commerce type icon is required"],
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
