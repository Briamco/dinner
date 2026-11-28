import AppError from "../utils/AppError.js";

export function notFoundHandler(_req, res) {
  return res.status(404).json({
    message: "Resource not found",
  });
}

export function errorHandler(error, _req, res, next) {
  if (res.headersSent) return next(error);

  if (error instanceof AppError) {
    const payload = { message: error.message };
    if (error.details) payload.details = error.details;
    return res.status(error.statusCode).json(payload);
  }

  if (error?.name === "ValidationError" && error?.errors) {
    return res.status(400).json({
      message: "Validation failed",
      errors: Object.values(error.errors).map((item) => ({
        field: item.path,
        message: item.message,
      })),
    });
  }

  if (error?.name === "CastError") {
    return res.status(400).json({
      message: `Invalid ${error.path || "identifier"}`,
    });
  }

  if (error?.code === 11000) {
    const fields = Object.keys(error.keyPattern || error.keyValue || {});
    return res.status(409).json({
      message: fields.length
        ? `Duplicate value for: ${fields.join(", ")}`
        : "Duplicate resource conflict",
    });
  }

  if (
    error?.name === "JsonWebTokenError" ||
    error?.name === "TokenExpiredError"
  ) {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }

  console.error(error);
  return res.status(500).json({
    message: "Internal server error",
  });
}
