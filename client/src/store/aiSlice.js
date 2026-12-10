import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import apiClient, { extractErrorMessage } from "../api/client";

export const askConcierge = createAsyncThunk(
  "ai/askConcierge",
  async (query, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.post("/api/ai/concierge", { query });
      if (!data.success) {
        return rejectWithValue(
          data.message || "Could not process your travel request"
        );
      }
      return { query, response: data };
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(
          error,
          "Concierge is temporarily unavailable. Please try again."
        )
      );
    }
  }
);

const initialState = {
  isOpen: false,
  messages: [],
  loading: false,
  lastQuery: "",
  error: null,
};

const aiSlice = createSlice({
  name: "ai",
  initialState,
  reducers: {
    openConcierge(state) {
      state.isOpen = true;
    },
    closeConcierge(state) {
      state.isOpen = false;
    },
    toggleConcierge(state) {
      state.isOpen = !state.isOpen;
    },
    clearConciergeHistory(state) {
      state.messages = [];
      state.lastQuery = "";
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(askConcierge.pending, (state, action) => {
        state.loading = true;
        state.error = null;
        state.lastQuery = action.meta.arg;
        state.messages.push({
          id: `u-${Date.now()}`,
          role: "user",
          text: action.meta.arg,
        });
      })
      .addCase(askConcierge.fulfilled, (state, action) => {
        state.loading = false;
        const resp = action.payload.response;
        state.messages.push({
          id: `a-${Date.now()}`,
          role: "assistant",
          summary: resp.summary,
          recommendations: resp.recommendations || [],
          parsedIntent: resp.parsedIntent || null,
          relaxedFilter: Boolean(resp.relaxedFilter),
          aiPowered: Boolean(resp.aiPowered),
        });
      })
      .addCase(askConcierge.rejected, (state, action) => {
        state.loading = false;
        const errText =
          action.payload || "Unable to complete search right now.";
        state.error = errText;
        state.messages.push({
          id: `e-${Date.now()}`,
          role: "error",
          text: errText,
        });
      });
  },
});

export const {
  openConcierge,
  closeConcierge,
  toggleConcierge,
  clearConciergeHistory,
} = aiSlice.actions;

export default aiSlice.reducer;
