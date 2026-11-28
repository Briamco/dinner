import mongoose from "mongoose";

const favoriteSchema = new mongoose.Schema(
  {
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "clientId is required"],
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

favoriteSchema.index({ clientId: 1, commerceId: 1 }, { unique: true });
favoriteSchema.index({ commerceId: 1 });

const Favorite =
  mongoose.models.Favorite || mongoose.model("Favorite", favoriteSchema);

export { Favorite };
export default Favorite;
