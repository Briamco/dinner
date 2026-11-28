import { existsSync } from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { defaultUploadsPath, projectRoot } from "../utils/paths.js";

const baseEnvFile = path.join(projectRoot, ".env");
if (existsSync(baseEnvFile)) {
  dotenv.config({ path: baseEnvFile, quiet: true });
}

export const env = (process.env.NODE_ENV || "development").trim().toLowerCase();
if (!["development", "qa"].includes(env)) {
  throw new Error(`Invalid environment: ${env}. Use development or qa.`);
}

const envSpecificFile = path.join(projectRoot, `.env.${env}`);
if (existsSync(envSpecificFile)) {
  dotenv.config({ path: envSpecificFile, override: true, quiet: true });
}

export const port = Number(process.env.PORT || 4000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

export const appUrl = (
  process.env.APP_URL || `http://localhost:${port}`
).replace(/\/$/, "");

export const corsOrigin = process.env.CORS_ORIGIN?.trim() || "*";

export function getUploadsPath() {
  const customDir = process.env.UPLOADS_DIR?.trim();
  if (!customDir) return defaultUploadsPath;
  return path.isAbsolute(customDir)
    ? customDir
    : path.resolve(projectRoot, customDir);
}

export const uploadsPath = getUploadsPath();

export const dbEnvironments = {
  development: {
    uri:
      process.env.DEV_MONGODB_URI ||
      process.env.MONGODB_URI ||
      "mongodb://127.0.0.1:27017/apicenar_dev",
  },
  qa: {
    uri:
      process.env.QA_MONGODB_URI ||
      process.env.MONGODB_URI ||
      "mongodb://127.0.0.1:27017/apicenar_qa",
  },
};

export const currentDbConfig = dbEnvironments[env];

export const jwtConfig = {
  secret: process.env.JWT_SECRET || "change_me_apicenar_jwt_secret",
  expiresIn: process.env.JWT_EXPIRES_IN || "24h",
};

export const mailConfig = {
  provider: "resend",
  domain: process.env.MAIL_DOMAIN?.trim() || "eventia.com.do",
  apiKey: process.env.RESEND_API_KEY?.trim() || "",
  from:
    process.env.MAIL_FROM?.trim() || "ApiCenar <no-reply@eventia.com.do>",
  mode: (process.env.MAIL_MODE || "").trim().toLowerCase(),
};

export const defaultAdminConfig = {
  firstName: process.env.DEFAULT_ADMIN_FIRST_NAME?.trim() || "Admin",
  lastName: process.env.DEFAULT_ADMIN_LAST_NAME?.trim() || "Principal",
  cedula: process.env.DEFAULT_ADMIN_CEDULA?.trim() || "000-0000000-0",
  userName: (process.env.DEFAULT_ADMIN_USERNAME?.trim() || "admin").toLowerCase(),
  email: (process.env.DEFAULT_ADMIN_EMAIL?.trim() || "admin@eventia.com.do").toLowerCase(),
  password: process.env.DEFAULT_ADMIN_PASSWORD || "Admin123!",
  phone: process.env.DEFAULT_ADMIN_PHONE?.trim() || "8090000000",
};
