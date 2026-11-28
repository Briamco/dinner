import mongoose from "mongoose";

export function normalizeKey(value) {
  return String(value ?? "").trim().toLowerCase();
}

export function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function isObjectId(value) {
  return mongoose.Types.ObjectId.isValid(String(value ?? ""));
}

export function round2(value) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return 0;
  return (
    Math.sign(num) *
    (Math.round((Math.abs(num) + Number.EPSILON) * 100) / 100)
  );
}

export function isValidEmail(value) {
  return (
    typeof value === "string" &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
  );
}
