import mongoose from "mongoose";
import { USER_ROLE_VALUES } from "../utils/constants.js";

const roleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Role name is required"],
      trim: true,
      unique: true,
      enum: {
        values: USER_ROLE_VALUES,
        message: "Role must be one of: Admin, Client, Delivery, Commerce",
      },
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

const Role = mongoose.models.Role || mongoose.model("Role", roleSchema);

export { Role };
export default Role;
