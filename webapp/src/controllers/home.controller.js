import { env } from "../config/env.js";
import { getRoleHomePath } from "../middlewares/auth.js";
import { getPublicHomeData } from "../services/home.service.js";
import BaseController from "./base.controller.js";

class HomeController extends BaseController {
  index = async (req, res, next) => {
    if (req.session?.user) {
      return res.redirect(getRoleHomePath(req.session.user.role));
    }

    try {
      const homeData = await getPublicHomeData({
        search: req.query.q,
        commerceTypeId: req.query.type,
      });

      return res.render("home/index", {
        title: "Dinner · Inicio",
        environment: env,
        ...homeData,
      });
    } catch (error) {
      return next(error);
    }
  };
}

export default new HomeController();
