import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
  {
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "El cliente es requerido."],
    },
    label: {
      type: String,
      required: [true, "El nombre de la dirección es requerido."],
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
      trim: true,
      default: "",
    },
    sector: {
      type: String,
      trim: true,
      default: "",
    },
    city: {
      type: String,
      trim: true,
      default: "",
    },
    reference: {
      type: String,
      trim: true,
      default: "",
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

  if (!this.description) {
    this.invalidate("description", "La descripción de la dirección es requerida.");
  }
});

const Address =
  mongoose.models.Address || mongoose.model("Address", addressSchema);

export { Address };
export default Address;
