import { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/AppError.js";
import {
  cancelBooking,
  createBooking,
  getUserBookings,
} from "./booking.service.js";

interface ValidationIssue {
  field: string;
  message: string;
}

function parsePositiveIntId(rawId: string | string[] | undefined): number {
  const value = Array.isArray(rawId) ? rawId[0] : rawId;
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw new AppError(400, "Invalid booking id");
  }
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError(400, "Invalid booking id");
  }
  return id;
}

function validateCreateBookingBody(body: unknown): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!body || typeof body !== "object") {
    return [{ field: "body", message: "Request body is required" }];
  }

  const data = body as Record<string, unknown>;

  if (
    typeof data.event_id !== "number" ||
    !Number.isInteger(data.event_id) ||
    data.event_id <= 0
  ) {
    issues.push({
      field: "event_id",
      message: "event_id must be a positive integer",
    });
  }

  if (
    typeof data.tickets_booked !== "number" ||
    !Number.isInteger(data.tickets_booked) ||
    data.tickets_booked <= 0
  ) {
    issues.push({
      field: "tickets_booked",
      message: "Must be at least 1",
    });
  }

  return issues;
}

export async function createBookingController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized");
    }

    const issues = validateCreateBookingBody(req.body);
    if (issues.length > 0) {
      res.status(400).json({
        success: false,
        message: "Validation Error",
        errors: issues,
      });
      return;
    }

    const body = req.body as {
      event_id: number;
      tickets_booked: number;
    };

    const booking = await createBooking({
      event_id: body.event_id,
      tickets_booked: body.tickets_booked,
      attendee_id: req.user.id,
    });

    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: booking,
    });
  } catch (err) {
    next(err);
  }
}

export async function getUserBookingsController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized");
    }

    const bookings = await getUserBookings(req.user.id);

    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: bookings,
    });
  } catch (err) {
    next(err);
  }
}

export async function cancelBookingController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized");
    }

    const bookingId = parsePositiveIntId(req.params.id);
    const cancelled = await cancelBooking(bookingId, req.user.id);

    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: cancelled,
    });
  } catch (err) {
    next(err);
  }
}