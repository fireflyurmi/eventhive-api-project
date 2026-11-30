import { pool } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";

export interface CreateBookingInput {
  event_id: number;
  tickets_booked: number;
  attendee_id: number;
}

export async function createBooking(input: CreateBookingInput) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query(
      `SELECT id, organizer_id, date, available_seats, price
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [input.event_id]
    );

    if (eventResult.rows.length === 0) {
      throw new AppError(404, "Event not found");
    }

    const event = eventResult.rows[0];

    if (event.organizer_id === input.attendee_id) {
      throw new AppError(403, "Organizers cannot book tickets for their own events");
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "Cannot book tickets for an event that has already passed");
    }

    if (event.available_seats < input.tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    const unitPrice = Number(event.price);
    const totalPrice = (unitPrice * input.tickets_booked).toFixed(2);

    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1,
           updated_at = NOW()
       WHERE id = $2`,
      [input.tickets_booked, input.event_id]
    );

    const bookingResult = await client.query(
      `INSERT INTO bookings (
        event_id,
        attendee_id,
        tickets_booked,
        total_price,
        status
      )
      VALUES ($1, $2, $3, $4, 'confirmed')
      RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [input.event_id, input.attendee_id, input.tickets_booked, totalPrice]
    );

    await client.query("COMMIT");
    return bookingResult.rows[0];
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function getUserBookings(userId: number) {
  const result = await pool.query(
    `SELECT
       b.id,
       b.tickets_booked,
       b.total_price,
       b.status,
       b.created_at,
       e.id AS event_id,
       e.title AS event_title,
       e.date AS event_date,
       e.location AS event_location
     FROM bookings b
     JOIN events e ON b.event_id = e.id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [userId]
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
}

export async function cancelBooking(bookingId: number, userId: number) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const bookingResult = await client.query(
      `SELECT id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at
       FROM bookings
       WHERE id = $1
       FOR UPDATE`,
      [bookingId]
    );

    if (bookingResult.rows.length === 0) {
      throw new AppError(404, "Booking not found");
    }

    const booking = bookingResult.rows[0];

    if (booking.attendee_id !== userId) {
      throw new AppError(403, "You are not allowed to cancel this booking");
    }

    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }

    const eventResult = await client.query(
      `SELECT id, date
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [booking.event_id]
    );

    if (eventResult.rows.length === 0) {
      throw new AppError(404, "Event not found");
    }

    const event = eventResult.rows[0];

    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(
        400,
        "Cannot cancel booking after the event has already started"
      );
    }

    const updatedBookingResult = await client.query(
      `UPDATE bookings
       SET status = 'cancelled',
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [bookingId]
    );

    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1,
           updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id]
    );

    await client.query("COMMIT");
    return updatedBookingResult.rows[0];
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}