import { body } from "express-validator";
import { USER_ROLES } from "../utils/constants.js";
import { isObjectId } from "../utils/validation.js";

const TIME_HH_MM_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const USERNAME_PATTERN = /^[a-zA-Z0-9._-]+$/;

export const loginValidator = [
  body("identifier")
    .trim()
    .notEmpty()
    .withMessage("El correo o usuario es requerido."),
  body("password").notEmpty().withMessage("La contraseña es requerida."),
];

export const registerUserValidator = [
  body("firstName").trim().notEmpty().withMessage("El nombre es requerido."),
  body("lastName").trim().notEmpty().withMessage("El apellido es requerido."),
  body("phone").trim().notEmpty().withMessage("El teléfono es requerido."),
  body("email")
    .trim()
    .notEmpty()
    .withMessage("El correo es requerido.")
    .bail()
    .isEmail()
    .withMessage("El correo no tiene un formato válido."),
  body("userName")
    .trim()
    .notEmpty()
    .withMessage("El usuario es requerido.")
    .bail()
    .isLength({ min: 3 })
    .withMessage("El usuario debe tener al menos 3 caracteres.")
    .bail()
    .matches(USERNAME_PATTERN)
    .withMessage(
      "El usuario solo puede contener letras, números, puntos, guiones y guiones bajos.",
    ),
  body("role")
    .trim()
    .isIn([USER_ROLES.CLIENT, USER_ROLES.DELIVERY])
    .withMessage("Debe seleccionar un rol válido (Cliente o Delivery)."),
  body("password")
    .isLength({ min: 6 })
    .withMessage("La contraseña debe tener al menos 6 caracteres."),
  body("confirmPassword").custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error("Las contraseñas no coinciden.");
    }
    return true;
  }),
];

export const registerCommerceValidator = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("El nombre del comercio es requerido."),
  body("phone").trim().notEmpty().withMessage("El teléfono es requerido."),
  body("email")
    .trim()
    .notEmpty()
    .withMessage("El correo es requerido.")
    .bail()
    .isEmail()
    .withMessage("El correo no tiene un formato válido."),
  body("openingTime")
    .trim()
    .matches(TIME_HH_MM_PATTERN)
    .withMessage("La hora de apertura debe usar el formato HH:mm."),
  body("closingTime")
    .trim()
    .matches(TIME_HH_MM_PATTERN)
    .withMessage("La hora de cierre debe usar el formato HH:mm."),
  body("commerceTypeId")
    .trim()
    .custom((value) => isObjectId(value))
    .withMessage("Debe seleccionar un tipo de comercio válido."),
  body("password")
    .isLength({ min: 6 })
    .withMessage("La contraseña debe tener al menos 6 caracteres."),
  body("confirmPassword").custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error("Las contraseñas no coinciden.");
    }
    return true;
  }),
];

export const forgotPasswordValidator = [
  body("identifier")
    .trim()
    .notEmpty()
    .withMessage("El correo o usuario es requerido."),
];

export const resetPasswordValidator = [
  body("password")
    .isLength({ min: 6 })
    .withMessage("La contraseña debe tener al menos 6 caracteres."),
  body("confirmPassword").custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error("Las contraseñas no coinciden.");
    }
    return true;
  }),
];
