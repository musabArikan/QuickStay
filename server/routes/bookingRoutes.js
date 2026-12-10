import express from "express";
import {
  cancelBooking,
  checkAvailabilityAPI,
  createBooking,
  getHotelBookings,
  getUserBookings,
  payBookingDemo,
  updateBookingStatus,
} from "../controllers/bookingController.js";
import {
  optionalAuth,
  protect,
  requireHotelOwner,
} from "../middleware/authMiddleware.js";

const bookingRouter = express.Router();

bookingRouter.post("/check-availability", optionalAuth, checkAvailabilityAPI);
bookingRouter.post("/book", protect, createBooking);
bookingRouter.get("/user", protect, getUserBookings);
bookingRouter.get("/hotel", protect, requireHotelOwner, getHotelBookings);
bookingRouter.post("/:id/pay", protect, payBookingDemo);
bookingRouter.patch("/:id/cancel", protect, cancelBooking);
bookingRouter.patch(
  "/:id/status",
  protect,
  requireHotelOwner,
  updateBookingStatus
);

export default bookingRouter;
