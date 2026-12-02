import { body, param, query } from "express-validator";

export const listFavoritesQueryValidator = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("page must be a positive integer"),
  query("pageSize")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("pageSize must be an integer between 1 and 100"),
];

export const createFavoriteValidator = [
  body("commerceId")
    .isMongoId()
    .withMessage("commerceId must be a valid identifier"),
];

export const favoriteCommerceIdParamValidator = [
  param("commerceId")
    .isMongoId()
    .withMessage("Invalid commerce identifier"),
];
