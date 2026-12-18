import { ErrorRequestHandler, Request, Response, NextFunction } from "express";
import { Error as MongooseError } from "mongoose";

// Convert mongoose errors to structured format
const errorConverter: ErrorRequestHandler = (err, req, res, next) => {
  let error = err;
  let statusCode = 500;
  let message = "Internal Server Error";

  // Mongoose validation error
  if (error instanceof MongooseError.ValidationError) {
    statusCode = 400;
    message = "Validation Error";
    error = new Error("Validation failed");
    ;(error as any).details = Object.values(error.errors).map(
      (val: { message: string }) => val.message
    );
  }

  // Mongoose duplicate key error
  if (error instanceof MongooseError.DuplicateKeyError) {
    statusCode = 409;
    message = "Duplicate Field Value";
  }

  // Mongoose CastError (invalid ObjectId)
  if (error instanceof MongooseError.CastError) {
    statusCode = 400;
    message = "Invalid ID format";
  }

  // JWT error
  if (error.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid token";
  }

  // JWT expired error
  if (error.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Token expired";
  }

  // Send error to handler
  next(error);
};

export default errorConverter;