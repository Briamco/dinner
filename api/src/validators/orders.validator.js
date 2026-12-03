import { body, param, query } from "express-validator";
import { ORDER_STATUS_VALUES } from "../utils/constants.js";

export const createOrderValidator = [
  body("addressId")
    .isMongoId()
    .withMessage("addressId must be a valid identifier"),
  body("items")
    .isArray({ min: 1 })
    .withMessage("items must be a non-empty array"),
  body("items.*.productId")
    .isMongoId()
    .withMessage("productId must be a valid identifier"),
  body("items.*.quantity")
    .isInt({ min: 1 })
    .withMessage("quantity must be a positive integer"),
];

function createOrderListQueryValidator() {
  return [
    query("page")
      .optional()
      .isInt({ min: 1 })
      .withMessage("page must be a positive integer"),
    query("pageSize")
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage("pageSize must be an integer between 1 and 100"),
    query("status")
      .optional()
      .isIn(ORDER_STATUS_VALUES)
      .withMessage("status must be a valid order status"),
  ];
}

export const listMyOrdersQueryValidator = createOrderListQueryValidator();
export const listCommerceOrdersQueryValidator = createOrderListQueryValidator();
export const listDeliveryOrdersQueryValidator = createOrderListQueryValidator();

export const myOrderIdParamValidator = [
  param("id").isMongoId().withMessage("Invalid order identifier"),
];

export const commerceOrderIdParamValidator = myOrderIdParamValidator;
export const deliveryOrderIdParamValidator = myOrderIdParamValidator;
export const assignDeliveryOrderIdParamValidator = myOrderIdParamValidator;
export const completeOrderIdParamValidator = myOrderIdParamValidator;
