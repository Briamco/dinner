import { body, param } from "express-validator";

export const categoryValidator = [
  body("name").trim().notEmpty().withMessage("El nombre de la categoría es requerido."),
  body("description").trim().notEmpty().withMessage("La descripción de la categoría es requerida."),
];

export const productValidator = [
  body("name").trim().notEmpty().withMessage("El nombre del producto es requerido."),
  body("description").trim().notEmpty().withMessage("La descripción del producto es requerida."),
  body("price").isFloat({ min: 0.01 }).withMessage("El precio debe ser mayor a 0."),
  body("categoryId").isMongoId().withMessage("La categoría no es válida."),
];

export const commerceProfileValidator = [
  body("email").isEmail().withMessage("El correo no es válido."),
  body("phone").trim().notEmpty().withMessage("El teléfono es requerido."),
  body("openingTime").matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage("La hora de apertura no es válida."),
  body("closingTime").matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage("La hora de cierre no es válida."),
];

export const deliveryProfileValidator = [
  body("firstName").trim().notEmpty().withMessage("El nombre es requerido."),
  body("lastName").trim().notEmpty().withMessage("El apellido es requerido."),
  body("phone").trim().notEmpty().withMessage("El teléfono es requerido."),
];

export const orderParamValidator = [param("orderId").isMongoId().withMessage("El pedido no es válido.")];
