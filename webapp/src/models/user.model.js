import mongoose from "mongoose";
import AppError from "../utils/AppError.js";
import { USER_ROLE_VALUES } from "../utils/constants.js";
import { comparePassword, hashPassword } from "../utils/password.js";
import { isValidEmail } from "../utils/validation.js";

const BCRYPT_HASH_PATTERN = /^\$2[aby]\$\d{2}\$/;

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      trim: true,
      default: "",
    },
    lastName: {
      type: String,
      trim: true,
      default: "",
    },
    cedula: {
      type: String,
      trim: true,
      default: "",
    },
    userName: {
      type: String,
      required: [true, "El nombre de usuario es requerido."],
      trim: true,
      lowercase: true,
      unique: true,
    },
    email: {
      type: String,
      required: [true, "El correo es requerido."],
      trim: true,
      lowercase: true,
      unique: true,
      validate: {
        validator: isValidEmail,
        message: "El correo no tiene un formato válido.",
      },
    },
    password: {
      type: String,
      required: [true, "La contraseña es requerida."],
      select: false,
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    profileImage: {
      type: String,
      trim: true,
      default: null,
    },
    roleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Role",
      required: [true, "El rol es requerido."],
    },
    role: {
      type: String,
      required: [true, "El rol es requerido."],
      enum: {
        values: USER_ROLE_VALUES,
        message: "El rol indicado no es válido.",
      },
    },
    isActive: {
      type: Boolean,
      default: false,
    },
    isDefaultAdmin: {
      type: Boolean,
      default: false,
      immutable: true,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    activationToken: {
      type: String,
      default: null,
      select: false,
    },
    activationTokenExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
    resetPasswordToken: {
      type: String,
      default: null,
      select: false,
    },
    resetPasswordTokenExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
  },
);

userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ role: 1, isActive: 1, isAvailable: 1 });
userSchema.index({ activationToken: 1 }, { sparse: true });
userSchema.index({ resetPasswordToken: 1 }, { sparse: true });

userSchema.pre("validate", async function () {
  const RoleModel = mongoose.models.Role;
  if (!RoleModel) return;

  const session = this.$session();

  if (this.role && !this.roleId) {
    const query = RoleModel.findOne({ name: this.role });
    if (session) query.session(session);
    const roleDoc = await query;
    if (roleDoc) {
      this.roleId = roleDoc._id;
    }
    return;
  }

  if (this.roleId && !this.role) {
    const query = RoleModel.findById(this.roleId);
    if (session) query.session(session);
    const roleDoc = await query;
    if (roleDoc) {
      this.role = roleDoc.name;
    }
    return;
  }

  if (
    this.role &&
    this.roleId &&
    (this.isNew || this.isModified("role") || this.isModified("roleId"))
  ) {
    const query = RoleModel.findById(this.roleId);
    if (session) query.session(session);
    const roleDoc = await query;
    if (!roleDoc || roleDoc.name !== this.role) {
      this.invalidate("role", "El rol debe coincidir con el roleId asignado.");
    }
  }
});

userSchema.pre("save", async function () {
  if (!this.isNew && this.isDefaultAdmin) {
    throw new AppError("El administrador por defecto no puede ser modificado.", 403);
  }

  if (
    this.isModified("password") &&
    this.password &&
    !BCRYPT_HASH_PATTERN.test(this.password)
  ) {
    this.password = await hashPassword(this.password);
  }
});

userSchema.pre("deleteOne", { document: true, query: false }, function () {
  if (this.isDefaultAdmin) {
    throw new AppError("El administrador por defecto no puede ser eliminado.", 403);
  }
});

const PROTECTED_QUERY_OPS = [
  "updateOne",
  "findOneAndUpdate",
  "updateMany",
  "deleteOne",
  "findOneAndDelete",
  "deleteMany",
];

for (const op of PROTECTED_QUERY_OPS) {
  userSchema.pre(op, async function () {
    const filter = this.getFilter() || {};
    const session = this.getOptions()?.session;
    const query = this.model.exists({ $and: [filter, { isDefaultAdmin: true }] });
    if (session) query.session(session);
    const match = await query;
    if (match) {
      throw new AppError(
        "El administrador por defecto no puede ser modificado ni eliminado.",
        403,
      );
    }
  });
}

userSchema.methods.comparePassword = function (plainPassword) {
  return comparePassword(plainPassword, this.password);
};

function sanitizeUserOutput(_doc, ret) {
  delete ret.password;
  delete ret.activationToken;
  delete ret.activationTokenExpiresAt;
  delete ret.resetPasswordToken;
  delete ret.resetPasswordTokenExpiresAt;
  delete ret.__v;
  return ret;
}

userSchema.set("toJSON", { transform: sanitizeUserOutput });
userSchema.set("toObject", { transform: sanitizeUserOutput });

const User = mongoose.models.User || mongoose.model("User", userSchema);

export { User };
export default User;
