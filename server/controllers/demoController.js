import crypto from "crypto";
import User from "../models/User.js";
import { signDemoToken } from "../middleware/authMiddleware.js";

const DEMO_TTL_MS = 24 * 60 * 60 * 1000;
const DEMO_GUEST_AVATAR =
  "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80";
const DEMO_OWNER_AVATAR =
  "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=200&q=80";

const sanitizeDemoUser = (user) => ({
  _id: user._id,
  username: user.username,
  email: user.email,
  image: user.image,
  role: user.role,
  isDemo: Boolean(user.isDemo),
  demoSessionId: user.demoSessionId,
  recentSearchedCities: user.recentSearchedCities || [],
  favorites: user.favorites || [],
});

export const createOrResumeDemoSession = async (req, res) => {
  try {
    const requestedSessionId =
      typeof req.body?.demoSessionId === "string"
        ? req.body.demoSessionId.trim()
        : "";

    const isValidSessionId = /^[a-zA-Z0-9_-]{8,64}$/.test(requestedSessionId);
    const demoSessionId = isValidSessionId
      ? requestedSessionId
      : crypto.randomUUID();

    const userId = `demo_user_${demoSessionId}`;
    const shortId = demoSessionId.slice(0, 8).toLowerCase();
    const expiresAt = new Date(Date.now() + DEMO_TTL_MS);

    const user = await User.findByIdAndUpdate(
      userId,
      {
        $set: { expiresAt },
        $setOnInsert: {
          _id: userId,
          username: "Demo Traveler",
          email: `guest.${shortId}@stayai.demo`,
          image: DEMO_GUEST_AVATAR,
          role: "user",
          isDemo: true,
          demoSessionId,
          recentSearchedCities: ["Istanbul", "Paris"],
          favorites: [],
        },
      },
      { upsert: true, new: true }
    );

    const token = signDemoToken(user);

    return res.status(200).json({
      success: true,
      token,
      demoSessionId: user.demoSessionId,
      user: sanitizeDemoUser(user),
    });
  } catch (error) {
    console.error("Demo session error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to initialize demo session",
    });
  }
};

export const switchDemoRole = async (req, res) => {
  try {
    if (!req.user?.isDemo) {
      return res.status(403).json({
        success: false,
        message: "One-click role switching is only available in Demo Mode",
      });
    }

    const requestedRole = req.body?.role;
    let nextRole;
    if (requestedRole === "user" || requestedRole === "hotelOwner") {
      nextRole = requestedRole;
    } else {
      nextRole = req.user.role === "hotelOwner" ? "user" : "hotelOwner";
    }

    const expiresAt = new Date(Date.now() + DEMO_TTL_MS);

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          role: nextRole,
          username:
            nextRole === "hotelOwner" ? "Demo Hotel Owner" : "Demo Traveler",
          image:
            nextRole === "hotelOwner" ? DEMO_OWNER_AVATAR : DEMO_GUEST_AVATAR,
          expiresAt,
        },
      },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "Demo session not found",
      });
    }

    const token = signDemoToken(updatedUser);

    return res.status(200).json({
      success: true,
      message:
        nextRole === "hotelOwner"
          ? "Switched to Demo Hotel Owner"
          : "Switched to Demo Guest",
      token,
      demoSessionId: updatedUser.demoSessionId,
      user: sanitizeDemoUser(updatedUser),
    });
  } catch (error) {
    console.error("Switch demo role error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to switch demo role",
    });
  }
};
