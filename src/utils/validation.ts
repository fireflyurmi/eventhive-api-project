import { AppError, type ValidationIssue } from "./AppError.js";

const MAX_INT = 2147483647;

function hasOwn(obj: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key) && obj[key] !== undefined;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function throwIfErrors(errors: ValidationIssue[]): void {
  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }
}

export function parsePositiveId(raw: unknown, fieldName = "id"): number {
  if (typeof raw !== "string" || !/^\d+$/.test(raw)) {
    throw new AppError(400, "Validation Error", [
      { field: fieldName, message: "Must be a positive integer" },
    ]);
  }

  const num = Number(raw);
  if (!Number.isSafeInteger(num) || num < 1 || num > MAX_INT) {
    throw new AppError(400, "Validation Error", [
      { field: fieldName, message: "Must be a positive integer" },
    ]);
  }

  return num;
}

function checkText(
  value: unknown,
  field: string,
  errors: ValidationIssue[],
  maxLength = 255
): string {
  if (typeof value !== "string") {
    errors.push({ field, message: "Must be a string" });
    return "";
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    errors.push({ field, message: "Cannot be empty" });
    return "";
  }

  if (trimmed.length > maxLength) {
    errors.push({ field, message: `Must be at most ${maxLength} characters` });
  }

  return trimmed;
}

function checkEmail(
  value: unknown,
  field: string,
  errors: ValidationIssue[]
): string {
  if (typeof value !== "string") {
    errors.push({ field, message: "Must be a valid email address" });
    return "";
  }

  const trimmed = value.trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(trimmed) || trimmed.length > 255) {
    errors.push({ field, message: "Must be a valid email address" });
    return "";
  }

  return trimmed;
}

function checkPositiveInt(
  value: unknown,
  field: string,
  errors: ValidationIssue[]
): number {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    errors.push({ field, message: "Must be an integer" });
    return 0;
  }

  if (value < 1 || value > MAX_INT) {
    errors.push({ field, message: "Must be at least 1" });
  }

  return value;
}

function checkNonNegativeNumber(
  value: unknown,
  field: string,
  errors: ValidationIssue[]
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    errors.push({ field, message: "Must be a valid number" });
    return 0;
  }

  if (value < 0) {
    errors.push({ field, message: "Must be 0 or greater" });
  }

  const decimals = value.toString().split(".")[1];
  if (decimals && decimals.length > 2) {
    errors.push({ field, message: "Must have at most 2 decimal places" });
  }

  return value;
}

function checkIsoDate(
  value: unknown,
  field: string,
  errors: ValidationIssue[]
): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    errors.push({ field, message: "Must be a valid ISO date string" });
    return "";
  }

  const parsed = new Date(value.trim());
  if (Number.isNaN(parsed.getTime())) {
    errors.push({ field, message: "Must be a valid ISO date string" });
    return "";
  }

  return parsed.toISOString();
}

export function validateSignupInput(body: unknown) {
  if (!isPlainObject(body)) {
    throw new AppError(400, "Validation Error", [
      { field: "body", message: "Request body must be an object" },
    ]);
  }

  const errors: ValidationIssue[] = [];
  const name = checkText(body.name, "name", errors, 100);
  const email = checkEmail(body.email, "email", errors);

  let password = "";
  if (typeof body.password !== "string" || body.password.length < 6) {
    errors.push({
      field: "password",
      message: "Password must be at least 6 characters",
    });
  } else {
    password = body.password;
  }

  let role: "attendee" | "organizer" = "attendee";
  if (hasOwn(body, "role")) {
    if (body.role === "attendee" || body.role === "organizer") {
      role = body.role;
    } else {
      errors.push({
        field: "role",
        message: "Role must be either attendee or organizer",
      });
    }
  }

  throwIfErrors(errors);
  return { name, email, password, role };
}

export function validateLoginInput(body: unknown) {
  if (!isPlainObject(body)) {
    throw new AppError(400, "Validation Error", [
      { field: "body", message: "Request body must be an object" },
    ]);
  }

  const errors: ValidationIssue[] = [];
  const email = checkEmail(body.email, "email", errors);

  let password = "";
  if (typeof body.password !== "string" || body.password.length === 0) {
    errors.push({ field: "password", message: "Password is required" });
  } else {
    password = body.password;
  }

  throwIfErrors(errors);
  return { email, password };
}

export function validateCreateEventInput(body: unknown) {
  if (!isPlainObject(body)) {
    throw new AppError(400, "Validation Error", [
      { field: "body", message: "Request body must be an object" },
    ]);
  }

  const errors: ValidationIssue[] = [];
  const title = checkText(body.title, "title", errors, 200);
  const description = checkText(body.description, "description", errors, 2000);
  const category = checkText(body.category, "category", errors, 100);
  const date = checkIsoDate(body.date, "date", errors);
  const location = checkText(body.location, "location", errors, 255);
  const total_seats = checkPositiveInt(body.total_seats, "total_seats", errors);
  const price = checkNonNegativeNumber(body.price, "price", errors);

  throwIfErrors(errors);
  return {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
  };
}

export function validateUpdateEventInput(body: unknown) {
  if (!isPlainObject(body)) {
    throw new AppError(400, "Validation Error", [
      { field: "body", message: "Request body must be an object" },
    ]);
  }

  const allowedKeys = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price",
  ] as const;

  const updates: {
    title?: string;
    description?: string;
    category?: string;
    date?: string;
    location?: string;
    total_seats?: number;
    price?: number;
  } = {};

  const errors: ValidationIssue[] = [];

  for (const key of allowedKeys) {
    if (!hasOwn(body, key)) continue;

    if (key === "title") {
      updates.title = checkText(body.title, "title", errors, 200);
    } else if (key === "description") {
      updates.description = checkText(body.description, "description", errors, 2000);
    } else if (key === "category") {
      updates.category = checkText(body.category, "category", errors, 100);
    } else if (key === "date") {
      updates.date = checkIsoDate(body.date, "date", errors);
    } else if (key === "location") {
      updates.location = checkText(body.location, "location", errors, 255);
    } else if (key === "total_seats") {
      updates.total_seats = checkPositiveInt(body.total_seats, "total_seats", errors);
    } else if (key === "price") {
      updates.price = checkNonNegativeNumber(body.price, "price", errors);
    }
  }

  if (Object.keys(updates).length === 0) {
    errors.push({
      field: "body",
      message: "At least one updatable field is required",
    });
  }

  throwIfErrors(errors);
  return updates;
}

export function validateBookingInput(body: unknown) {
  if (!isPlainObject(body)) {
    throw new AppError(400, "Validation Error", [
      { field: "body", message: "Request body must be an object" },
    ]);
  }

  const errors: ValidationIssue[] = [];
  const event_id = checkPositiveInt(body.event_id, "event_id", errors);
  const tickets_booked = checkPositiveInt(
    body.tickets_booked,
    "tickets_booked",
    errors
  );

  throwIfErrors(errors);
  return { event_id, tickets_booked };
}