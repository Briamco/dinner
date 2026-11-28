import mongoose from "mongoose";
import {
  CONFIG_KEYS,
  CONFIG_VALUE_TYPES,
  CONFIG_VALUE_TYPE_VALUES,
  DEFAULT_ITBIS,
} from "../utils/constants.js";

function validateConfigurationValue(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return false;

  if (this.type === CONFIG_VALUE_TYPES.NUMBER) {
    const parsed = Number(raw);
    if (Number.isNaN(parsed) || !Number.isFinite(parsed)) {
      return false;
    }
    if (this.key === CONFIG_KEYS.ITBIS) {
      return parsed >= 0 && parsed <= 100;
    }
    return true;
  }

  if (this.type === CONFIG_VALUE_TYPES.BOOLEAN) {
    return ["true", "false"].includes(raw.toLowerCase());
  }

  if (this.type === CONFIG_VALUE_TYPES.JSON) {
    try {
      JSON.parse(raw);
      return true;
    } catch {
      return false;
    }
  }

  return raw.length > 0;
}

export function parseConfigurationValue(value, type) {
  const raw = String(value ?? "").trim();

  if (type === CONFIG_VALUE_TYPES.NUMBER) {
    return Number(raw);
  }
  if (type === CONFIG_VALUE_TYPES.BOOLEAN) {
    return raw.toLowerCase() === "true";
  }
  if (type === CONFIG_VALUE_TYPES.JSON) {
    return JSON.parse(raw);
  }
  return raw;
}

const configurationSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: [true, "La clave de configuración es requerida."],
      trim: true,
      uppercase: true,
      unique: true,
    },
    value: {
      type: String,
      required: [true, "El valor de configuración es requerido."],
      trim: true,
      validate: {
        validator: validateConfigurationValue,
        message: "El valor de configuración no es válido para su tipo.",
      },
    },
    type: {
      type: String,
      required: [true, "El tipo de configuración es requerido."],
      enum: {
        values: CONFIG_VALUE_TYPE_VALUES,
        message: "El tipo debe ser number, string, boolean o json.",
      },
      default: CONFIG_VALUE_TYPES.STRING,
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

configurationSchema.methods.getParsedValue = function () {
  return parseConfigurationValue(this.value, this.type);
};

configurationSchema.statics.getValue = async function (key, fallback = null) {
  const normalizedKey = String(key ?? "").trim().toUpperCase();
  if (!normalizedKey) return fallback;

  const doc = await this.findOne({ key: normalizedKey });
  if (!doc) return fallback;
  return doc.getParsedValue();
};

configurationSchema.statics.getItbisRate = async function () {
  const value = await this.getValue(CONFIG_KEYS.ITBIS, DEFAULT_ITBIS);
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 100
    ? parsed
    : DEFAULT_ITBIS;
};

const Configuration =
  mongoose.models.Configuration ||
  mongoose.model("Configuration", configurationSchema);

export { Configuration };
export default Configuration;
