import express from "express";
import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import {
  optionalAuth,
  protect,
  requireHotelOwner,
} from "../middleware/authMiddleware.js";
import {
  generateOwnerInsights,
  generateRoomListingCopy,
  runConciergeSearch,
} from "../services/aiService.js";

const aiRouter = express.Router();

const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 15,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req) =>
    req.user?._id || req.demoSessionId || ipKeyGenerator(req.ip || "127.0.0.1"),
  message: {
    success: false,
    message: "AI rate limit reached. Please wait a minute before trying again.",
  },
});

aiRouter.post("/concierge", optionalAuth, aiLimiter, async (req, res, next) => {
  try {
    const result = await runConciergeSearch({
      query: req.body?.query,
      demoSessionId: req.demoSessionId || null,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
});

aiRouter.post(
  "/owner-insights",
  protect,
  requireHotelOwner,
  aiLimiter,
  async (req, res, next) => {
    try {
      const result = await generateOwnerInsights({
        user: req.user,
        language: req.body?.language,
      });
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
);

aiRouter.post(
  "/generate-listing",
  protect,
  requireHotelOwner,
  aiLimiter,
  async (req, res, next) => {
    try {
      const result = await generateRoomListingCopy({
        roomType: req.body?.roomType,
        city: req.body?.city,
        hotelName: req.body?.hotelName,
        viewType: req.body?.viewType,
        pricePerNight: req.body?.pricePerNight,
        maxGuests: req.body?.maxGuests,
        sizeSqm: req.body?.sizeSqm,
        amenities: req.body?.amenities,
        language: req.body?.language,
      });
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
);

export default aiRouter;
