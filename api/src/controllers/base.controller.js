import AppError from "../utils/AppError.js";
import { isObjectId } from "../utils/validation.js";

export default class BaseController {
  sendOk(res, data) {
    return res.status(200).json(data);
  }

  sendCreated(res, data) {
    return res.status(201).json(data);
  }

  sendNoContent(res) {
    return res.status(204).send();
  }

  async findByIdOrFail(
    Model,
    id,
    notFoundMessage = "Resource not found",
    projection = null,
    options = {},
  ) {
    if (!isObjectId(id)) {
      throw new AppError(notFoundMessage, 404);
    }
    const doc = await Model.findById(id, projection, options);
    if (!doc) {
      throw new AppError(notFoundMessage, 404);
    }
    return doc;
  }
}
