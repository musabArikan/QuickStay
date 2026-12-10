import express from "express";
import "dotenv/config";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import multer from "multer";
import { clerkMiddleware } from "@clerk/express";
import connectDB, { pingDB } from "./configs/db.js";
import connectCloudinary from "./configs/cloudinary.js";
import clerkWebHooks from "./controllers/clerkWebHooks.js";
import userRouter from "./routes/userRoutes.js";
import hotelRouter from "./routes/hotelRoutes.js";
import roomRouter from "./routes/roomRoutes.js";
import bookingRouter from "./routes/bookingRoutes.js";
import demoRouter from "./routes/demoRoutes.js";
import aiRouter from "./routes/aiRoutes.js";

const DEFAULT_CORS_ORIGINS = [
  "http://localhost:5173",
  "http://localhost:5174",
  "https://quickstay-3nos.onrender.com",
];

const buildAllowedOrigins = () => {
  const fromEnv = (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  return new Set([...DEFAULT_CORS_ORIGINS, ...fromEnv]);
};

export const createApp = () => {
  const app = express();
  const allowedOrigins = buildAllowedOrigins();

  app.set("trust proxy", 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests without Origin header (curl, health checks, server-to-server)
        if (!origin || allowedOrigins.has(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin not allowed by CORS: ${origin}`));
      },
      credentials: true,
      allowedHeaders: ["Authorization", "Content-Type", "x-demo-token"],
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    })
  );

  // Clerk webhook MUST receive raw body BEFORE express.json() for Svix HMAC verification
  app.post(
    "/api/clerk",
    express.raw({ type: "application/json", limit: "2mb" }),
    clerkWebHooks
  );

  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true, limit: "2mb" }));

  // Attach Clerk middleware gracefully when keys exist
  if (process.env.CLERK_SECRET_KEY && process.env.CLERK_PUBLISHABLE_KEY) {
    app.use(clerkMiddleware());
  }

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many requests, please try again shortly.",
    },
  });
  app.use("/api", apiLimiter);

  const healthHandler = async (req, res) => {
    const checkDb = req.query.db === "1" || req.query.db === "true";
    try {
      const payload = {
        success: true,
        service: "StayAI API",
        status: "ok",
        timestamp: new Date().toISOString(),
        uptimeSec: Math.round(process.uptime()),
      };

      if (checkDb) {
        const db = await pingDB();
        payload.db = db;
        if (!db.connected) {
          return res.status(503).json({ ...payload, status: "degraded" });
        }
      }

      return res.status(200).json(payload);
    } catch (error) {
      return res.status(503).json({
        success: false,
        service: "StayAI API",
        status: "degraded",
        error: error.message,
      });
    }
  };

  app.get("/", (req, res) => {
    res.status(200).json({
      success: true,
      service: "StayAI Backend",
      status: "running",
      health: "/api/health",
    });
  });

  app.get("/health", healthHandler);
  app.get("/api/health", healthHandler);

  app.use("/api/demo", demoRouter);
  app.use("/api/user", userRouter);
  app.use("/api/hotels", hotelRouter);
  app.use("/api/rooms", roomRouter);
  app.use("/api/bookings", bookingRouter);
  app.use("/api/ai", aiRouter);

  // 404 JSON fallback
  app.use((req, res) => {
    res.status(404).json({
      success: false,
      message: `Route not found: ${req.method} ${req.originalUrl}`,
    });
  });

  // Centralized Express 5 global error handler
  app.use((err, req, res, _next) => {
    if (err instanceof multer.MulterError) {
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? "Each uploaded image must be 5 MB or smaller"
          : err.code === "LIMIT_FILE_COUNT"
            ? "Maximum 4 images can be uploaded at once"
            : err.message;
      return res.status(400).json({ success: false, message });
    }

    if (err?.message?.startsWith("Origin not allowed by CORS")) {
      return res.status(403).json({ success: false, message: err.message });
    }

    const statusCode = err.statusCode || err.status || 500;
    console.error("Unhandled server error:", err.message);
    return res.status(statusCode).json({
      success: false,
      message:
        statusCode >= 500
          ? "Internal server error"
          : err.message || "Request failed",
    });
  });

  return app;
};

const startServer = async () => {
  try {
    await connectDB();
    await connectCloudinary();

    const app = createApp();
    const PORT = Number(process.env.PORT) || 3000;
    app.listen(PORT, () => console.log(`StayAI API running on port ${PORT}`));
  } catch (err) {
    console.error("Server start error:", err.message);
    process.exit(1);
  }
};

startServer();
