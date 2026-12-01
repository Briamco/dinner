import mongoose from "mongoose";

const TIME_HH_MM_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const commerceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "userId is required"],
      unique: true,
    },
    commerceTypeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CommerceType",
      required: [true, "commerceTypeId is required"],
    },
    name: {
      type: String,
      required: [true, "Commerce name is required"],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    phone: {
      type: String,
      required: [true, "phone is required"],
      trim: true,
    },
    openingTime: {
      type: String,
      required: [true, "openingTime is required"],
      trim: true,
      match: [TIME_HH_MM_PATTERN, "openingTime must use HH:mm format"],
    },
    closingTime: {
      type: String,
      required: [true, "closingTime is required"],
      trim: true,
      match: [TIME_HH_MM_PATTERN, "closingTime must use HH:mm format"],
    },
    logo: {
      type: String,
      required: [true, "logo is required"],
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

commerceSchema.index({ commerceTypeId: 1, name: 1 });
commerceSchema.index({ name: 1 });

const Commerce =
  mongoose.models.Commerce || mongoose.model("Commerce", commerceSchema);

export { Commerce };
export default Commerce;
