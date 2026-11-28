import { validationResult } from "express-validator";
import { cleanupRequestFiles } from "./upload.js";

export function extractValidationErrors(req) {
  const result = validationResult(req);
  const messages = result.array().map((item) => item.msg);
  if (req.uploadError) {
    messages.push(req.uploadError);
  }
  return [...new Set(messages)];
}

export function validateRequest(req, _res, next) {
  const errors = extractValidationErrors(req);
  req.validationErrors = errors;
  if (errors.length > 0) {
    cleanupRequestFiles(req);
  }
  next();
}
