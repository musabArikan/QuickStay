import Room from "../models/Room.js";

export const getUserData = async (req, res) => {
  try {
    const user = req.user;
    return res.status(200).json({
      success: true,
      role: user.role,
      recentSearchedCities: user.recentSearchedCities || [],
      favorites: user.favorites || [],
      isDemo: Boolean(user.isDemo),
      demoSessionId: user.demoSessionId || null,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        image: user.image,
        role: user.role,
        isDemo: Boolean(user.isDemo),
        demoSessionId: user.demoSessionId || null,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const storeRecentSearchedCities = async (req, res) => {
  try {
    const rawCity =
      req.body?.recentSearchedCity ?? req.body?.recentSearchedCities;
    const city = typeof rawCity === "string" ? rawCity.trim() : "";

    if (!city || city.length > 60) {
      return res.status(400).json({
        success: false,
        message: "A valid city name is required",
      });
    }

    const user = req.user;
    const existing = Array.isArray(user.recentSearchedCities)
      ? user.recentSearchedCities
      : [];

    const deduplicated = existing.filter(
      (item) => item.toLowerCase() !== city.toLowerCase()
    );
    const updated = [city, ...deduplicated].slice(0, 3);

    user.recentSearchedCities = updated;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Recent searched city saved",
      recentSearchedCities: updated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const toggleFavoriteRoom = async (req, res) => {
  try {
    const roomId =
      typeof req.body?.roomId === "string" ? req.body.roomId.trim() : "";
    if (!roomId) {
      return res.status(400).json({
        success: false,
        message: "roomId is required",
      });
    }

    const roomExists = await Room.exists({ _id: roomId });
    if (!roomExists) {
      return res.status(404).json({
        success: false,
        message: "Room not found",
      });
    }

    const user = req.user;
    const current = Array.isArray(user.favorites) ? user.favorites : [];
    const existsIndex = current.indexOf(roomId);
    let isFavorite;

    if (existsIndex >= 0) {
      current.splice(existsIndex, 1);
      isFavorite = false;
    } else {
      current.unshift(roomId);
      isFavorite = true;
    }

    user.favorites = current;
    await user.save();

    return res.status(200).json({
      success: true,
      isFavorite,
      favorites: user.favorites,
      message: isFavorite ? "Added to favorites" : "Removed from favorites",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getFavoriteRooms = async (req, res) => {
  try {
    const favoriteIds = Array.isArray(req.user.favorites)
      ? req.user.favorites
      : [];

    if (favoriteIds.length === 0) {
      return res.status(200).json({
        success: true,
        favorites: [],
        rooms: [],
      });
    }

    const rooms = await Room.find({ _id: { $in: favoriteIds } })
      .populate({
        path: "hotel",
        populate: {
          path: "owner",
          select: "username image",
        },
      })
      .lean();

    const orderMap = new Map(favoriteIds.map((id, idx) => [String(id), idx]));
    rooms.sort(
      (a, b) =>
        (orderMap.get(String(a._id)) ?? 999) -
        (orderMap.get(String(b._id)) ?? 999)
    );

    return res.status(200).json({
      success: true,
      favorites: favoriteIds,
      rooms,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
