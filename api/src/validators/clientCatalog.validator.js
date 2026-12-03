import { param, query } from "express-validator";

export const listCommerceTypesQueryValidator = [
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
    .trim()
    .isString()
    .withMessage("search must be a string"),
  query("sortBy")
    .optional()
    .isIn(["name", "createdAt", "updatedAt"])
    .withMessage("sortBy must be name, createdAt, or updatedAt"),
  query("sortDirection")
    .optional()
    .toLowerCase()
    .isIn(["asc", "desc"])
    .withMessage("sortDirection must be asc or desc"),
];

export const listCommercesQueryValidator = [
  ...listCommerceTypesQueryValidator,
  query("commerceTypeId")
    .optional({ values: "falsy" })
    .isMongoId()
    .withMessage("commerceTypeId must be a valid identifier"),
];

export const commerceCatalogParamValidator = [
  param("commerceId")
    .isMongoId()
    .withMessage("Invalid commerce identifier"),
];
