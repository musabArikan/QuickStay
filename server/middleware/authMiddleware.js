import jwt from "jsonwebtoken";
import { clerkClient } from "@clerk/express";
import User from "../models/User.js";

const DEMO_TOKEN_EXPIRY = "24h";
let warnedFallbackSecret = false;

export const getDemoJwtSecret = () => {
  const secret = process.env.DEMO_JWT_SECRET?.trim();
  if (secret) return secret;

  if (!warnedFallbackSecret) {
    warnedFallbackSecret = true;
    console.warn(
      "DEMO_JWT_SECRET is not set; falling back to derived runtime secret."
    );
  }
  return process.env.CLERK_SECRET_KEY?.trim() || "stayai-local-demo-secret-key";
};

export const signDemoToken = (user) => {
  return jwt.sign(
    {
      type: "demo",
      sub: user._id,
      demoSessionId: user.demoSessionId,
      role: user.role,
    },
    getDemoJwtSecret(),
    { expiresIn: DEMO_TOKEN_EXPIRY }
  );
};

export const extractAuthToken = (req) => {
  const demoHeader = req.headers["x-demo-token"];
  if (typeof demoHeader === "string" && demoHeader.trim()) {
    return { token: demoHeader.trim(), explicitDemo: true };
  }

  const authHeader = req.headers.authorization;
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token && token !== "null" && token !== "undefined") {
      return { token, explicitDemo: false };
    }
  }

  return { token: null, explicitDemo: false };
};

const resolveDemoUserFromToken = async (token) => {
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, getDemoJwtSecret());
    if (decoded?.type !== "demo" || !decoded?.sub || !decoded?.demoSessionId) {
      return null;
    }

    const user = await User.findById(decoded.sub);
    if (!user || !user.isDemo || user.demoSessionId !== decoded.demoSessionId) {
      return { expired: true };
    }

    return { user };
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return { expired: true };
    }
    return null;
  }
};

const syncClerkUser = async (userId) => {
  let user = await User.findById(userId);
  if (user) return user;

  let email = `${userId}@clerk.local`;
  let username = "StayAI Guest";
  let image = "";

  try {
    const clerkUser = await clerkClient.users.getUser(userId);
    const primaryEmail =
      clerkUser.emailAddresses?.find(
        (e) => e.id === clerkUser.primaryEmailAddressId
      )?.emailAddress || clerkUser.emailAddresses?.[0]?.emailAddress;

    if (primaryEmail) email = primaryEmail;

    const fullName = [clerkUser.firstName, clerkUser.lastName]
      .filter(Boolean)
      .join(" ")
      .trim();
    username =
      fullName || clerkUser.username || email.split("@")[0] || "StayAI Guest";
    image = clerkUser.imageUrl || "";
  } catch (err) {
    console.warn("Clerk lazy-sync fetch fallback:", err.message);
  }

  user = await User.findByIdAndUpdate(
    userId,
    {
      $setOnInsert: {
        _id: userId,
        email,
        username,
        image,
        role: "user",
        recentSearchedCities: [],
        favorites: [],
        isDemo: false,
        demoSessionId: null,
      },
    },
    { upsert: true, new: true }
  );

  return user;
};

export const optionalAuth = async (req, res, next) => {
  try {
    req.user = null;
    req.isDemo = false;
    req.demoSessionId = null;

    const { token } = extractAuthToken(req);
    if (token) {
      const demoResult = await resolveDemoUserFromToken(token);
      if (demoResult?.user) {
        req.user = demoResult.user;
        req.isDemo = true;
        req.demoSessionId = demoResult.user.demoSessionId;
        return next();
      }
    }

    if (typeof req.auth === "function") {
      try {
        const authData = await req.auth();
        if (authData?.userId) {
          const user = await syncClerkUser(authData.userId);
          if (user) {
            req.user = user;
            req.isDemo = Boolean(user.isDemo);
            req.demoSessionId = user.demoSessionId || null;
          }
        }
      } catch {
        // Ignore Clerk auth errors on optional public endpoints
      }
    }

    return next();
  } catch {
    return next();
  }
};

export const protect = async (req, res, next) => {
  try {
    const { token, explicitDemo } = extractAuthToken(req);

    if (token) {
      const demoResult = await resolveDemoUserFromToken(token);
      if (demoResult?.user) {
        req.user = demoResult.user;
        req.isDemo = true;
        req.demoSessionId = demoResult.user.demoSessionId;
        return next();
      }
      if (demoResult?.expired || explicitDemo) {
        return res.status(401).json({
          success: false,
          message: "Demo session expired or invalid. Please restart Demo Mode.",
        });
      }
    }

    let userId = null;
    if (typeof req.auth === "function") {
      try {
        const authData = await req.auth();
        userId = authData?.userId || null;
      } catch {
        userId = null;
      }
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const user = await syncClerkUser(userId);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account could not be resolved",
      });
    }

    req.user = user;
    req.isDemo = Boolean(user.isDemo);
    req.demoSessionId = user.demoSessionId || null;
    return next();
  } catch (error) {
    console.error("Auth middleware error:", error.message);
    return res.status(401).json({
      success: false,
      message: "Authentication failed",
    });
  }
};

export const requireHotelOwner = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  if (req.user.role !== "hotelOwner") {
    return res.status(403).json({
      success: false,
      message: "Hotel owner access required",
    });
  }

  return next();
};
