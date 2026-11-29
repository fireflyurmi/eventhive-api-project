import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError.js";

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
  }

  const pgErr = err as { type?: string; code?: string };

  if (pgErr?.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON body",
    });
  }

  if (pgErr?.code === "23505") {
    return res.status(409).json({
      success: false,
      message: "Email already registered",
    });
  }

  if (
    pgErr?.code === "23503" ||
    pgErr?.code === "23514" ||
    pgErr?.code === "22003" ||
    pgErr?.code === "22P02"
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid data",
    });
  }

  console.error(err);
  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}