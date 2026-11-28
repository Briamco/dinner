export const USER_ROLES = Object.freeze({
  ADMIN: "Admin",
  CLIENT: "Client",
  DELIVERY: "Delivery",
  COMMERCE: "Commerce",
});

export const USER_ROLE_VALUES = Object.freeze(Object.values(USER_ROLES));

export const ROLE_DESCRIPTIONS = Object.freeze({
  [USER_ROLES.ADMIN]: "Administrador del sistema con acceso completo",
  [USER_ROLES.CLIENT]: "Cliente que explora comercios y realiza pedidos",
  [USER_ROLES.DELIVERY]: "Repartidor encargado de entregar pedidos a clientes",
  [USER_ROLES.COMMERCE]: "Comercio que gestiona categorías, productos y pedidos",
});

export const ORDER_STATUSES = Object.freeze({
  PENDING: "Pending",
  IN_PROGRESS: "InProgress",
  COMPLETED: "Completed",
});

export const ORDER_STATUS_VALUES = Object.freeze(Object.values(ORDER_STATUSES));

export const ORDER_STATUS_LABELS = Object.freeze({
  [ORDER_STATUSES.PENDING]: "Pendiente",
  [ORDER_STATUSES.IN_PROGRESS]: "En proceso",
  [ORDER_STATUSES.COMPLETED]: "Completado",
});

export const CONFIG_KEYS = Object.freeze({
  ITBIS: "ITBIS",
});

export const CONFIG_VALUE_TYPES = Object.freeze({
  NUMBER: "number",
  STRING: "string",
  BOOLEAN: "boolean",
  JSON: "json",
});

export const CONFIG_VALUE_TYPE_VALUES = Object.freeze(
  Object.values(CONFIG_VALUE_TYPES),
);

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
