import { Router } from "express";
import {
  authenticate,
  requireRole,
} from "../../middleware/auth.middleware.js";
import {
  createEventController,
  deleteEventController,
  getAllEventsController,
  getEventByIdController,
  updateEventController,
} from "./event.controller.js";

const eventRouter = Router();

eventRouter.get("/", getAllEventsController);
eventRouter.get("/:id", getEventByIdController);

eventRouter.post(
  "/",
  authenticate,
  requireRole("organizer"),
  createEventController
);
eventRouter.patch(
  "/:id",
  authenticate,
  requireRole("organizer"),
  updateEventController
);
eventRouter.delete(
  "/:id",
  authenticate,
  requireRole("organizer"),
  deleteEventController
);

export default eventRouter;