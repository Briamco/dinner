import { body, param, query } from "express-validator";

export const commerceTypeIdValidator = [
param("commerceTypeId")
    .isMongoId()
    .withMessage("El tipo de comercio no es válido."),
];
export const commerceIdValidator = [
param("commerceId")
    .isMongoId()
    .withMessage("El comercio no es válido."),
];
export const searchValidator = [
query("search")
    .optional()
    .isString()
    .withMessage("La búsqueda no es válida."),
];
export const productIdValidator = [
param("productId")
    .isMongoId()
    .withMessage("El producto no es válido."),
];
export const addressIdValidator = [
param("addressId")
    .isMongoId()
    .withMessage("La dirección no es válida."),
];
