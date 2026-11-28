import mongoose from "mongoose";

export function normalizeKey(value) {
  return String(value ?? "").trim().toLowerCase();
}

export function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function isWhitespaceOnly(raw) {
  return typeof raw === "string" && raw.length > 0 && raw.trim().length === 0;
}

export function isObjectId(value) {
  return mongoose.Types.ObjectId.isValid(String(value ?? ""));
}

export function parseStrictInt(raw) {
  if (raw === null || raw === undefined) return null;
  const text = String(raw).trim();
  if (!/^-?\d+$/.test(text)) return null;
  const num = Number(text);
  return Number.isSafeInteger(num) ? num : null;
}

export function parseStrictDecimal(raw) {
  if (raw === null || raw === undefined) return null;
  const text = String(raw).trim();
  if (!/^-?\d+(\.\d+)?$/.test(text)) return null;
  const num = Number(text);
  return Number.isFinite(num) ? num : null;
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

export function buildSelectOptions(list, selectedValue) {
  const current = String(selectedValue ?? "");
  return list.map((item) => {
    const value = typeof item === "object" ? String(item.value) : String(item);
    const label = typeof item === "object" ? String(item.label) : String(item);
    return {
      value,
      label,
      selected: current === value,
    };
  });
}
