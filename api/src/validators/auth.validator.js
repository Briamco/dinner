import { body } from "express-validator";

const USERNAME_PATTERN = /^[a-zA-Z0-9._-]+$/;
const TIME_HH_MM_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const PASSWORD_MIN_LENGTH = 6;

const hasTrimmedMinLength = (value, min = PASSWORD_MIN_LENGTH) =>
  String(value ?? "").trim().length >= min;

const hasNonEmptyValue = (value) => String(value ?? "").trim().length > 0;

const passwordWithConfirmValidators = [
  body("password")
    .custom((value) => hasTrimmedMinLength(value, PASSWORD_MIN_LENGTH))
    .withMessage(
      `password must be at least ${PASSWORD_MIN_LENGTH} characters long`,
    ),
  body("confirmPassword")
    .custom(hasNonEmptyValue)
    .withMessage("confirmPassword is required")
    .bail()
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error("Passwords do not match");
      }
      return true;
    }),
];

const accountCredentialsValidators = [
  body("userName")
    .trim()
    .notEmpty()
    .withMessage("userName is required")
    .bail()
    .isLength({ min: 3 })
    .withMessage("userName must be at least 3 characters long")
    .bail()
    .matches(USERNAME_PATTERN)
    .withMessage(
      "userName may only contain letters, numbers, dots, hyphens, and underscores",
    ),
  body("email")
    .trim()
    .notEmpty()
    .withMessage("email is required")
    .bail()
    .isEmail()
    .withMessage("email must be a valid email address"),
  ...passwordWithConfirmValidators,
  body("phone").trim().notEmpty().withMessage("phone is required"),
];

export const loginValidator = [
  body("userNameOrEmail")
    .trim()
    .notEmpty()
    .withMessage("userNameOrEmail is required"),
  body("password")
    .custom(hasNonEmptyValue)
    .withMessage("password is required"),
];

export const registerClientOrDeliveryValidator = [
  body("firstName").trim().notEmpty().withMessage("firstName is required"),
  body("lastName").trim().notEmpty().withMessage("lastName is required"),
  ...accountCredentialsValidators,
];

export const registerCommerceValidator = [
  ...accountCredentialsValidators,
  body("name").trim().notEmpty().withMessage("Commerce name is required"),
  body("description")
    .optional()
    .trim()
    .isString()
    .withMessage("description must be a string"),
  body("openingTime")
    .trim()
    .notEmpty()
    .withMessage("openingTime is required")
    .bail()
    .matches(TIME_HH_MM_PATTERN)
    .withMessage("openingTime must use HH:mm format"),
  body("closingTime")
    .trim()
    .notEmpty()
    .withMessage("closingTime is required")
    .bail()
    .matches(TIME_HH_MM_PATTERN)
    .withMessage("closingTime must use HH:mm format"),
  body("commerceTypeId")
    .trim()
    .notEmpty()
    .withMessage("commerceTypeId is required")
    .bail()
    .isMongoId()
    .withMessage("Invalid commerceTypeId"),
];

export const confirmEmailValidator = [
  body("token").trim().notEmpty().withMessage("token is required"),
];

export const forgotPasswordValidator = [
  body("userNameOrEmail")
    .trim()
    .notEmpty()
    .withMessage("userNameOrEmail is required"),
];

export const resetPasswordValidator = [
  body("token").trim().notEmpty().withMessage("token is required"),
  ...passwordWithConfirmValidators,
];
