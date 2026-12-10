import Booking from "../models/Booking.js";
import Hotel from "../models/Hotel.js";

export const TAX_RATE = 0.12;
const DAY_MS = 1000 * 60 * 60 * 24;

export const getTodayUtc = () => {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
};

export const parseUtcDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return new Date(
      Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate())
    );
  }

  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  const isoDateMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoDateMatch) {
    const year = Number(isoDateMatch[1]);
    const month = Number(isoDateMatch[2]) - 1;
    const day = Number(isoDateMatch[3]);
    const parsed = new Date(Date.UTC(year, month, day));
    if (
      parsed.getUTCFullYear() === year &&
      parsed.getUTCMonth() === month &&
      parsed.getUTCDate() === day
    ) {
      return parsed;
    }
    return null;
  }

  const fallback = new Date(trimmed);
  if (Number.isNaN(fallback.getTime())) return null;
  return new Date(
    Date.UTC(
      fallback.getUTCFullYear(),
      fallback.getUTCMonth(),
      fallback.getUTCDate()
    )
  );
};

export const validateDateRange = (
  checkInInput,
  checkOutInput,
  { allowPast = false } = {}
) => {
  const checkIn = parseUtcDate(checkInInput);
  const checkOut = parseUtcDate(checkOutInput);

  if (!checkIn || !checkOut) {
    return {
      valid: false,
      status: 400,
      message: "Valid check-in and check-out dates are required (YYYY-MM-DD)",
    };
  }

  if (!allowPast && checkIn < getTodayUtc()) {
    return {
      valid: false,
      status: 400,
      message: "Check-in date cannot be in the past",
    };
  }

  if (checkOut <= checkIn) {
    return {
      valid: false,
      status: 400,
      message: "Check-out date must be after check-in date",
    };
  }

  const nights = Math.round((checkOut.getTime() - checkIn.getTime()) / DAY_MS);
  if (nights < 1 || nights > 60) {
    return {
      valid: false,
      status: 400,
      message: "Stay duration must be between 1 and 60 nights",
    };
  }

  return { valid: true, checkIn, checkOut, nights };
};

export const buildDemoScopeFilter = (demoSessionId = null) => {
  if (demoSessionId) {
    return {
      $or: [
        { demoSessionId: null },
        { demoSessionId: { $exists: false } },
        { demoSessionId },
      ],
    };
  }

  return {
    $or: [{ demoSessionId: null }, { demoSessionId: { $exists: false } }],
  };
};

export const getConflictingRoomIds = async ({
  roomIds = null,
  checkIn,
  checkOut,
  demoSessionId = null,
}) => {
  const query = {
    status: { $ne: "cancelled" },
    checkInDate: { $lt: checkOut },
    checkOutDate: { $gt: checkIn },
    ...buildDemoScopeFilter(demoSessionId),
  };

  if (Array.isArray(roomIds) && roomIds.length > 0) {
    query.room = { $in: roomIds.map(String) };
  }

  const conflicting = await Booking.distinct("room", query);
  return new Set(conflicting.map(String));
};

export const isRoomAvailableForRange = async ({
  roomId,
  checkIn,
  checkOut,
  demoSessionId = null,
}) => {
  const existing = await Booking.findOne({
    room: String(roomId),
    status: { $ne: "cancelled" },
    checkInDate: { $lt: checkOut },
    checkOutDate: { $gt: checkIn },
    ...buildDemoScopeFilter(demoSessionId),
  })
    .select("_id")
    .lean();

  return !existing;
};

export const calculateStayPricing = (pricePerNight, nights) => {
  const nightly = Number(pricePerNight) || 0;
  const subtotal = Number((nightly * nights).toFixed(2));
  const taxAmount = Number((subtotal * TAX_RATE).toFixed(2));
  const totalPrice = Number((subtotal + taxAmount).toFixed(2));

  return {
    nights,
    pricePerNight: nightly,
    subtotal,
    taxRate: TAX_RATE,
    taxAmount,
    totalPrice,
  };
};

export const resolveOwnerHotels = async (user) => {
  if (!user) return [];
  if (user.isDemo && user.role === "hotelOwner") {
    return Hotel.find({ isDemoShowcase: true }).sort({ createdAt: 1 });
  }
  return Hotel.find({ owner: String(user._id) }).sort({ createdAt: 1 });
};
