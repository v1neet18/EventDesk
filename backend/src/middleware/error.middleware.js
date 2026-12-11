import { ApiError } from "../utils/ApiError.js";

function errorHandler(error, _req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let apiError = error;

  if (error.type === "entity.parse.failed") {
    apiError = new ApiError(400, "Request body must contain valid JSON.");
  } else if (!(error instanceof ApiError)) {
    console.error("Unhandled request error:", error.name);
    apiError = new ApiError(500);
  }

  return res.status(apiError.statusCode).json({
    statusCode: apiError.statusCode,
    success: false,
    data: null,
    message: apiError.message,
    errors: apiError.errors,
  });
}

export { errorHandler };