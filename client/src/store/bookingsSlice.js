import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import apiClient, { extractErrorMessage } from "../api/client";

export const fetchUserBookings = createAsyncThunk(
  "bookings/fetchUserBookings",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.get("/api/bookings/user");
      if (!data.success) {
        return rejectWithValue(data.message || "Failed to load bookings");
      }
      return data.bookings || [];
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Unable to fetch your bookings")
      );
    }
  }
);

export const createBooking = createAsyncThunk(
  "bookings/createBooking",
  async (
    { roomId, checkInDate, checkOutDate, guests, paymentMethod = "Pay at Hotel" },
    { rejectWithValue }
  ) => {
    try {
      const { data } = await apiClient.post("/api/bookings/book", {
        roomId,
        room: roomId,
        checkInDate,
        checkOutDate,
        guests: Number(guests),
        paymentMethod,
      });
      if (!data.success) {
        return rejectWithValue(data.message || "Booking failed");
      }
      return data;
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Unable to create booking")
      );
    }
  }
);

export const payBooking = createAsyncThunk(
  "bookings/payBooking",
  async (bookingId, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.post(`/api/bookings/${bookingId}/pay`);
      if (!data.success) {
        return rejectWithValue(data.message || "Payment failed");
      }
      return data.booking;
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Payment processing failed")
      );
    }
  }
);

export const cancelBooking = createAsyncThunk(
  "bookings/cancelBooking",
  async (bookingId, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.patch(
        `/api/bookings/${bookingId}/cancel`
      );
      if (!data.success) {
        return rejectWithValue(data.message || "Cancellation failed");
      }
      return data.booking;
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Unable to cancel booking")
      );
    }
  }
);

const initialState = {
  userBookings: [],
  loading: false,
  actionLoadingId: null,
  error: null,
};

const bookingsSlice = createSlice({
  name: "bookings",
  initialState,
  reducers: {
    clearUserBookings(state) {
      state.userBookings = [];
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUserBookings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUserBookings.fulfilled, (state, action) => {
        state.loading = false;
        state.userBookings = action.payload;
      })
      .addCase(fetchUserBookings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to load bookings";
      })
      .addCase(createBooking.pending, (state) => {
        state.actionLoadingId = "creating";
        state.error = null;
      })
      .addCase(createBooking.fulfilled, (state, action) => {
        state.actionLoadingId = null;
        if (action.payload?.booking) {
          state.userBookings = [
            action.payload.booking,
            ...state.userBookings.filter(
              (b) => b._id !== action.payload.booking._id
            ),
          ];
        }
      })
      .addCase(createBooking.rejected, (state, action) => {
        state.actionLoadingId = null;
        state.error = action.payload || "Failed to create booking";
      })
      .addCase(payBooking.pending, (state, action) => {
        state.actionLoadingId = action.meta.arg;
      })
      .addCase(payBooking.fulfilled, (state, action) => {
        state.actionLoadingId = null;
        const updated = action.payload;
        if (!updated) return;
        const idx = state.userBookings.findIndex((b) => b._id === updated._id);
        if (idx >= 0) {
          state.userBookings[idx] = updated;
        } else {
          state.userBookings.unshift(updated);
        }
      })
      .addCase(payBooking.rejected, (state) => {
        state.actionLoadingId = null;
      })
      .addCase(cancelBooking.pending, (state, action) => {
        state.actionLoadingId = action.meta.arg;
      })
      .addCase(cancelBooking.fulfilled, (state, action) => {
        state.actionLoadingId = null;
        const updated = action.payload;
        if (!updated) return;
        const idx = state.userBookings.findIndex((b) => b._id === updated._id);
        if (idx >= 0) {
          state.userBookings[idx] = updated;
        }
      })
      .addCase(cancelBooking.rejected, (state) => {
        state.actionLoadingId = null;
      });
  },
});

export const { clearUserBookings } = bookingsSlice.actions;
export default bookingsSlice.reducer;
