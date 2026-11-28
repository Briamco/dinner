import { validationResult } from "express-validator";
import { cleanupRequestFiles } from "./upload.js";

export function validateRequest(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  cleanupRequestFiles(req);

  const errors = result.array().map((error) => ({
    field: error.type === "field" ? error.path : error.type,
    message: error.msg,
  }));

  return res.status(400).json({
    message: "Validation failed",
    errors,
  });
}
