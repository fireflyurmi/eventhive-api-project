import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import {
  cancelBookingController,
  createBookingController,
  getUserBookingsController,
} from "./booking.controller.js";

const bookingRouter = Router();

bookingRouter.post("/", authenticate, createBookingController);
bookingRouter.get("/", authenticate, getUserBookingsController);
bookingRouter.patch("/:id/cancel", authenticate, cancelBookingController);

export default bookingRouter;