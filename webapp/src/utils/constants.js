export const USER_ROLES = Object.freeze({
  CLIENT: "client",
  DELIVERY: "delivery",
  COMMERCE: "commerce",
  ADMIN: "admin",
});

export const USER_ROLE_VALUES = Object.freeze(Object.values(USER_ROLES));

export const ORDER_STATUSES = Object.freeze({
  PENDING: "Pendiente",
  IN_PROGRESS: "En proceso",
  COMPLETED: "Completado",
});

export const ORDER_STATUS_VALUES = Object.freeze(Object.values(ORDER_STATUSES));

export const UPLOAD_FOLDERS = [
  "profiles",
  "commerces",
  "products",
  "commerce-types",
];

export const ALLOWED_IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];

export const ALLOWED_IMAGE_MIMES = [
  "image/jpeg",
  "image/jpg",
  "image/pjpeg",
  "image/png",
  "image/webp",
];

export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const DEFAULT_ITBIS = 18;
