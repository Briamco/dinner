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

export const addressParamValidator = [
  param("addressId")
    .isMongoId()
    .withMessage("La dirección no es válida."),
];

export const addressBodyValidator = [
  body("label").trim().notEmpty().withMessage("El nombre de la dirección es requerido."),
  body("description").trim().notEmpty().withMessage("La descripción de la dirección es requerida."),
];

export const profileBodyValidator = [
  body("firstName").trim().notEmpty().withMessage("El nombre es requerido."),
  body("lastName").trim().notEmpty().withMessage("El apellido es requerido."),
  body("phone").trim().notEmpty().withMessage("El teléfono es requerido."),
];
