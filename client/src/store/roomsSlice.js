import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import apiClient, { extractErrorMessage } from "../api/client";

export const DEFAULT_FILTERS = {
  destination: "",
  checkIn: "",
  checkOut: "",
  guests: "",
  minPrice: "",
  maxPrice: "",
  roomTypes: [],
  amenities: [],
  viewType: "",
  sort: "",
  page: 1,
  limit: 24,
};

export const fetchRooms = createAsyncThunk(
  "rooms/fetchRooms",
  async (overrideFilters = {}, { getState, rejectWithValue }) => {
    try {
      const currentFilters = getState().rooms.filters;
      const merged = { ...currentFilters, ...overrideFilters };

      const params = {};
      if (merged.destination?.trim()) params.destination = merged.destination.trim();
      if (merged.checkIn && merged.checkOut) {
        params.checkIn = merged.checkIn;
        params.checkOut = merged.checkOut;
      }
      if (merged.guests) params.guests = merged.guests;
      if (merged.minPrice !== "" && merged.minPrice !== null) {
        params.minPrice = merged.minPrice;
      }
      if (merged.maxPrice !== "" && merged.maxPrice !== null) {
        params.maxPrice = merged.maxPrice;
      }
      if (Array.isArray(merged.roomTypes) && merged.roomTypes.length > 0) {
        params.roomTypes = merged.roomTypes.join(",");
      }
      if (Array.isArray(merged.amenities) && merged.amenities.length > 0) {
        params.amenities = merged.amenities.join(",");
      }
      if (merged.viewType) params.viewType = merged.viewType;
      if (merged.sort) params.sort = merged.sort;
      if (merged.page) params.page = merged.page;
      if (merged.limit) params.limit = merged.limit;

      const { data } = await apiClient.get("/api/rooms", { params });
      if (!data.success) {
        return rejectWithValue(data.message || "Failed to fetch rooms");
      }
      return data;
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Unable to load available rooms")
      );
    }
  }
);

export const fetchRoomById = createAsyncThunk(
  "rooms/fetchRoomById",
  async (roomId, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.get(`/api/rooms/${roomId}`);
      if (!data.success) {
        return rejectWithValue(data.message || "Room not found");
      }
      return data;
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Unable to load room details")
      );
    }
  }
);

const initialState = {
  items: [],
  showcaseItems: [],
  cities: ["Istanbul", "Antalya", "Bodrum", "Paris", "Rome", "Barcelona"],
  pagination: {
    total: 0,
    page: 1,
    limit: 24,
    totalPages: 0,
    nights: null,
  },
  filters: { ...DEFAULT_FILTERS },
  selectedRoom: null,
  bookedRanges: [],
  detailLoading: false,
  detailError: null,
  loading: false,
  error: null,
  compareIds: [],
};

const roomsSlice = createSlice({
  name: "rooms",
  initialState,
  reducers: {
    setFilters(state, action) {
      state.filters = { ...state.filters, ...action.payload };
    },
    resetFilters(state) {
      state.filters = { ...DEFAULT_FILTERS };
    },
    toggleCompareRoom(state, action) {
      const id = String(action.payload);
      const exists = state.compareIds.includes(id);
      if (exists) {
        state.compareIds = state.compareIds.filter((item) => item !== id);
      } else if (state.compareIds.length < 3) {
        state.compareIds.push(id);
      }
    },
    clearCompareRooms(state) {
      state.compareIds = [];
    },
    clearSelectedRoom(state) {
      state.selectedRoom = null;
      state.bookedRanges = [];
      state.detailError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRooms.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRooms.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.rooms || [];
        if (state.showcaseItems.length === 0 && state.items.length > 0) {
          state.showcaseItems = state.items;
        }
        if (action.payload.meta) {
          state.pagination = {
            total: action.payload.meta.total ?? state.items.length,
            page: action.payload.meta.page ?? 1,
            limit: action.payload.meta.limit ?? 24,
            totalPages: action.payload.meta.totalPages ?? 1,
            nights: action.payload.meta.nights ?? null,
          };
          if (
            Array.isArray(action.payload.meta.cities) &&
            action.payload.meta.cities.length > 0
          ) {
            state.cities = action.payload.meta.cities;
          }
        }
      })
      .addCase(fetchRooms.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to load rooms";
      })
      .addCase(fetchRoomById.pending, (state) => {
        state.detailLoading = true;
        state.detailError = null;
      })
      .addCase(fetchRoomById.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.selectedRoom = action.payload.room || null;
        state.bookedRanges = action.payload.bookedRanges || [];
      })
      .addCase(fetchRoomById.rejected, (state, action) => {
        state.detailLoading = false;
        state.selectedRoom = null;
        state.bookedRanges = [];
        state.detailError = action.payload || "Room not found";
      });
  },
});

export const {
  setFilters,
  resetFilters,
  toggleCompareRoom,
  clearCompareRooms,
  clearSelectedRoom,
} = roomsSlice.actions;

export default roomsSlice.reducer;
