import mongoose from "mongoose";

export const ROOM_VIEW_TYPES = [
  "Sea View",
  "City View",
  "Mountain View",
  "Garden View",
  "Pool View",
];

const roomSchema = new mongoose.Schema(
  {
    hotel: { type: String, ref: "Hotel", required: true, index: true },
    title: { type: String, default: "", trim: true },
    description: { type: String, default: "", trim: true },
    roomType: { type: String, required: true, trim: true },
    pricePerNight: { type: Number, required: true, min: 1 },
    maxGuests: { type: Number, default: 2, min: 1 },
    sizeSqm: { type: Number, default: 32, min: 10 },
    viewType: {
      type: String,
      enum: ROOM_VIEW_TYPES,
      default: "City View",
    },
    amenities: { type: [String], default: [] },
    tags: { type: [String], default: [] },
    images: { type: [String], default: [] },
    rating: { type: Number, default: 4.7, min: 0, max: 5 },
    reviewCount: { type: Number, default: 24, min: 0 },
    isAvailable: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

roomSchema.index({ hotel: 1, isAvailable: 1 });
roomSchema.index({ isAvailable: 1, pricePerNight: 1, maxGuests: 1 });

const Room = mongoose.model("Room", roomSchema);

export default Room;
