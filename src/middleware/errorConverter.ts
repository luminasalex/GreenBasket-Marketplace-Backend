import { ErrorRequestHandler } from "express";
import { BSONError, MongoServerError } from "mongodb";

const errorConverter: ErrorRequestHandler = (err, req, res, next) => {
  if (err instanceof MongoServerError && err.code === 11000) {
    err.statusCode = 409;
    err.message = "Duplicate Field Value";
  } else if (err instanceof BSONError) {
    err.statusCode = 400;
    err.message = "Invalid ID format";
  }

  next(err);
};

export default errorConverter;
