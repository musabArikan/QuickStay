import express from "express";
import { protect, requireHotelOwner } from "../middleware/authMiddleware.js";
import {
  getMyHotel,
  registerHotel,
  updateMyHotel,
} from "../controllers/hotelController.js";

const hotelRouter = express.Router();

hotelRouter.post("/", protect, registerHotel);
hotelRouter.get("/me", protect, requireHotelOwner, getMyHotel);
hotelRouter.put("/me", protect, requireHotelOwner, updateMyHotel);

export default hotelRouter;
