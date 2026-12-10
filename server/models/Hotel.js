import mongoose from "mongoose";

const hotelSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    contact: {
      type: String,
      required: true,
      trim: true,
    },
    owner: {
      type: String,
      required: true,
      ref: "User",
      index: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    starRating: {
      type: Number,
      default: 4.8,
      min: 1,
      max: 5,
    },
    highlights: {
      type: [String],
      default: [],
    },
    isDemoShowcase: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

const Hotel = mongoose.model("Hotel", hotelSchema);
export default Hotel;
