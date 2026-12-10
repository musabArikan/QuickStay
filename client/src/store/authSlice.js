import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import apiClient, {
  clearStoredDemoToken,
  extractErrorMessage,
  getStoredDemoSessionId,
  getStoredDemoToken,
  MANUAL_LOGOUT_KEY,
  setStoredDemoAuth,
} from "../api/client";

export const initDemoSession = createAsyncThunk(
  "auth/initDemoSession",
  async (preferredSessionId, { rejectWithValue }) => {
    try {
      const demoSessionId =
        preferredSessionId || getStoredDemoSessionId() || undefined;
      const { data } = await apiClient.post("/api/demo/session", {
        demoSessionId,
      });
      if (!data.success) {
        return rejectWithValue(data.message || "Failed to start demo session");
      }
      setStoredDemoAuth(data.token, data.demoSessionId);
      try {
        localStorage.removeItem(MANUAL_LOGOUT_KEY);
      } catch {
        // ignore
      }
      return data;
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Unable to initialize Demo Mode")
      );
    }
  }
);

export const switchDemoRole = createAsyncThunk(
  "auth/switchDemoRole",
  async (targetRole, { rejectWithValue }) => {
    try {
      const payload = targetRole ? { role: targetRole } : {};
      const { data } = await apiClient.post("/api/demo/switch-role", payload);
      if (!data.success) {
        return rejectWithValue(data.message || "Failed to switch role");
      }
      setStoredDemoAuth(data.token, data.demoSessionId);
      return data;
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Unable to switch Demo role")
      );
    }
  }
);

export const fetchCurrentUser = createAsyncThunk(
  "auth/fetchCurrentUser",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.get("/api/user");
      if (!data.success) {
        return rejectWithValue(data.message || "Unable to fetch user profile");
      }
      return data;
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Unable to load profile")
      );
    }
  }
);

export const toggleFavorite = createAsyncThunk(
  "auth/toggleFavorite",
  async (roomId, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.post("/api/user/favorites/toggle", {
        roomId,
      });
      if (!data.success) {
        return rejectWithValue(data.message || "Failed to update favorites");
      }
      return data;
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Sign in or start Demo Mode to save favorites")
      );
    }
  }
);

export const saveRecentSearch = createAsyncThunk(
  "auth/saveRecentSearch",
  async (city, { rejectWithValue }) => {
    try {
      const cleaned = typeof city === "string" ? city.trim() : "";
      if (!cleaned) return { recentSearchedCities: null };
      const { data } = await apiClient.post("/api/user/store-recent-search", {
        recentSearchedCity: cleaned,
      });
      if (!data.success) {
        return rejectWithValue(data.message || "Failed to save search");
      }
      return data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Failed to save search"));
    }
  }
);

const initialState = {
  user: null,
  role: "user",
  isDemo: false,
  demoToken: getStoredDemoToken() || null,
  demoSessionId: getStoredDemoSessionId() || null,
  authLoading: true,
  roleSwitching: false,
  favorites: [],
  recentSearchedCities: [],
  showHotelReg: false,
  serverWaking: false,
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setShowHotelReg(state, action) {
      state.showHotelReg = Boolean(action.payload);
    },
    setServerWaking(state, action) {
      state.serverWaking = Boolean(action.payload);
    },
    setAuthLoading(state, action) {
      state.authLoading = Boolean(action.payload);
    },
    setOwnerRoleLocal(state, action) {
      state.role = action.payload ? "hotelOwner" : "user";
      if (state.user) {
        state.user = { ...state.user, role: state.role };
      }
    },
    clearAuthSession(state, action) {
      const isManual = action.payload?.manual === true;
      clearStoredDemoToken();
      if (isManual) {
        try {
          localStorage.setItem(MANUAL_LOGOUT_KEY, "true");
        } catch {
          // ignore
        }
      }
      state.user = null;
      state.role = "user";
      state.isDemo = false;
      state.demoToken = null;
      state.favorites = [];
      state.recentSearchedCities = [];
      state.authLoading = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(initDemoSession.pending, (state) => {
        state.authLoading = true;
        state.error = null;
      })
      .addCase(initDemoSession.fulfilled, (state, action) => {
        const { token, demoSessionId, user } = action.payload;
        state.authLoading = false;
        state.demoToken = token;
        state.demoSessionId = demoSessionId;
        state.isDemo = true;
        state.user = user;
        state.role = user?.role || "user";
        state.favorites = user?.favorites || [];
        state.recentSearchedCities = user?.recentSearchedCities || [];
      })
      .addCase(initDemoSession.rejected, (state, action) => {
        state.authLoading = false;
        state.error = action.payload || "Demo session failed";
      })
      .addCase(switchDemoRole.pending, (state) => {
        state.roleSwitching = true;
        state.error = null;
      })
      .addCase(switchDemoRole.fulfilled, (state, action) => {
        const { token, demoSessionId, user } = action.payload;
        state.roleSwitching = false;
        state.demoToken = token;
        state.demoSessionId = demoSessionId;
        state.isDemo = true;
        state.user = user;
        state.role = user?.role || "user";
        state.favorites = user?.favorites || state.favorites;
        state.recentSearchedCities =
          user?.recentSearchedCities || state.recentSearchedCities;
      })
      .addCase(switchDemoRole.rejected, (state, action) => {
        state.roleSwitching = false;
        state.error = action.payload || "Role switch failed";
      })
      .addCase(fetchCurrentUser.pending, (state) => {
        state.authLoading = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        const data = action.payload;
        state.authLoading = false;
        state.user = data.user || state.user;
        state.role = data.role || data.user?.role || "user";
        state.isDemo = Boolean(data.isDemo);
        state.demoSessionId = data.demoSessionId || state.demoSessionId;
        state.favorites = data.favorites || [];
        state.recentSearchedCities = data.recentSearchedCities || [];
      })
      .addCase(fetchCurrentUser.rejected, (state, action) => {
        state.authLoading = false;
        state.error = action.payload || null;
      })
      .addCase(toggleFavorite.fulfilled, (state, action) => {
        if (Array.isArray(action.payload?.favorites)) {
          state.favorites = action.payload.favorites;
        }
      })
      .addCase(saveRecentSearch.fulfilled, (state, action) => {
        if (Array.isArray(action.payload?.recentSearchedCities)) {
          state.recentSearchedCities = action.payload.recentSearchedCities;
        }
      });
  },
});

export const {
  setShowHotelReg,
  setServerWaking,
  setAuthLoading,
  setOwnerRoleLocal,
  clearAuthSession,
} = authSlice.actions;

export default authSlice.reducer;
