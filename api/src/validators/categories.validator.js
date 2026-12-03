import { body, param, query } from "express-validator";

export const categoryIdParamValidator = [
  param("id").isMongoId().withMessage("Invalid category identifier"),
];

export const listCategoriesQueryValidator = [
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

const categoryBodyValidators = [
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
];

export const createCategoryValidator = [...categoryBodyValidators];

export const updateCategoryValidator = [
  ...categoryIdParamValidator,
  ...categoryBodyValidators,
];
