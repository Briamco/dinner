import { body } from "express-validator";

const USERNAME_PATTERN = /^[a-zA-Z0-9._-]+$/;

const hasTrimmedMinLength = (value, min = 6) =>
  String(value ?? "").trim().length >= min;

export const configurationItbisValidator = [
  body("value")
    .trim()
    .notEmpty()
    .withMessage("El porcentaje de ITBIS es requerido.")
    .bail()
    .isFloat({ min: 0, max: 100 })
    .withMessage("El ITBIS debe ser un número válido entre 0 y 100."),
];

const adminBaseFields = [
  body("firstName").trim().notEmpty().withMessage("El nombre es requerido."),
  body("lastName").trim().notEmpty().withMessage("El apellido es requerido."),
  body("cedula").trim().notEmpty().withMessage("La cédula es requerida."),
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
  body("email")
    .trim()
    .notEmpty()
    .withMessage("El correo es requerido.")
    .bail()
    .isEmail()
    .withMessage("El correo no tiene un formato válido."),
];

export const createAdminValidator = [
  ...adminBaseFields,
  body("password")
    .custom((value) => hasTrimmedMinLength(value, 6))
    .withMessage("La contraseña debe tener al menos 6 caracteres."),
  body("confirmPassword").custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error("Las contraseñas no coinciden.");
    }
    return true;
  }),
];

export const updateAdminValidator = [
  ...adminBaseFields,
  body("password")
    .optional({ values: "falsy" })
    .custom((value) => hasTrimmedMinLength(value, 6))
    .withMessage("La contraseña debe tener al menos 6 caracteres."),
  body("confirmPassword").custom((value, { req }) => {
    const password = String(req.body.password || "");
    if ((password || value) && value !== password) {
      throw new Error("Las contraseñas no coinciden.");
    }
    return true;
  }),
];

export const commerceTypeValidator = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("El nombre del tipo de comercio es requerido."),
  body("description")
    .trim()
    .notEmpty()
    .withMessage("La descripción del tipo de comercio es requerida."),
];
