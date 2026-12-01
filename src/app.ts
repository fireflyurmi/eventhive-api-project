import express from "express";
import { errorHandler } from "./middleware/error.middleware.js";
import authRouter from "./modules/auth/auth.routes.js";
import bookingRouter from "./modules/booking/booking.routes.js";
import eventRouter from "./modules/event/event.routes.js";

const app = express();

app.use(express.json());

app.get('/', (req, res) => {
  res.status(200).json({ success: true, message: 'EventHive API is running' });
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);

app.use(errorHandler);

export default app;