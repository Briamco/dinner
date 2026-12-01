import Configuration, {
  parseConfigurationValue,
} from "../models/configuration.model.js";
import AppError from "../utils/AppError.js";
import { CONFIG_KEYS, CONFIG_VALUE_TYPES } from "../utils/constants.js";
import { buildPaginatedResponse, parseListQuery } from "../utils/pagination.js";

function escapeRegex(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function formatConfiguration(doc) {
  return {
    id: String(doc._id),
    key: doc.key,
    value: doc.value,
    parsedValue: parseConfigurationValue(doc.value, doc.type),
    type: doc.type,
    description: doc.description || "",
    updatedAt: doc.updatedAt,
  };
}

function validateValueForConfig(config, rawValue) {
  const trimmed = String(rawValue ?? "").trim();
  if (!trimmed) {
    throw new AppError("Configuration value cannot be empty", 400);
  }

  if (config.type === CONFIG_VALUE_TYPES.NUMBER) {
    if (!/^-?\d+(\.\d+)?$/.test(trimmed)) {
      throw new AppError("Configuration value must be a valid number", 400);
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
      throw new AppError("Configuration value must be a valid number", 400);
    }
    if (config.key === CONFIG_KEYS.ITBIS && (parsed < 0 || parsed > 100)) {
      throw new AppError("ITBIS must be a number between 0 and 100", 400);
    }
    return String(parsed);
  }

  if (config.type === CONFIG_VALUE_TYPES.BOOLEAN) {
    const lower = trimmed.toLowerCase();
    if (!["true", "false"].includes(lower)) {
      throw new AppError("Configuration value must be true or false", 400);
    }
    return lower;
  }

  if (config.type === CONFIG_VALUE_TYPES.JSON) {
    try {
      JSON.parse(trimmed);
    } catch {
      throw new AppError("Configuration value must be valid JSON", 400);
    }
    return trimmed;
  }

  return trimmed;
}

export async function listConfigurations(query = {}) {
  const { page, pageSize, skip, search, sort } = parseListQuery(query, {
    allowedSortFields: ["key", "createdAt", "updatedAt"],
    defaultSortBy: "key",
    defaultSortDirection: "asc",
  });

  const filter = {};
  if (query.type) {
    filter.type = String(query.type).trim().toLowerCase();
  }
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ key: regex }, { description: regex }];
  }

  const [configs, total] = await Promise.all([
    Configuration.find(filter).sort(sort).skip(skip).limit(pageSize).lean(),
    Configuration.countDocuments(filter),
  ]);

  const items = configs.map(formatConfiguration);
  return buildPaginatedResponse({ items, total, page, pageSize });
}

export async function getConfigurationByKey(key) {
  const normalizedKey = String(key || "").trim().toUpperCase();
  const config = await Configuration.findOne({ key: normalizedKey }).lean();
  if (!config) {
    throw new AppError("Configuration not found", 404);
  }
  return formatConfiguration(config);
}

export async function updateConfigurationByKey(key, data = {}) {
  const normalizedKey = String(key || "").trim().toUpperCase();
  const config = await Configuration.findOne({ key: normalizedKey });
  if (!config) {
    throw new AppError("Configuration not found", 404);
  }

  if (
    data.key !== undefined &&
    String(data.key || "").trim().toUpperCase() !== normalizedKey
  ) {
    throw new AppError(
      "Configuration key in body must match route parameter",
      400,
    );
  }

  config.value = validateValueForConfig(config, data.value);
  if (data.description !== undefined) {
    config.description = String(data.description || "").trim();
  }

  await config.save();
  return formatConfiguration(config.toObject());
}
