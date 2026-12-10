import mongoose from "mongoose";

let listenersAttached = false;

const attachConnectionListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on("connected", () => {
    console.log("MongoDB connected");
  });

  mongoose.connection.on("error", (err) => {
    console.error("MongoDB connection error:", err.message);
  });

  mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected");
  });
};

const connectDB = async () => {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error("MONGODB_URI is not configured in environment variables");
  }

  attachConnectionListeners();

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    maxPoolSize: 10,
  });

  return mongoose.connection;
};

export const pingDB = async () => {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return { connected: false, readyState: mongoose.connection.readyState };
  }

  const start = Date.now();
  await mongoose.connection.db.admin().ping();
  return {
    connected: true,
    readyState: mongoose.connection.readyState,
    latencyMs: Date.now() - start,
  };
};

export default connectDB;
