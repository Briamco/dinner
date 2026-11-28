import { env } from "../config/env.js";
import BaseController from "./base.controller.js";

class HealthController extends BaseController {
  check = (_req, res) => {
    return this.sendOk(res, {
      status: "ok",
      service: "apicenar-api",
      environment: env,
      timestamp: new Date().toISOString(),
    });
  };
}

export default new HealthController();
