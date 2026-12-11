import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./authSlice";
import roomsReducer from "./roomsSlice";
import bookingsReducer from "./bookingsSlice";
import aiReducer from "./aiSlice";
import ownerReducer from "./ownerSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    rooms: roomsReducer,
    bookings: bookingsReducer,
    ai: aiReducer,
    owner: ownerReducer,
  },
});

export default store;
