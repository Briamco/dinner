import { isObjectId } from "../utils/validation.js";

export default class BaseController {
  extractValidationErrors(error) {
    if (error?.code === "VALIDATION_ERROR") {
      return error.errors;
    }
    if (error?.name === "ValidationError" && error?.errors) {
      return Object.values(error.errors).map((item) => item.message);
    }
    if (error?.code === 11000) {
      const fields = Object.keys(error.keyPattern || error.keyValue || {});
      return fields.length
        ? [`Ya existe un registro con el mismo valor en: ${fields.join(", ")}.`]
        : ["Ya existe un registro con los mismos datos únicos."];
    }
    if (error?.name === "CastError") {
      return ["El identificador o formato del campo enviado no es válido."];
    }
    return null;
  }

  async findById(Model, id, projection = null, options = {}) {
    if (!isObjectId(id)) return null;
    return Model.findById(id, projection, options);
  }

  setFlash(req, { message = null, error = null } = {}) {
    if (!req.session) return;
    req.session.flash = {
      ...(message ? { message } : {}),
      ...(error ? { error } : {}),
    };
  }

  notFound(
    res,
    {
      title = "Registro no encontrado",
      message = "El registro solicitado no existe o ya fue eliminado.",
      backPath = "/",
    } = {},
  ) {
    return res.status(404).render("404", {
      title,
      message,
      error: message,
      backPath,
    });
  }
}
