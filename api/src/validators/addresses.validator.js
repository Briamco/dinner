import { body, param, query } from "express-validator";

export const addressIdParamValidator = [
  param("id").isMongoId().withMessage("Invalid address identifier"),
];

export const listAddressesQueryValidator = [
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
    .isIn(["createdAt", "updatedAt", "label", "city", "sector"])
    .withMessage(
      "sortBy must be createdAt, updatedAt, label, city, or sector",
    ),
  query("sortDirection")
    .optional()
    .toLowerCase()
    .isIn(["asc", "desc"])
    .withMessage("sortDirection must be asc or desc"),
];

const addressBodyValidators = [
  body("label").trim().notEmpty().withMessage("label is required"),
  body("street").trim().notEmpty().withMessage("street is required"),
  body("sector").trim().notEmpty().withMessage("sector is required"),
  body("city").trim().notEmpty().withMessage("city is required"),
  body("reference").trim().notEmpty().withMessage("reference is required"),
  body("description")
    .optional()
    .trim()
    .isString()
    .withMessage("description must be a string"),
];

export const createAddressValidator = [...addressBodyValidators];

export const updateAddressValidator = [
  ...addressIdParamValidator,
  ...addressBodyValidators,
];
