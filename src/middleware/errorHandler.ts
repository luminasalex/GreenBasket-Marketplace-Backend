import { ErrorRequestHandler, Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";

interface IErrorResponse {
  code: string;
  message: string;
  details?: unknown[];
}

const errorHandler: ErrorRequestHandler = (err, req, res: Response, next) => {
  let statusCode = err.statusCode || StatusCodes.InternalServerError;
  let message = err.message || "Internal Server Error";
  let code: string = err.code || "ERR_INTERNAL";

  // Log error in development
  if (process.env.NODE_ENV === "development") {
    console.error("🔴 Error:", {
      message,
      stack: err.stack,
      code,
      path: req.path,
    });
  }

  // Surface structured validation details from request validation.
  if (err.details && Array.isArray(err.details)) {
    message = (err as any).details
      .map((detail: { message: string }) => detail.message)
      .join(", ");
  }

  // Send error response
  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(err.details && { details: err.details }),
    },
    // Include stack only in development
    ...(process.env.NODE_ENV !== "production" ? { stack: err.stack } : {}),
  });
};

export default errorHandler;