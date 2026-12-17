import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError.js";

export const errorHandler = (
  err: Error & { code?: number },
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  console.error(err);
  let status = 500;
  let message = "Something went wrong";
  if (err instanceof AppError) {
    status = err.status;
    message = err.message;
  } else if (err.code === 11000) {
    status = 409;
    message = "This name already exists";
  } else if (err.name === "ValidationError" || err.name === "CastError") {
    status = 400;
    message = "Invalid input";
  }
  res.status(status).json({ success: false, message });
};
