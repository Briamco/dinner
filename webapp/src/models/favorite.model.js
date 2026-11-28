import mongoose from "mongoose";

const favoriteSchema = new mongoose.Schema(
  {
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "El cliente es requerido."],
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

favoriteSchema.index({ clientId: 1, commerceId: 1 }, { unique: true });
favoriteSchema.index({ commerceId: 1 });

const Favorite =
  mongoose.models.Favorite || mongoose.model("Favorite", favoriteSchema);

export { Favorite };
export default Favorite;
