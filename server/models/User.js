import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    username: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    image: { type: String, default: "" },
    role: { type: String, enum: ["user", "hotelOwner"], default: "user" },
    recentSearchedCities: { type: [String], default: [] },
    isDemo: { type: Boolean, default: false, index: true },
    demoSessionId: { type: String, default: null, index: true },
    favorites: { type: [String], default: [] },
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

userSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const User = mongoose.model("User", userSchema);

export default User;
