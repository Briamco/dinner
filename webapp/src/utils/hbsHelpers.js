import { ORDER_STATUS_LABELS } from "./constants.js";
import { round2 } from "./validation.js";

const currencyFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const BADGE_CLASSES = {
  Pending: "badge-info",
  InProgress: "badge-amber",
  Completed: "badge-success",
  Activo: "badge-success",
  Activa: "badge-success",
  Inactivo: "badge-muted",
  Inactiva: "badge-muted",
  Disponible: "badge-success",
  Ocupado: "badge-amber",
  Pendiente: "badge-info",
  "En proceso": "badge-amber",
  Completado: "badge-success",
};

export function registerHbsHelpers(hbs) {
  hbs.registerHelper("eq", (a, b) => a === b);
  hbs.registerHelper("neq", (a, b) => a !== b);
  hbs.registerHelper("gt", (a, b) => Number(a) > Number(b));
  hbs.registerHelper("gte", (a, b) => Number(a) >= Number(b));
  hbs.registerHelper("lt", (a, b) => Number(a) < Number(b));
  hbs.registerHelper("lte", (a, b) => Number(a) <= Number(b));
  hbs.registerHelper("and", (...args) => args.slice(0, -1).every(Boolean));
  hbs.registerHelper("or", (...args) => args.slice(0, -1).some(Boolean));

  hbs.registerHelper("formatCurrency", (value) => {
    const safe = round2(value);
    return `RD$ ${currencyFormatter.format(safe)}`;
  });

  hbs.registerHelper("formatDecimal", (value) => {
    const safe = round2(value);
    return safe.toFixed(2);
  });

  hbs.registerHelper("formatInteger", (value) => {
    const num = Number(value || 0);
    return Number.isFinite(num) ? Math.trunc(num).toLocaleString("en-US") : "0";
  });

  hbs.registerHelper("formatDate", (value) => {
    if (!value) return "—";
    const text = String(value);
    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
      const [year, month, day] = text.split("-");
      return `${day}/${month}/${year}`;
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return text;
    return parsed.toLocaleDateString("es-DO", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  });

  hbs.registerHelper("formatDateTime", (value) => {
    if (!value) return "—";
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return String(value);
    return parsed.toLocaleString("es-DO", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  });

  hbs.registerHelper("isNavActive", (currentPath, targetPath) => {
    const current = String(currentPath || "/").replace(/\/$/, "") || "/";
    const target = String(targetPath || "/").replace(/\/$/, "") || "/";
    if (target === "/") return current === "/";
    return current === target || current.startsWith(`${target}/`);
  });

  hbs.registerHelper("cartSubtotal", (items = []) => {
    const subtotal = items.reduce((sum, item) => sum + Number(item?.unitPrice || 0), 0);
    return currencyFormatter.format(round2(subtotal));
  });

  hbs.registerHelper("isAuthPath", (currentPath) => String(currentPath || "").startsWith("/auth/"));

  hbs.registerHelper("statusBadgeClass", (status) => {
    return BADGE_CLASSES[status] || "badge-muted";
  });

  hbs.registerHelper("fallbackText", (value, fallback = "—") => {
    if (value === null || value === undefined) return fallback;
    const text = String(value).trim();
    return text ? text : fallback;
  });

  hbs.registerHelper("statusLabel", (status) =>
    ORDER_STATUS_LABELS[status] || status || "",
  );
}
