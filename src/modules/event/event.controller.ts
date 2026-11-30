import { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/AppError.js";
import {
  createEvent,
  deleteEventById,
  getAllEvents,
  getEventById,
  updateEventById,
} from "./event.service.js";

interface ValidationIssue {
  field: string;
  message: string;
}

function parsePositiveIntId(rawId: string | string[] | undefined): number {
  const value = Array.isArray(rawId) ? rawId[0] : rawId;
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw new AppError(400, "Invalid event id");
  }
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError(400, "Invalid event id");
  }
  return id;
}

function validateCreateBody(body: unknown): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!body || typeof body !== "object") {
    return [{ field: "body", message: "Request body is required" }];
  }

  const data = body as Record<string, unknown>;

  if (typeof data.title !== "string" || data.title.trim() === "") {
    issues.push({ field: "title", message: "Title is required" });
  }
  if (typeof data.description !== "string" || data.description.trim() === "") {
    issues.push({ field: "description", message: "Description is required" });
  }
  if (typeof data.category !== "string" || data.category.trim() === "") {
    issues.push({ field: "category", message: "Category is required" });
  }
  if (
    typeof data.date !== "string" ||
    data.date.trim() === "" ||
    Number.isNaN(Date.parse(data.date))
  ) {
    issues.push({ field: "date", message: "Valid date is required" });
  }
  if (typeof data.location !== "string" || data.location.trim() === "") {
    issues.push({ field: "location", message: "Location is required" });
  }
  if (
    typeof data.total_seats !== "number" ||
    !Number.isInteger(data.total_seats) ||
    data.total_seats <= 0
  ) {
    issues.push({
      field: "total_seats",
      message: "total_seats must be a positive integer greater than 0",
    });
  }
  if (
    typeof data.price !== "number" ||
    Number.isNaN(data.price) ||
    !Number.isFinite(data.price) ||
    data.price < 0
  ) {
    issues.push({
      field: "price",
      message: "price must be a number greater than or equal to 0",
    });
  }

  return issues;
}

function validateUpdateBody(body: unknown): ValidationIssue[] {
  if (!body || typeof body !== "object") {
    return [{ field: "body", message: "Request body must be a JSON object" }];
  }

  const data = body as Record<string, unknown>;
  const allowedKeys = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price",
  ];

  const presentKeys = allowedKeys.filter((k) => data[k] !== undefined);
  if (presentKeys.length === 0) {
    return [
      {
        field: "body",
        message: "At least one updatable field is required",
      },
    ];
  }

  const issues: ValidationIssue[] = [];

  if (data.title !== undefined) {
    if (typeof data.title !== "string" || data.title.trim() === "") {
      issues.push({ field: "title", message: "Title must be a non-empty string" });
    }
  }
  if (data.description !== undefined) {
    if (typeof data.description !== "string" || data.description.trim() === "") {
      issues.push({
        field: "description",
        message: "Description must be a non-empty string",
      });
    }
  }
  if (data.category !== undefined) {
    if (typeof data.category !== "string" || data.category.trim() === "") {
      issues.push({
        field: "category",
        message: "Category must be a non-empty string",
      });
    }
  }
  if (data.date !== undefined) {
    if (
      typeof data.date !== "string" ||
      data.date.trim() === "" ||
      Number.isNaN(Date.parse(data.date))
    ) {
      issues.push({ field: "date", message: "date must be a valid date string" });
    }
  }
  if (data.location !== undefined) {
    if (typeof data.location !== "string" || data.location.trim() === "") {
      issues.push({
        field: "location",
        message: "Location must be a non-empty string",
      });
    }
  }
  if (data.total_seats !== undefined) {
    if (
      typeof data.total_seats !== "number" ||
      !Number.isInteger(data.total_seats) ||
      data.total_seats <= 0
    ) {
      issues.push({
        field: "total_seats",
        message: "total_seats must be a positive integer greater than 0",
      });
    }
  }
  if (data.price !== undefined) {
    if (
      typeof data.price !== "number" ||
      Number.isNaN(data.price) ||
      !Number.isFinite(data.price) ||
      data.price < 0
    ) {
      issues.push({
        field: "price",
        message: "price must be a number greater than or equal to 0",
      });
    }
  }

  return issues;
}

export async function createEventController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized");
    }

    const issues = validateCreateBody(req.body);
    if (issues.length > 0) {
      res.status(400).json({
        success: false,
        message: "Validation Error",
        errors: issues,
      });
      return;
    }

    const body = req.body as {
      title: string;
      description: string;
      category: string;
      date: string;
      location: string;
      total_seats: number;
      price: number;
    };

    const created = await createEvent({
      title: body.title.trim(),
      description: body.description.trim(),
      category: body.category.trim(),
      date: body.date,
      location: body.location.trim(),
      total_seats: body.total_seats,
      price: Number(body.price.toFixed(2)),
      organizer_id: req.user.id,
    });

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAllEventsController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const search =
      typeof req.query.search === "string" ? req.query.search : undefined;
    const events = await getAllEvents(search);

    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: events,
    });
  } catch (err) {
    next(err);
  }
}

export async function getEventByIdController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const eventId = parsePositiveIntId(req.params.id);
    const event = await getEventById(eventId);

    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: event,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateEventController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized");
    }

    const eventId = parsePositiveIntId(req.params.id);

    const issues = validateUpdateBody(req.body);
    if (issues.length > 0) {
      res.status(400).json({
        success: false,
        message: "Validation Error",
        errors: issues,
      });
      return;
    }

    const body = req.body as {
      title?: string;
      description?: string;
      category?: string;
      date?: string;
      location?: string;
      total_seats?: number;
      price?: number;
    };

    const updated = await updateEventById(eventId, req.user.id, {
      title: body.title !== undefined ? body.title.trim() : undefined,
      description:
        body.description !== undefined ? body.description.trim() : undefined,
      category: body.category !== undefined ? body.category.trim() : undefined,
      date: body.date,
      location: body.location !== undefined ? body.location.trim() : undefined,
      total_seats: body.total_seats,
      price:
        body.price !== undefined ? Number(body.price.toFixed(2)) : undefined,
    });

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteEventController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized");
    }

    const eventId = parsePositiveIntId(req.params.id);
    await deleteEventById(eventId, req.user.id);

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: null,
    });
  } catch (err) {
    next(err);
  }
}