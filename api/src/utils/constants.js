export const USER_ROLES = Object.freeze({
  ADMIN: "Admin",
  CLIENT: "Client",
  DELIVERY: "Delivery",
  COMMERCE: "Commerce",
});

export const USER_ROLE_VALUES = Object.freeze(Object.values(USER_ROLES));

export const ORDER_STATUSES = Object.freeze({
  PENDING: "Pending",
  IN_PROGRESS: "InProgress",
  COMPLETED: "Completed",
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
export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;
export const DEFAULT_ITBIS = 18;
