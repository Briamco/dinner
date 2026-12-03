import { body, param, query } from "express-validator";

export const productIdParamValidator = [
  param("id").isMongoId().withMessage("Invalid product identifier"),
];

export const listProductsQueryValidator = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("page must be a positive integer"),
  query("pageSize")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("pageSize must be an integer between 1 and 100"),
  query("search")
    .optional()
    .isString()
    .withMessage("search must be a string")
    .bail()
    .trim(),
  query("categoryId")
    .optional()
    .isMongoId()
    .withMessage("categoryId must be a valid identifier"),
  query("isActive")
    .optional()
    .isIn(["true", "false"])
    .withMessage("isActive must be true or false")
    .bail()
    .toBoolean(),
  query("sortBy")
    .optional()
    .isIn(["name", "price", "createdAt", "updatedAt", "isActive"])
    .withMessage(
      "sortBy must be name, price, createdAt, updatedAt, or isActive",
    ),
  query("sortDirection")
    .optional()
    .toLowerCase()
    .isIn(["asc", "desc"])
    .withMessage("sortDirection must be asc or desc"),
];

const productBodyValidators = [
  body("name")
    .exists()
    .withMessage("name is required")
    .bail()
    .isString()
    .withMessage("name must be a string")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("name is required"),
  body("description")
    .exists()
    .withMessage("description is required")
    .bail()
    .isString()
    .withMessage("description must be a string")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("description is required"),
  body("price")
    .exists()
    .withMessage("price is required")
    .bail()
    .isFloat({ min: 0.01 })
    .withMessage("price must be a number greater than 0")
    .bail()
    .toFloat(),
  body("categoryId")
    .exists()
    .withMessage("categoryId is required")
    .bail()
    .isMongoId()
    .withMessage("categoryId must be a valid identifier"),
];

export const createProductValidator = [
  ...productBodyValidators,
  body("image")
    .custom((_value, { req }) => Boolean(req.file))
    .withMessage("image is required"),
];

export const updateProductValidator = [
  ...productIdParamValidator,
  ...productBodyValidators,
];
