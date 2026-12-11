import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import apiClient, { extractErrorMessage } from "../api/client";
import { fetchRooms } from "./roomsSlice";

export const fetchOwnerDashboard = createAsyncThunk(
  "owner/fetchOwnerDashboard",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.get("/api/bookings/hotel");
      if (!data.success) {
        return rejectWithValue(data.message || "Failed to load dashboard");
      }
      return data;
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Unable to fetch owner analytics")
      );
    }
  }
);

export const fetchOwnerRooms = createAsyncThunk(
  "owner/fetchOwnerRooms",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.get("/api/rooms/owner");
      if (!data.success) {
        return rejectWithValue(data.message || "Failed to load rooms");
      }
      return data;
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Unable to fetch listed rooms")
      );
    }
  }
);

export const toggleOwnerRoomAvailability = createAsyncThunk(
  "owner/toggleOwnerRoomAvailability",
  async (roomId, { dispatch, rejectWithValue }) => {
    try {
      const { data } = await apiClient.post("/api/rooms/toggle-availability", {
        roomId,
      });
      if (!data.success) {
        return rejectWithValue(data.message || "Failed to update availability");
      }
      dispatch(fetchRooms({}));
      return { roomId, isAvailable: data.isAvailable, room: data.room };
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Unable to toggle room availability")
      );
    }
  }
);

export const createOwnerRoom = createAsyncThunk(
  "owner/createOwnerRoom",
  async (formData, { dispatch, rejectWithValue }) => {
    try {
      const { data } = await apiClient.post("/api/rooms", formData);
      if (!data.success) {
        return rejectWithValue(data.message || "Failed to create room");
      }
      dispatch(fetchRooms({}));
      return data.room;
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Unable to create room")
      );
    }
  }
);

export const updateOwnerRoom = createAsyncThunk(
  "owner/updateOwnerRoom",
  async ({ roomId, formData }, { dispatch, rejectWithValue }) => {
    try {
      const { data } = await apiClient.put(`/api/rooms/${roomId}`, formData);
      if (!data.success) {
        return rejectWithValue(data.message || "Failed to update room");
      }
      dispatch(fetchRooms({}));
      return data.room;
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Unable to update room")
      );
    }
  }
);

export const deleteOwnerRoom = createAsyncThunk(
  "owner/deleteOwnerRoom",
  async (roomId, { dispatch, rejectWithValue }) => {
    try {
      const { data } = await apiClient.delete(`/api/rooms/${roomId}`);
      if (!data.success) {
        return rejectWithValue(data.message || "Failed to delete room");
      }
      dispatch(fetchRooms({}));
      return roomId;
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Unable to delete room")
      );
    }
  }
);

export const updateBookingStatus = createAsyncThunk(
  "owner/updateBookingStatus",
  async ({ bookingId, status, isPaid }, { dispatch, rejectWithValue }) => {
    try {
      const payload = {};
      if (status !== undefined) payload.status = status;
      if (typeof isPaid === "boolean") payload.isPaid = isPaid;

      const { data } = await apiClient.patch(
        `/api/bookings/${bookingId}/status`,
        payload
      );
      if (!data.success) {
        return rejectWithValue(
          data.message || "Failed to update booking status"
        );
      }
      await dispatch(fetchOwnerDashboard());
      return data.booking;
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Unable to update booking status")
      );
    }
  }
);

export const fetchOwnerHotel = createAsyncThunk(
  "owner/fetchOwnerHotel",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.get("/api/hotels/me");
      if (!data.success) {
        return rejectWithValue(data.message || "Failed to fetch hotel profile");
      }
      return data;
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Unable to load hotel profile")
      );
    }
  }
);

export const updateOwnerHotel = createAsyncThunk(
  "owner/updateOwnerHotel",
  async (payload, { dispatch, rejectWithValue }) => {
    try {
      const { data } = await apiClient.put("/api/hotels/me", payload);
      if (!data.success) {
        return rejectWithValue(data.message || "Failed to update hotel profile");
      }
      dispatch(fetchRooms({}));
      return data.hotel;
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Unable to save hotel profile")
      );
    }
  }
);

export const fetchOwnerAiInsights = createAsyncThunk(
  "owner/fetchOwnerAiInsights",
  async (language = "en", { rejectWithValue }) => {
    try {
      const { data } = await apiClient.post("/api/ai/owner-insights", {
        language,
      });
      if (!data.success) {
        return rejectWithValue(data.message || "Failed to generate insights");
      }
      return data;
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Unable to generate revenue briefing")
      );
    }
  }
);

export const generateRoomListing = createAsyncThunk(
  "owner/generateRoomListing",
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.post("/api/ai/generate-listing", payload);
      if (!data.success) {
        return rejectWithValue(data.message || "Failed to generate copy");
      }
      return data;
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Unable to generate listing copy")
      );
    }
  }
);

const initialState = {
  dashboard: {
    collectedRevenue: 0,
    pendingRevenue: 0,
    totalRevenue: 0,
    totalBookings: 0,
    activeBookings: 0,
    cancelledBookings: 0,
    occupancyRate: 0,
    adr: 0,
    revpar: 0,
    totalRooms: 0,
    monthlyRevenue: [],
    revenueByRoomType: [],
    bookings: [],
  },
  ownerHotels: [],
  ownerRooms: [],
  hotelProfile: null,
  aiInsights: null,
  loading: false,
  roomsLoading: false,
  hotelLoading: false,
  actionLoadingId: null,
  insightsLoading: false,
  listingGenLoading: false,
  error: null,
};

const ownerSlice = createSlice({
  name: "owner",
  initialState,
  reducers: {
    clearOwnerAiInsights(state) {
      state.aiInsights = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOwnerDashboard.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOwnerDashboard.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload?.dashboardData) {
          state.dashboard = {
            ...state.dashboard,
            ...action.payload.dashboardData,
          };
        }
        if (Array.isArray(action.payload?.hotels)) {
          state.ownerHotels = action.payload.hotels;
        }
      })
      .addCase(fetchOwnerDashboard.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch owner dashboard";
      })
      .addCase(fetchOwnerRooms.pending, (state) => {
        state.roomsLoading = true;
        state.error = null;
      })
      .addCase(fetchOwnerRooms.fulfilled, (state, action) => {
        state.roomsLoading = false;
        state.ownerRooms = action.payload?.rooms || [];
        if (Array.isArray(action.payload?.hotels)) {
          state.ownerHotels = action.payload.hotels;
        }
      })
      .addCase(fetchOwnerRooms.rejected, (state, action) => {
        state.roomsLoading = false;
        state.error = action.payload || "Failed to load owner rooms";
      })
      .addCase(toggleOwnerRoomAvailability.pending, (state, action) => {
        state.actionLoadingId = action.meta.arg;
      })
      .addCase(toggleOwnerRoomAvailability.fulfilled, (state, action) => {
        state.actionLoadingId = null;
        const { roomId, isAvailable } = action.payload;
        const target = state.ownerRooms.find((r) => r._id === roomId);
        if (target) {
          target.isAvailable = isAvailable;
        }
      })
      .addCase(toggleOwnerRoomAvailability.rejected, (state) => {
        state.actionLoadingId = null;
      })
      .addCase(createOwnerRoom.pending, (state) => {
        state.actionLoadingId = "create-room";
      })
      .addCase(createOwnerRoom.fulfilled, (state, action) => {
        state.actionLoadingId = null;
        if (action.payload) {
          state.ownerRooms = [action.payload, ...state.ownerRooms];
        }
      })
      .addCase(createOwnerRoom.rejected, (state) => {
        state.actionLoadingId = null;
      })
      .addCase(updateOwnerRoom.pending, (state, action) => {
        state.actionLoadingId = action.meta.arg.roomId;
      })
      .addCase(updateOwnerRoom.fulfilled, (state, action) => {
        state.actionLoadingId = null;
        const updated = action.payload;
        if (!updated) return;
        const idx = state.ownerRooms.findIndex((r) => r._id === updated._id);
        if (idx >= 0) {
          state.ownerRooms[idx] = updated;
        }
      })
      .addCase(updateOwnerRoom.rejected, (state) => {
        state.actionLoadingId = null;
      })
      .addCase(deleteOwnerRoom.pending, (state, action) => {
        state.actionLoadingId = action.meta.arg;
      })
      .addCase(deleteOwnerRoom.fulfilled, (state, action) => {
        state.actionLoadingId = null;
        state.ownerRooms = state.ownerRooms.filter(
          (r) => r._id !== action.payload
        );
      })
      .addCase(deleteOwnerRoom.rejected, (state) => {
        state.actionLoadingId = null;
      })
      .addCase(updateBookingStatus.pending, (state, action) => {
        state.actionLoadingId = action.meta.arg.bookingId;
      })
      .addCase(updateBookingStatus.fulfilled, (state) => {
        state.actionLoadingId = null;
      })
      .addCase(updateBookingStatus.rejected, (state) => {
        state.actionLoadingId = null;
      })
      .addCase(fetchOwnerHotel.pending, (state) => {
        state.hotelLoading = true;
      })
      .addCase(fetchOwnerHotel.fulfilled, (state, action) => {
        state.hotelLoading = false;
        state.hotelProfile = action.payload?.hotel || null;
        if (Array.isArray(action.payload?.hotels)) {
          state.ownerHotels = action.payload.hotels;
        }
      })
      .addCase(fetchOwnerHotel.rejected, (state, action) => {
        state.hotelLoading = false;
        state.error = action.payload || "Failed to fetch hotel profile";
      })
      .addCase(updateOwnerHotel.pending, (state) => {
        state.actionLoadingId = "update-hotel";
      })
      .addCase(updateOwnerHotel.fulfilled, (state, action) => {
        state.actionLoadingId = null;
        const updated = action.payload;
        if (!updated) return;
        state.hotelProfile = updated;
        const idx = state.ownerHotels.findIndex((h) => h._id === updated._id);
        if (idx >= 0) {
          state.ownerHotels[idx] = updated;
        }
      })
      .addCase(updateOwnerHotel.rejected, (state) => {
        state.actionLoadingId = null;
      })
      .addCase(fetchOwnerAiInsights.pending, (state) => {
        state.insightsLoading = true;
      })
      .addCase(fetchOwnerAiInsights.fulfilled, (state, action) => {
        state.insightsLoading = false;
        state.aiInsights = action.payload;
      })
      .addCase(fetchOwnerAiInsights.rejected, (state) => {
        state.insightsLoading = false;
      })
      .addCase(generateRoomListing.pending, (state) => {
        state.listingGenLoading = true;
      })
      .addCase(generateRoomListing.fulfilled, (state) => {
        state.listingGenLoading = false;
      })
      .addCase(generateRoomListing.rejected, (state) => {
        state.listingGenLoading = false;
      });
  },
});

export const { clearOwnerAiInsights } = ownerSlice.actions;
export default ownerSlice.reducer;
