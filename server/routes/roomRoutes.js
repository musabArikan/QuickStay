import express from "express";
import upload from "../middleware/uploadMiddleware.js";
import {
  optionalAuth,
  protect,
  requireHotelOwner,
} from "../middleware/authMiddleware.js";
import {
  createRoom,
  deleteRoom,
  getOwnerRooms,
  getRoomById,
  getRooms,
  toggleRoomAvailability,
  updateRoom,
} from "../controllers/roomController.js";

const roomRouter = express.Router();

// Protect & RBAC run BEFORE multer upload to block unauthenticated disk writes
roomRouter.post(
  "/",
  protect,
  requireHotelOwner,
  upload.array("images", 4),
  createRoom
);
roomRouter.get("/", optionalAuth, getRooms);
roomRouter.get("/owner", protect, requireHotelOwner, getOwnerRooms);
roomRouter.post(
  "/toggle-availability",
  protect,
  requireHotelOwner,
  toggleRoomAvailability
);
roomRouter.get("/:id", optionalAuth, getRoomById);
roomRouter.put(
  "/:id",
  protect,
  requireHotelOwner,
  upload.array("images", 4),
  updateRoom
);
roomRouter.delete("/:id", protect, requireHotelOwner, deleteRoom);

export default roomRouter;
