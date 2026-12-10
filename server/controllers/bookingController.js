import crypto from "crypto";
import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Room from "../models/Room.js";
import {
  buildDemoScopeFilter,
  calculateStayPricing,
  getTodayUtc,
  isRoomAvailableForRange,
  resolveOwnerHotels,
  validateDateRange,
} from "../utils/availability.js";

const DAY_MS = 1000 * 60 * 60 * 24;
const DEMO_BOOKING_TTL_MS = 24 * 60 * 60 * 1000;
const ALLOWED_PAYMENT_METHODS = new Set(["Pay at Hotel", "Demo Card"]);

// In-process per-room lock to prevent concurrent double bookings on the same room
const roomLocks = new Map();

const withRoomLock = async (roomId, fn) => {
  const key = String(roomId);
  const previous = roomLocks.get(key) || Promise.resolve();
  let release;
  const current = new Promise((resolve) => {
    release = resolve;
  });
  roomLocks.set(key, previous.then(() => current));

  await previous;
  try {
    return await fn();
  } finally {
    release();
    if (roomLocks.get(key) === current) {
      roomLocks.delete(key);
    }
  }
};

const generateTransactionId = (prefix = "STAY") => {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${ts}-${rand}`;
};

export const checkAvailabilityAPI = async (req, res) => {
  try {
    const rawRoomId = req.body?.roomId ?? req.body?.room;
    const roomId = typeof rawRoomId === "string" ? rawRoomId.trim() : "";

    if (!mongoose.Types.ObjectId.isValid(roomId)) {
      return res
        .status(400)
        .json({ success: false, message: "Valid roomId is required" });
    }

    const range = validateDateRange(req.body?.checkInDate, req.body?.checkOutDate);
    if (!range.valid) {
      return res
        .status(range.status)
        .json({ success: false, message: range.message });
    }

    const room = await Room.findById(roomId).lean();
    if (!room) {
      return res
        .status(404)
        .json({ success: false, message: "Room not found" });
    }

    const pricing = calculateStayPricing(room.pricePerNight, range.nights);

    if (!room.isAvailable) {
      return res.status(200).json({
        success: true,
        isAvailable: false,
        reason: "Room is currently disabled by the property",
        pricing,
      });
    }

    if (req.body?.guests !== undefined && req.body?.guests !== "") {
      const guests = Number(req.body.guests);
      if (!Number.isInteger(guests) || guests < 1) {
        return res.status(400).json({
          success: false,
          message: "Guests must be a positive integer",
        });
      }
      if (guests > (room.maxGuests || 2)) {
        return res.status(200).json({
          success: true,
          isAvailable: false,
          reason: `This room accommodates up to ${room.maxGuests || 2} guests`,
          pricing,
        });
      }
    }

    const isAvailable = await isRoomAvailableForRange({
      roomId,
      checkIn: range.checkIn,
      checkOut: range.checkOut,
      demoSessionId: req.demoSessionId || null,
    });

    return res.status(200).json({
      success: true,
      isAvailable,
      reason: isAvailable
        ? null
        : "Room is already reserved for the selected dates",
      pricing,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createBooking = async (req, res) => {
  try {
    const rawRoomId = req.body?.room ?? req.body?.roomId;
    const roomId = typeof rawRoomId === "string" ? rawRoomId.trim() : "";

    if (!mongoose.Types.ObjectId.isValid(roomId)) {
      return res
        .status(400)
        .json({ success: false, message: "Valid room ID is required" });
    }

    const range = validateDateRange(req.body?.checkInDate, req.body?.checkOutDate);
    if (!range.valid) {
      return res
        .status(range.status)
        .json({ success: false, message: range.message });
    }

    const guests = Number(req.body?.guests);
    if (!Number.isInteger(guests) || guests < 1) {
      return res.status(400).json({
        success: false,
        message: "Guests must be a positive integer",
      });
    }

    const requestedPayment =
      typeof req.body?.paymentMethod === "string"
        ? req.body.paymentMethod.trim()
        : "Pay at Hotel";
    const paymentMethod = ALLOWED_PAYMENT_METHODS.has(requestedPayment)
      ? requestedPayment
      : "Pay at Hotel";

    const result = await withRoomLock(roomId, async () => {
      const roomData = await Room.findById(roomId).populate("hotel");
      if (!roomData || !roomData.hotel) {
        return {
          status: 404,
          body: { success: false, message: "Room not found" },
        };
      }

      if (!roomData.isAvailable) {
        return {
          status: 400,
          body: {
            success: false,
            message: "Room is currently unavailable for booking",
          },
        };
      }

      if (guests > (roomData.maxGuests || 2)) {
        return {
          status: 400,
          body: {
            success: false,
            message: `Maximum capacity for this room is ${roomData.maxGuests || 2} guests`,
          },
        };
      }

      const isAvailable = await isRoomAvailableForRange({
        roomId,
        checkIn: range.checkIn,
        checkOut: range.checkOut,
        demoSessionId: req.demoSessionId || null,
      });

      if (!isAvailable) {
        return {
          status: 409,
          body: {
            success: false,
            message: "Room is not available for the selected dates",
          },
        };
      }

      const pricing = calculateStayPricing(roomData.pricePerNight, range.nights);
      const isDemo = Boolean(req.user?.isDemo);

      const booking = await Booking.create({
        user: String(req.user._id),
        room: String(roomData._id),
        hotel: String(roomData.hotel._id),
        checkInDate: range.checkIn,
        checkOutDate: range.checkOut,
        nights: pricing.nights,
        subtotal: pricing.subtotal,
        taxAmount: pricing.taxAmount,
        totalPrice: pricing.totalPrice,
        guests,
        status: "pending",
        paymentMethod,
        isPaid: false,
        demoSessionId: isDemo ? req.user.demoSessionId : null,
        expiresAt: isDemo ? new Date(Date.now() + DEMO_BOOKING_TTL_MS) : null,
      });

      const populated = await Booking.findById(booking._id)
        .populate("room")
        .populate("hotel");

      return {
        status: 201,
        body: {
          success: true,
          message: "Booking created successfully",
          booking: populated,
          pricing,
        },
      };
    });

    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error("Create booking error:", error.message);
    return res
      .status(500)
      .json({ success: false, message: "Failed to create booking" });
  }
};

export const payBookingDemo = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    if (String(booking.user) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to pay for this booking",
      });
    }

    if (booking.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "Cannot pay for a cancelled booking",
      });
    }

    if (booking.isPaid) {
      const existing = await Booking.findById(booking._id)
        .populate("room")
        .populate("hotel");
      return res.status(200).json({
        success: true,
        message: "Booking is already paid",
        booking: existing,
      });
    }

    booking.isPaid = true;
    booking.status = "confirmed";
    booking.paymentMethod = "Demo Card";
    booking.transactionId = generateTransactionId("STAY");
    booking.paidAt = new Date();
    await booking.save();

    const populated = await Booking.findById(booking._id)
      .populate("room")
      .populate("hotel");

    return res.status(200).json({
      success: true,
      message: "Payment completed successfully",
      booking: populated,
    });
  } catch (error) {
    console.error("Pay booking error:", error.message);
    return res
      .status(500)
      .json({ success: false, message: "Failed to process payment" });
  }
};

export const cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    const isBookingGuest = String(booking.user) === String(req.user._id);
    let isAuthorizedOwner = false;

    if (!isBookingGuest && req.user.role === "hotelOwner") {
      const hotels = await resolveOwnerHotels(req.user);
      const managedHotelIds = new Set(hotels.map((h) => String(h._id)));
      const matchesDemoIsolation =
        !booking.demoSessionId ||
        booking.demoSessionId === req.user.demoSessionId;

      if (managedHotelIds.has(String(booking.hotel)) && matchesDemoIsolation) {
        isAuthorizedOwner = true;
      }
    }

    if (!isBookingGuest && !isAuthorizedOwner) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to cancel this booking",
      });
    }

    if (booking.status === "cancelled") {
      return res.status(200).json({
        success: true,
        message: "Booking is already cancelled",
        booking,
      });
    }

    booking.status = "cancelled";
    booking.cancelledAt = new Date();
    await booking.save();

    const populated = await Booking.findById(booking._id)
      .populate("room")
      .populate("hotel");

    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      booking: populated,
    });
  } catch (error) {
    console.error("Cancel booking error:", error.message);
    return res
      .status(500)
      .json({ success: false, message: "Failed to cancel booking" });
  }
};

export const updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    const hotels = await resolveOwnerHotels(req.user);
    const managedHotelIds = new Set(hotels.map((h) => String(h._id)));
    const matchesDemoIsolation =
      !booking.demoSessionId ||
      booking.demoSessionId === req.user.demoSessionId;

    if (!managedHotelIds.has(String(booking.hotel)) || !matchesDemoIsolation) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to manage this booking",
      });
    }

    const allowedStatuses = new Set(["pending", "confirmed", "cancelled"]);
    if (req.body?.status !== undefined) {
      if (!allowedStatuses.has(req.body.status)) {
        return res.status(400).json({
          success: false,
          message: "Status must be pending, confirmed, or cancelled",
        });
      }
      booking.status = req.body.status;
      if (req.body.status === "cancelled") {
        booking.cancelledAt = new Date();
      } else {
        booking.cancelledAt = null;
      }
    }

    if (typeof req.body?.isPaid === "boolean") {
      booking.isPaid = req.body.isPaid;
      if (req.body.isPaid) {
        booking.paidAt = booking.paidAt || new Date();
        booking.transactionId =
          booking.transactionId || generateTransactionId("STAY-OWN");
        if (booking.status === "pending") {
          booking.status = "confirmed";
        }
      }
    }

    await booking.save();

    const populated = await Booking.findById(booking._id)
      .populate("room", "title roomType pricePerNight images viewType")
      .populate("hotel", "name city")
      .populate("user", "username image");

    return res.status(200).json({
      success: true,
      message: "Booking status updated",
      booking: populated,
    });
  } catch (error) {
    console.error("Update booking status error:", error.message);
    return res
      .status(500)
      .json({ success: false, message: "Failed to update booking status" });
  }
};

export const getUserBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: String(req.user._id) })
      .populate("room")
      .populate("hotel")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ success: true, bookings });
  } catch (error) {
    console.error("Get user bookings error:", error.message);
    return res
      .status(500)
      .json({ success: false, message: "Failed to fetch bookings" });
  }
};

const getLastSixMonthBuckets = (now) => {
  const buckets = [];
  const map = new Map();
  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const bucket = {
      month: key,
      label: `${monthNames[d.getUTCMonth()]} ${d.getUTCFullYear()}`,
      collected: 0,
      pending: 0,
      revenue: 0,
      bookings: 0,
    };
    buckets.push(bucket);
    map.set(key, bucket);
  }
  return { buckets, map };
};

export const computeOwnerDashboardAnalytics = async (user) => {
  const hotels = await resolveOwnerHotels(user);
  const now = new Date();
  const { buckets: emptyMonthly } = getLastSixMonthBuckets(now);

  if (hotels.length === 0) {
    return {
      hotels: [],
      dashboardData: {
        totalBookings: 0,
        activeBookings: 0,
        cancelledBookings: 0,
        collectedRevenue: 0,
        pendingRevenue: 0,
        totalRevenue: 0,
        occupancyRate: 0,
        adr: 0,
        revpar: 0,
        totalRooms: 0,
        monthlyRevenue: emptyMonthly,
        revenueByRoomType: [],
        bookings: [],
      },
    };
  }

  const hotelIds = hotels.map((h) => String(h._id));
  const rooms = await Room.find({ hotel: { $in: hotelIds } })
    .select("_id roomType isAvailable pricePerNight")
    .lean();

  const bookings = await Booking.find({
    hotel: { $in: hotelIds },
    ...buildDemoScopeFilter(user.demoSessionId || null),
  })
    .populate("room", "title roomType pricePerNight images viewType maxGuests")
    .populate("hotel", "name city")
    .populate("user", "username image")
    .sort({ createdAt: -1 })
    .lean();

  let collectedRevenue = 0;
  let pendingRevenue = 0;
  let activeBookings = 0;
  let cancelledBookings = 0;
  let totalBookedNights = 0;
  let totalGrossActiveRevenue = 0;

  const { buckets: monthlyRevenue, map: monthlyMap } =
    getLastSixMonthBuckets(now);
  const roomTypeMap = new Map();

  // 30-day rolling operational window centered around today so both recent
  // historical stays and immediate new demo bookings reflect in occupancyRate
  const todayUtc = getTodayUtc();
  const windowStart = new Date(todayUtc.getTime() - 15 * DAY_MS);
  const windowEnd = new Date(todayUtc.getTime() + 15 * DAY_MS);
  let occupiedRoomNightsInWindow = 0;

  for (const booking of bookings) {
    const amount = Number(booking.totalPrice) || 0;
    const nights =
      Number(booking.nights) ||
      Math.max(
        1,
        Math.round(
          (new Date(booking.checkOutDate).getTime() -
            new Date(booking.checkInDate).getTime()) /
            DAY_MS
        )
      );

    if (booking.status === "cancelled") {
      cancelledBookings += 1;
      continue;
    }

    activeBookings += 1;
    totalBookedNights += nights;
    totalGrossActiveRevenue += amount;

    if (booking.isPaid) {
      collectedRevenue += amount;
    } else {
      pendingRevenue += amount;
    }

    // Monthly trend (by booking creation date so newly created bookings update current month immediately)
    const refDate = new Date(booking.createdAt || booking.checkInDate);
    const monthKey = `${refDate.getUTCFullYear()}-${String(
      refDate.getUTCMonth() + 1
    ).padStart(2, "0")}`;
    const bucket = monthlyMap.get(monthKey);
    if (bucket) {
      bucket.bookings += 1;
      if (booking.isPaid) {
        bucket.collected = Number((bucket.collected + amount).toFixed(2));
      } else {
        bucket.pending = Number((bucket.pending + amount).toFixed(2));
      }
      bucket.revenue = Number((bucket.collected + bucket.pending).toFixed(2));
    }

    // Room-type breakdown
    const roomType = booking.room?.roomType || "Standard Room";
    const rtEntry = roomTypeMap.get(roomType) || {
      roomType,
      collectedRevenue: 0,
      pendingRevenue: 0,
      totalRevenue: 0,
      bookings: 0,
    };
    rtEntry.bookings += 1;
    if (booking.isPaid) {
      rtEntry.collectedRevenue = Number(
        (rtEntry.collectedRevenue + amount).toFixed(2)
      );
    } else {
      rtEntry.pendingRevenue = Number(
        (rtEntry.pendingRevenue + amount).toFixed(2)
      );
    }
    rtEntry.totalRevenue = Number(
      (rtEntry.collectedRevenue + rtEntry.pendingRevenue).toFixed(2)
    );
    roomTypeMap.set(roomType, rtEntry);

    // 30-day window overlap for occupancy rate
    const bStart = new Date(booking.checkInDate).getTime();
    const bEnd = new Date(booking.checkOutDate).getTime();
    const overlapStart = Math.max(bStart, windowStart.getTime());
    const overlapEnd = Math.min(bEnd, windowEnd.getTime());
    if (overlapEnd > overlapStart) {
      occupiedRoomNightsInWindow += Math.round(
        (overlapEnd - overlapStart) / DAY_MS
      );
    }
  }

  collectedRevenue = Number(collectedRevenue.toFixed(2));
  pendingRevenue = Number(pendingRevenue.toFixed(2));

  const activeRoomCount = rooms.filter((r) => r.isAvailable).length || rooms.length;
  const totalCapacityRoomNights = activeRoomCount * 30;
  const occupancyRate =
    totalCapacityRoomNights > 0
      ? Number(
          Math.min(
            100,
            (occupiedRoomNightsInWindow / totalCapacityRoomNights) * 100
          ).toFixed(1)
        )
      : 0;

  const adr =
    totalBookedNights > 0
      ? Number((totalGrossActiveRevenue / totalBookedNights).toFixed(2))
      : 0;

  const revpar = Number(((adr * occupancyRate) / 100).toFixed(2));

  const revenueByRoomType = Array.from(roomTypeMap.values()).sort(
    (a, b) => b.totalRevenue - a.totalRevenue
  );

  return {
    hotels,
    dashboardData: {
      totalBookings: bookings.length,
      activeBookings,
      cancelledBookings,
      collectedRevenue,
      pendingRevenue,
      totalRevenue: collectedRevenue,
      occupancyRate,
      adr,
      revpar,
      totalRooms: rooms.length,
      monthlyRevenue,
      revenueByRoomType,
      bookings,
    },
  };
};

export const getHotelBookings = async (req, res) => {
  try {
    const { hotels, dashboardData } = await computeOwnerDashboardAnalytics(
      req.user
    );

    return res.status(200).json({
      success: true,
      hotels: hotels.map((h) => ({ _id: h._id, name: h.name, city: h.city })),
      dashboardData,
    });
  } catch (error) {
    console.error("Get hotel bookings error:", error.message);
    return res
      .status(500)
      .json({ success: false, message: "Failed to fetch hotel bookings" });
  }
};
