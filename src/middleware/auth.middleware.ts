import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

interface JwtUserPayload {
  id: number;
  role: "attendee" | "organizer";
}

function extractToken(authHeader: string | undefined): string | null {
  if (!authHeader || typeof authHeader !== "string") {
    return null;
  }

  const trimmed = authHeader.trim();
  if (!trimmed) {
    return null;
  }

  if (trimmed.toLowerCase().startsWith("bearer ")) {
    const token = trimmed.slice(7).trim();
    return token.length > 0 ? token : null;
  }

  return trimmed;
}

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const token = extractToken(req.headers.authorization);

  if (!token) {
    return next(new AppError(401, "Authentication token is required"));
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload;

    if (
      typeof decoded !== "object" ||
      decoded === null ||
      typeof decoded.id !== "number" ||
      (decoded.role !== "attendee" && decoded.role !== "organizer")
    ) {
      return next(new AppError(401, "Invalid or malformed token"));
    }

    req.user = {
      id: decoded.id,
      role: decoded.role,
    };

    return next();
  } catch {
    return next(new AppError(401, "Invalid or expired token"));
  }
}

export function requireRole(...allowedRoles: Array<"attendee" | "organizer">) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError(401, "Authentication required"));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(403, "You do not have permission to perform this action")
      );
    }

    return next();
  };
}