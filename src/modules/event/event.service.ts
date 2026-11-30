import { pool } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";

export interface CreateEventInput {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
  organizer_id: number;
}

export interface UpdateEventInput {
  title?: string;
  description?: string;
  category?: string;
  date?: string;
  location?: string;
  total_seats?: number;
  price?: number;
}

async function getEventOrThrow(eventId: number) {
  const result = await pool.query("SELECT * FROM events WHERE id = $1", [
    eventId,
  ]);

  if (result.rows.length === 0) {
    throw new AppError(404, "Event not found");
  }

  return result.rows[0];
}

export async function createEvent(input: CreateEventInput) {
  const result = await pool.query(
    `INSERT INTO events (
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *`,
    [
      input.title,
      input.description,
      input.category,
      input.date,
      input.location,
      input.total_seats,
      input.total_seats,
      input.price,
      input.organizer_id,
    ]
  );

  return result.rows[0];
}

export async function getAllEvents(search?: string) {
  if (search && search.trim().length > 0) {
    const pattern = `%${search.trim()}%`;
    const result = await pool.query(
      `SELECT *
       FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC`,
      [pattern]
    );
    return result.rows;
  }

  const result = await pool.query(
    "SELECT * FROM events ORDER BY created_at DESC"
  );
  return result.rows;
}

export async function getEventById(eventId: number) {
  const event = await getEventOrThrow(eventId);

  const organizerResult = await pool.query(
    "SELECT id, name, email FROM users WHERE id = $1",
    [event.organizer_id]
  );

  return {
    ...event,
    organizer: organizerResult.rows[0] ?? null,
  };
}

export async function updateEventById(
  eventId: number,
  userId: number,
  input: UpdateEventInput
) {
  const event = await getEventOrThrow(eventId);

  if (event.organizer_id !== userId) {
    throw new AppError(403, "You are not allowed to update this event");
  }

  let nextAvailableSeats: number | undefined;

  if (input.total_seats !== undefined) {
    const bookedResult = await pool.query(
      `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
       FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId]
    );

    const soldTickets: number = bookedResult.rows[0].sold;
    const calculatedAvailable = input.total_seats - soldTickets;

    if (calculatedAvailable < 0) {
      throw new AppError(
        400,
        "total_seats cannot be less than already sold confirmed tickets"
      );
    }

    nextAvailableSeats = calculatedAvailable;
  }

  const fields: string[] = [];
  const values: unknown[] = [];

  if (input.title !== undefined) {
    fields.push(`title = $${values.length + 1}`);
    values.push(input.title);
  }
  if (input.description !== undefined) {
    fields.push(`description = $${values.length + 1}`);
    values.push(input.description);
  }
  if (input.category !== undefined) {
    fields.push(`category = $${values.length + 1}`);
    values.push(input.category);
  }
  if (input.date !== undefined) {
    fields.push(`date = $${values.length + 1}`);
    values.push(input.date);
  }
  if (input.location !== undefined) {
    fields.push(`location = $${values.length + 1}`);
    values.push(input.location);
  }
  if (input.total_seats !== undefined) {
    fields.push(`total_seats = $${values.length + 1}`);
    values.push(input.total_seats);
  }
  if (nextAvailableSeats !== undefined) {
    fields.push(`available_seats = $${values.length + 1}`);
    values.push(nextAvailableSeats);
  }
  if (input.price !== undefined) {
    fields.push(`price = $${values.length + 1}`);
    values.push(input.price);
  }

  fields.push("updated_at = NOW()");

  values.push(eventId);
  const whereParamIndex = values.length;

  const updatedResult = await pool.query(
    `UPDATE events
     SET ${fields.join(", ")}
     WHERE id = $${whereParamIndex}
     RETURNING *`,
    values
  );

  return updatedResult.rows[0];
}

export async function deleteEventById(eventId: number, userId: number) {
  const event = await getEventOrThrow(eventId);

  if (event.organizer_id !== userId) {
    throw new AppError(403, "You are not allowed to delete this event");
  }

  const confirmedBookings = await pool.query(
    `SELECT id FROM bookings
     WHERE event_id = $1 AND status = 'confirmed'
     LIMIT 1`,
    [eventId]
  );

  if (confirmedBookings.rows.length > 0) {
    throw new AppError(
      400,
      "Cannot delete an event that has confirmed bookings"
    );
  }

  await pool.query("DELETE FROM events WHERE id = $1", [eventId]);
}