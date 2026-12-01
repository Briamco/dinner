import { body, param, query } from "express-validator";
import { CONFIG_VALUE_TYPE_VALUES } from "../utils/constants.js";

const USERNAME_PATTERN = /^[a-zA-Z0-9._-]+$/;

const isStrictBooleanOrString = (value) =>
  typeof value === "boolean" ||
  ["true", "false"].includes(String(value).trim().toLowerCase());

const hasTrimmedMinLength = (value, min = 6) =>
  String(value ?? "").trim().length >= min;

export const objectIdParamValidator = [
  param("id").isMongoId().withMessage("Invalid resource identifier"),
];

export const paginationQueryValidator = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("page must be a positive integer"),
  query("pageSize")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("pageSize must be an integer between 1 and 100"),
  query("sortDirection")
    .optional()
    .isIn(["asc", "desc", "ASC", "DESC"])
    .withMessage("sortDirection must be asc or desc"),
];

export const listUsersQueryValidator = [
  ...paginationQueryValidator,
  query("isActive")
    .optional()
    .isIn(["true", "false"])
    .withMessage("isActive must be true or false"),
];

export const listDeliveriesQueryValidator = [
  ...listUsersQueryValidator,
  query("isAvailable")
    .optional()
    .isIn(["true", "false"])
    .withMessage("isAvailable must be true or false"),
];

export const listConfigurationsQueryValidator = [
  ...paginationQueryValidator,
  query("type")
    .optional()
    .isIn(CONFIG_VALUE_TYPE_VALUES)
    .withMessage("type must be number, string, boolean, or json"),
];

const adminBaseValidators = [
  body("firstName")
    .trim()
    .notEmpty()
    .withMessage("firstName is required"),
  body("lastName")
    .trim()
    .notEmpty()
    .withMessage("lastName is required"),
  body("userName")
    .trim()
    .notEmpty()
    .withMessage("userName is required")
    .bail()
    .isLength({ min: 3 })
    .withMessage("userName must be at least 3 characters long")
    .bail()
    .matches(USERNAME_PATTERN)
    .withMessage(
      "userName may only contain letters, numbers, dots, hyphens, and underscores",
    ),
  body("email")
    .trim()
    .notEmpty()
    .withMessage("email is required")
    .bail()
    .isEmail()
    .withMessage("email must be a valid email address"),
  body("phone")
    .optional({ values: "falsy" })
    .trim()
    .isString()
    .withMessage("phone must be a string"),
  body("cedula")
    .optional({ values: "falsy" })
    .trim()
    .isString()
    .withMessage("cedula must be a string"),
];

export const createAdminValidator = [
  ...adminBaseValidators,
  body("password")
    .custom((value) => hasTrimmedMinLength(value, 6))
    .withMessage("password must be at least 6 characters long"),
  body("confirmPassword").custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error("Passwords do not match");
    }
    return true;
  }),
];

export const updateAdminValidator = [
  ...objectIdParamValidator,
  ...adminBaseValidators,
  body("password")
    .optional({ values: "falsy" })
    .custom((value) => hasTrimmedMinLength(value, 6))
    .withMessage("password must be at least 6 characters long"),
  body("confirmPassword").custom((value, { req }) => {
    const password = String(req.body.password || "");
    if ((password || value) && value !== password) {
      throw new Error("Passwords do not match");
    }
    return true;
  }),
];

export const updateUserStatusValidator = [
  ...objectIdParamValidator,
  body("isActive")
    .isBoolean({ strict: true })
    .withMessage("isActive must be a boolean"),
];

export const createCommerceTypeValidator = [
  body("name").trim().notEmpty().withMessage("name is required"),
  body("description")
    .optional()
    .trim()
    .isString()
    .withMessage("description must be a string"),
  body("isActive")
    .optional()
    .custom(isStrictBooleanOrString)
    .withMessage("isActive must be a boolean"),
];

export const updateCommerceTypeValidator = [
  ...objectIdParamValidator,
  body("name").trim().notEmpty().withMessage("name is required"),
  body("description")
    .optional()
    .trim()
    .isString()
    .withMessage("description must be a string"),
  body("isActive")
    .optional()
    .custom(isStrictBooleanOrString)
    .withMessage("isActive must be a boolean"),
];

export const configurationKeyParamValidator = [
  param("key")
    .trim()
    .notEmpty()
    .withMessage("Configuration key is required"),
];

export const updateConfigurationValidator = [
  ...configurationKeyParamValidator,
  body("value")
    .exists({ checkNull: true })
    .withMessage("Configuration value is required")
    .bail()
    .custom((value) => String(value).trim().length > 0)
    .withMessage("Configuration value cannot be empty"),
  body("key")
    .optional()
    .trim()
    .isString()
    .withMessage("key must be a string"),
  body("description")
    .optional()
    .trim()
    .isString()
    .withMessage("description must be a string"),
];
