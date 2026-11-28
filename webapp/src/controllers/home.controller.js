import { env } from "../config/env.js";
import { getRoleHomePath } from "../middlewares/auth.js";
import BaseController from "./base.controller.js";

class HomeController extends BaseController {
  index = (req, res) => {
    if (req.session?.user) {
      return res.redirect(getRoleHomePath(req.session.user.role));
    }

    return res.render("home/index", {
      title: "AppCenar · Inicio",
      environment: env,
    });
  };
}

export default new HomeController();
