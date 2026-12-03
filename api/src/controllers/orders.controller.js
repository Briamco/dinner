import BaseController from "./base.controller.js";
import * as ordersService from "../services/orders.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

class OrdersController extends BaseController {
  create = asyncHandler(async (req, res) => {
    const created = await ordersService.createOrder(req.body, req.user);
    return this.sendCreated(res, created);
  });

  listMyOrders = asyncHandler(async (req, res) => {
    const result = await ordersService.listMyOrders(req.query, req.user);
    return this.sendOk(res, result);
  });

  getMyOrder = asyncHandler(async (req, res) => {
    const result = await ordersService.getMyOrderById(req.params.id, req.user);
    return this.sendOk(res, result);
  });
}

export default new OrdersController();
