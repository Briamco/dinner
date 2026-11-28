import mongoose from "mongoose";

const TIME_HH_MM_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const commerceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "El usuario del comercio es requerido."],
      unique: true,
    },
    commerceTypeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CommerceType",
      required: [true, "El tipo de comercio es requerido."],
    },
    name: {
      type: String,
      required: [true, "El nombre del comercio es requerido."],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    phone: {
      type: String,
      required: [true, "El teléfono es requerido."],
      trim: true,
    },
    openingTime: {
      type: String,
      required: [true, "La hora de apertura es requerida."],
      trim: true,
      match: [TIME_HH_MM_PATTERN, "La hora de apertura debe usar el formato HH:mm."],
    },
    closingTime: {
      type: String,
      required: [true, "La hora de cierre es requerida."],
      trim: true,
      match: [TIME_HH_MM_PATTERN, "La hora de cierre debe usar el formato HH:mm."],
    },
    logo: {
      type: String,
      required: [true, "El logo del comercio es requerido."],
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
