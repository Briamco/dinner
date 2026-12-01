import { body } from "express-validator";
import { USER_ROLES } from "../utils/constants.js";

const TIME_HH_MM_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const isCommerceUser = (_value, { req }) =>
  req.user?.role === USER_ROLES.COMMERCE;

const isStandardProfileUser = (_value, { req }) =>
  req.user?.role !== USER_ROLES.COMMERCE;

export const updateAccountValidator = [
  body("firstName")
    .if(isStandardProfileUser)
    .optional()
    .trim()
    .notEmpty()
    .withMessage("firstName cannot be empty"),
  body("lastName")
    .if(isStandardProfileUser)
    .optional()
    .trim()
    .notEmpty()
    .withMessage("lastName cannot be empty"),
  body("phone")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("phone cannot be empty"),
  body("email")
    .if(isCommerceUser)
    .optional()
    .trim()
    .notEmpty()
    .withMessage("email cannot be empty")
    .bail()
    .isEmail()
    .withMessage("email must be a valid email address"),
  body("openingTime")
    .if(isCommerceUser)
    .optional()
    .trim()
    .notEmpty()
    .withMessage("openingTime cannot be empty")
    .bail()
    .matches(TIME_HH_MM_PATTERN)
    .withMessage("openingTime must use HH:mm format"),
  body("closingTime")
    .if(isCommerceUser)
    .optional()
    .trim()
    .notEmpty()
    .withMessage("closingTime cannot be empty")
    .bail()
    .matches(TIME_HH_MM_PATTERN)
    .withMessage("closingTime must use HH:mm format"),
];
