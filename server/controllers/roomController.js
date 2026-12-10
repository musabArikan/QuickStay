import fs from "fs/promises";
import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";
import Hotel from "../models/Hotel.js";
import Room, { ROOM_VIEW_TYPES } from "../models/Room.js";
import Booking from "../models/Booking.js";
import {
  buildDemoScopeFilter,
  getConflictingRoomIds,
  getTodayUtc,
  resolveOwnerHotels,
  validateDateRange,
} from "../utils/availability.js";

const cleanupTempFiles = async (files) => {
  if (!Array.isArray(files) || files.length === 0) return;
  await Promise.allSettled(
    files.map((file) =>
      file?.path ? fs.unlink(file.path).catch(() => {}) : Promise.resolve()
    )
  );
};

const parseListInput = (raw) => {
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      return raw
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }
  return [];
};

const uploadFilesToCloudinary = async (files) => {
  if (!Array.isArray(files) || files.length === 0) return [];
  const uploads = files.map(async (file) => {
    const response = await cloudinary.uploader.upload(file.path, {
      folder: "stayai/rooms",
      resource_type: "image",
    });
    return response.secure_url;
  });
  return Promise.all(uploads);
};

export const createRoom = async (req, res) => {
  try {
    const hotels = await resolveOwnerHotels(req.user);
    if (hotels.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No hotel found for this account. Register a hotel first.",
      });
    }

    const requestedHotelId =
      typeof req.body?.hotelId === "string" ? req.body.hotelId.trim() : "";
    const hotel = requestedHotelId
      ? hotels.find((h) => String(h._id) === requestedHotelId)
      : hotels[0];

    if (!hotel) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to add rooms to the specified hotel",
      });
    }

    const roomType =
      typeof req.body?.roomType === "string" ? req.body.roomType.trim() : "";
    const pricePerNight = Number(req.body?.pricePerNight);
    const title =
      typeof req.body?.title === "string" ? req.body.title.trim() : "";
    const description =
      typeof req.body?.description === "string"
        ? req.body.description.trim()
        : "";
    const maxGuests = req.body?.maxGuests ? Number(req.body.maxGuests) : 2;
    const sizeSqm = req.body?.sizeSqm ? Number(req.body.sizeSqm) : 32;
    const viewType = ROOM_VIEW_TYPES.includes(req.body?.viewType)
      ? req.body.viewType
      : "City View";
    const amenities = parseListInput(req.body?.amenities);
    const tags = parseListInput(req.body?.tags);

    if (!roomType) {
      return res
        .status(400)
        .json({ success: false, message: "Room type is required" });
    }
    if (!Number.isFinite(pricePerNight) || pricePerNight < 1) {
      return res.status(400).json({
        success: false,
        message: "Price per night must be a positive number",
      });
    }
    if (!Number.isInteger(maxGuests) || maxGuests < 1 || maxGuests > 12) {
      return res.status(400).json({
        success: false,
        message: "maxGuests must be an integer between 1 and 12",
      });
    }

    let images = [];
    if (Array.isArray(req.files) && req.files.length > 0) {
      images = await uploadFilesToCloudinary(req.files);
    } else if (req.body?.imageUrls) {
      images = parseListInput(req.body.imageUrls).filter((url) =>
        /^https?:\/\//i.test(url)
      );
    }

    if (images.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one room image is required",
      });
    }

    const room = await Room.create({
      hotel: String(hotel._id),
      title: title || `${roomType} at ${hotel.name}`,
      description,
      roomType,
      pricePerNight,
      maxGuests,
      sizeSqm: Number.isFinite(sizeSqm) && sizeSqm >= 10 ? sizeSqm : 32,
      viewType,
      amenities,
      tags,
      images,
    });

    const populatedRoom = await Room.findById(room._id).populate("hotel");

    return res.status(201).json({
      success: true,
      message: "Room created successfully",
      room: populatedRoom,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  } finally {
    await cleanupTempFiles(req.files);
  }
};

export const getRooms = async (req, res) => {
  try {
    const {
      destination,
      checkIn,
      checkOut,
      guests,
      minPrice,
      maxPrice,
      roomTypes,
      amenities,
      viewType,
      sort,
      page,
      limit,
    } = req.query;

    const filter = { isAvailable: true };

    if (typeof destination === "string" && destination.trim()) {
      const escaped = destination
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      const matchingHotels = await Hotel.find({
        $or: [{ city: regex }, { name: regex }, { address: regex }],
      })
        .select("_id")
        .lean();

      if (matchingHotels.length === 0) {
        return res.status(200).json({
          success: true,
          rooms: [],
          meta: { total: 0, page: 1, totalPages: 0, nights: null },
        });
      }
      filter.hotel = { $in: matchingHotels.map((h) => String(h._id)) };
    }

    const parsedGuests = guests !== undefined ? Number(guests) : null;
    if (
      parsedGuests !== null &&
      Number.isFinite(parsedGuests) &&
      parsedGuests > 0
    ) {
      filter.maxGuests = { $gte: parsedGuests };
    }

    const parsedMinPrice = minPrice !== undefined ? Number(minPrice) : null;
    const parsedMaxPrice = maxPrice !== undefined ? Number(maxPrice) : null;
    if (
      (parsedMinPrice !== null && Number.isFinite(parsedMinPrice)) ||
      (parsedMaxPrice !== null && Number.isFinite(parsedMaxPrice))
    ) {
      filter.pricePerNight = {};
      if (parsedMinPrice !== null && Number.isFinite(parsedMinPrice)) {
        filter.pricePerNight.$gte = parsedMinPrice;
      }
      if (parsedMaxPrice !== null && Number.isFinite(parsedMaxPrice)) {
        filter.pricePerNight.$lte = parsedMaxPrice;
      }
    }

    if (typeof roomTypes === "string" && roomTypes.trim()) {
      const typesList = roomTypes
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      if (typesList.length > 0) {
        filter.roomType = { $in: typesList };
      }
    }

    if (typeof amenities === "string" && amenities.trim()) {
      const amenitiesList = amenities
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean);
      if (amenitiesList.length > 0) {
        filter.amenities = { $all: amenitiesList };
      }
    }

    if (typeof viewType === "string" && ROOM_VIEW_TYPES.includes(viewType.trim())) {
      filter.viewType = viewType.trim();
    }

    let nights = null;
    if (checkIn || checkOut) {
      const rangeCheck = validateDateRange(checkIn, checkOut);
      if (!rangeCheck.valid) {
        return res.status(rangeCheck.status).json({
          success: false,
          message: rangeCheck.message,
        });
      }
      nights = rangeCheck.nights;

      const conflictingIds = await getConflictingRoomIds({
        checkIn: rangeCheck.checkIn,
        checkOut: rangeCheck.checkOut,
        demoSessionId: req.demoSessionId || null,
      });

      if (conflictingIds.size > 0) {
        filter._id = {
          $nin: Array.from(conflictingIds).filter((id) =>
            mongoose.Types.ObjectId.isValid(id)
          ),
        };
      }
    }

    let sortSpec = { createdAt: -1 };
    switch (sort) {
      case "price_asc":
        sortSpec = { pricePerNight: 1, _id: 1 };
        break;
      case "price_desc":
        sortSpec = { pricePerNight: -1, _id: 1 };
        break;
      case "rating":
        sortSpec = { rating: -1, reviewCount: -1 };
        break;
      case "newest":
      default:
        sortSpec = { createdAt: -1 };
        break;
    }

    const total = await Room.countDocuments(filter);

    const parsedPage = page ? Math.max(1, parseInt(page, 10) || 1) : 1;
    const parsedLimit = limit
      ? Math.min(50, Math.max(1, parseInt(limit, 10) || 20))
      : 50;
    const skip = (parsedPage - 1) * parsedLimit;

    const rooms = await Room.find(filter)
      .populate({
        path: "hotel",
        populate: {
          path: "owner",
          select: "username image",
        },
      })
      .sort(sortSpec)
      .skip(skip)
      .limit(parsedLimit)
      .lean();

    const cities = await Hotel.distinct("city");

    return res.status(200).json({
      success: true,
      rooms,
      meta: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        totalPages: Math.ceil(total / parsedLimit),
        nights,
        cities: cities.sort(),
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getRoomById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(404)
        .json({ success: false, message: "Room not found" });
    }

    const room = await Room.findById(id)
      .populate({
        path: "hotel",
        populate: {
          path: "owner",
          select: "username image",
        },
      })
      .lean();

    if (!room) {
      return res
        .status(404)
        .json({ success: false, message: "Room not found" });
    }

    const today = getTodayUtc();
    const horizon = new Date(today.getTime() + 60 * 24 * 60 * 60 * 1000);

    const upcomingBookings = await Booking.find({
      room: String(room._id),
      status: { $ne: "cancelled" },
      checkOutDate: { $gt: today },
      checkInDate: { $lt: horizon },
      ...buildDemoScopeFilter(req.demoSessionId || null),
    })
      .select("checkInDate checkOutDate status")
      .sort({ checkInDate: 1 })
      .lean();

    const bookedRanges = upcomingBookings.map((b) => ({
      checkInDate: b.checkInDate,
      checkOutDate: b.checkOutDate,
    }));

    return res.status(200).json({
      success: true,
      room,
      bookedRanges,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getOwnerRooms = async (req, res) => {
  try {
    const hotels = await resolveOwnerHotels(req.user);
    if (hotels.length === 0) {
      return res.status(200).json({ success: true, rooms: [], hotels: [] });
    }

    const hotelIds = hotels.map((h) => String(h._id));
    const rooms = await Room.find({ hotel: { $in: hotelIds } })
      .populate("hotel")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      rooms,
      hotels,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const toggleRoomAvailability = async (req, res) => {
  try {
    const roomId =
      typeof req.body?.roomId === "string" ? req.body.roomId.trim() : "";
    if (!mongoose.Types.ObjectId.isValid(roomId)) {
      return res
        .status(400)
        .json({ success: false, message: "Valid roomId is required" });
    }

    const roomData = await Room.findById(roomId);
    if (!roomData) {
      return res
        .status(404)
        .json({ success: false, message: "Room not found" });
    }

    const hotels = await resolveOwnerHotels(req.user);
    const managedHotelIds = new Set(hotels.map((h) => String(h._id)));

    if (!managedHotelIds.has(String(roomData.hotel))) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to modify this room",
      });
    }

    roomData.isAvailable = !roomData.isAvailable;
    await roomData.save();

    return res.status(200).json({
      success: true,
      message: "Room availability updated",
      isAvailable: roomData.isAvailable,
      room: roomData,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateRoom = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(404)
        .json({ success: false, message: "Room not found" });
    }

    const room = await Room.findById(id);
    if (!room) {
      return res
        .status(404)
        .json({ success: false, message: "Room not found" });
    }

    const hotels = await resolveOwnerHotels(req.user);
    const managedHotelIds = new Set(hotels.map((h) => String(h._id)));

    if (!managedHotelIds.has(String(room.hotel))) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to edit this room",
      });
    }

    if (typeof req.body?.title === "string") {
      room.title = req.body.title.trim();
    }
    if (typeof req.body?.description === "string") {
      room.description = req.body.description.trim();
    }
    if (typeof req.body?.roomType === "string" && req.body.roomType.trim()) {
      room.roomType = req.body.roomType.trim();
    }
    if (req.body?.pricePerNight !== undefined) {
      const price = Number(req.body.pricePerNight);
      if (!Number.isFinite(price) || price < 1) {
        return res.status(400).json({
          success: false,
          message: "Price per night must be a positive number",
        });
      }
      room.pricePerNight = price;
    }
    if (req.body?.maxGuests !== undefined) {
      const maxGuests = Number(req.body.maxGuests);
      if (!Number.isInteger(maxGuests) || maxGuests < 1 || maxGuests > 12) {
        return res.status(400).json({
          success: false,
          message: "maxGuests must be an integer between 1 and 12",
        });
      }
      room.maxGuests = maxGuests;
    }
    if (req.body?.sizeSqm !== undefined) {
      const sizeSqm = Number(req.body.sizeSqm);
      if (Number.isFinite(sizeSqm) && sizeSqm >= 10) {
        room.sizeSqm = sizeSqm;
      }
    }
    if (
      typeof req.body?.viewType === "string" &&
      ROOM_VIEW_TYPES.includes(req.body.viewType)
    ) {
      room.viewType = req.body.viewType;
    }
    if (req.body?.amenities !== undefined) {
      room.amenities = parseListInput(req.body.amenities);
    }
    if (req.body?.tags !== undefined) {
      room.tags = parseListInput(req.body.tags);
    }
    if (req.body?.isAvailable !== undefined) {
      room.isAvailable =
        req.body.isAvailable === true || req.body.isAvailable === "true";
    }

    if (Array.isArray(req.files) && req.files.length > 0) {
      const newImages = await uploadFilesToCloudinary(req.files);
      const keepExisting =
        req.body?.replaceImages === true || req.body?.replaceImages === "true"
          ? []
          : room.images || [];
      room.images = [...keepExisting, ...newImages].slice(0, 6);
    }

    await room.save();
    const populated = await Room.findById(room._id).populate("hotel");

    return res.status(200).json({
      success: true,
      message: "Room updated successfully",
      room: populated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  } finally {
    await cleanupTempFiles(req.files);
  }
};

export const deleteRoom = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(404)
        .json({ success: false, message: "Room not found" });
    }

    const room = await Room.findById(id);
    if (!room) {
      return res
        .status(404)
        .json({ success: false, message: "Room not found" });
    }

    const hotels = await resolveOwnerHotels(req.user);
    const managedHotelIds = new Set(hotels.map((h) => String(h._id)));

    if (!managedHotelIds.has(String(room.hotel))) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to delete this room",
      });
    }

    const today = getTodayUtc();
    const activeFutureBooking = await Booking.findOne({
      room: String(room._id),
      status: { $ne: "cancelled" },
      checkOutDate: { $gt: today },
      ...buildDemoScopeFilter(req.demoSessionId || null),
    })
      .select("_id")
      .lean();

    if (activeFutureBooking) {
      return res.status(409).json({
        success: false,
        message:
          "Cannot delete a room with active upcoming bookings. Cancel bookings or disable availability instead.",
      });
    }

    await Room.findByIdAndDelete(room._id);

    return res.status(200).json({
      success: true,
      message: "Room deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
