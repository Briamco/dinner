import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
  {
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "clientId is required"],
    },
    label: {
      type: String,
      required: [true, "label is required"],
      trim: true,
      alias: "name",
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    street: {
      type: String,
      required: [true, "street is required"],
      trim: true,
    },
    sector: {
      type: String,
      required: [true, "sector is required"],
      trim: true,
    },
    city: {
      type: String,
      required: [true, "city is required"],
      trim: true,
    },
    reference: {
      type: String,
      required: [true, "reference is required"],
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

addressSchema.index({ clientId: 1, createdAt: -1 });

addressSchema.pre("validate", function () {
  if (!this.description) {
    this.description = [this.street, this.sector, this.city, this.reference]
      .filter(Boolean)
      .join(", ");
  }
});

const Address =
  mongoose.models.Address || mongoose.model("Address", addressSchema);

export { Address };
export default Address;
