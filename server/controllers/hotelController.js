import Hotel from "../models/Hotel.js";
import User from "../models/User.js";
import { resolveOwnerHotels } from "../utils/availability.js";

const parseStringArray = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === "string" && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      return value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }
  return [];
};

export const registerHotel = async (req, res) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const address =
      typeof req.body?.address === "string" ? req.body.address.trim() : "";
    const contact =
      typeof req.body?.contact === "string" ? req.body.contact.trim() : "";
    const city = typeof req.body?.city === "string" ? req.body.city.trim() : "";
    const description =
      typeof req.body?.description === "string"
        ? req.body.description.trim()
        : "";
    const highlights = parseStringArray(req.body?.highlights);

    if (!name || name.length < 2 || name.length > 100) {
      return res
        .status(400)
        .json({ success: false, message: "Hotel name must be 2–100 characters" });
    }
    if (!address || address.length < 4 || address.length > 200) {
      return res
        .status(400)
        .json({ success: false, message: "Valid hotel address is required" });
    }
    if (!contact || contact.length < 5 || contact.length > 40) {
      return res
        .status(400)
        .json({ success: false, message: "Valid contact information is required" });
    }
    if (!city || city.length < 2 || city.length > 60) {
      return res
        .status(400)
        .json({ success: false, message: "Valid city name is required" });
    }

    const owner = String(req.user._id);
    const existing = await Hotel.findOne({ owner });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Hotel already registered for this account",
      });
    }

    const hotel = await Hotel.create({
      name,
      address,
      contact,
      city,
      description,
      highlights,
      owner,
      isDemoShowcase: false,
    });

    await User.findByIdAndUpdate(owner, { role: "hotelOwner" });

    return res.status(201).json({
      success: true,
      message: "Hotel registered successfully",
      hotel,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getMyHotel = async (req, res) => {
  try {
    const hotels = await resolveOwnerHotels(req.user);
    if (hotels.length === 0) {
      return res.status(200).json({
        success: true,
        hotel: null,
        hotels: [],
      });
    }

    return res.status(200).json({
      success: true,
      hotel: hotels[0],
      hotels,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateMyHotel = async (req, res) => {
  try {
    const hotels = await resolveOwnerHotels(req.user);
    if (hotels.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No hotel found for this account",
      });
    }

    const requestedHotelId =
      typeof req.body?.hotelId === "string" ? req.body.hotelId.trim() : "";

    const targetHotel = requestedHotelId
      ? hotels.find((h) => String(h._id) === requestedHotelId)
      : hotels[0];

    if (!targetHotel) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to update this hotel",
      });
    }

    const updates = {};
    if (typeof req.body?.name === "string" && req.body.name.trim()) {
      updates.name = req.body.name.trim();
    }
    if (typeof req.body?.address === "string" && req.body.address.trim()) {
      updates.address = req.body.address.trim();
    }
    if (typeof req.body?.contact === "string" && req.body.contact.trim()) {
      updates.contact = req.body.contact.trim();
    }
    if (typeof req.body?.city === "string" && req.body.city.trim()) {
      updates.city = req.body.city.trim();
    }
    if (typeof req.body?.description === "string") {
      updates.description = req.body.description.trim();
    }
    if (req.body?.highlights !== undefined) {
      updates.highlights = parseStringArray(req.body.highlights);
    }
    if (req.body?.starRating !== undefined) {
      const rating = Number(req.body.starRating);
      if (Number.isFinite(rating) && rating >= 1 && rating <= 5) {
        updates.starRating = Number(rating.toFixed(1));
      }
    }

    const updated = await Hotel.findByIdAndUpdate(
      targetHotel._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      message: "Hotel profile updated successfully",
      hotel: updated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
