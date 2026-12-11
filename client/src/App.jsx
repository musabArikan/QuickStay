import { lazy, Suspense } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { Toaster } from "react-hot-toast";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import HotelReg from "./components/HotelReg";
import AiConciergeDrawer from "./components/AiConciergeDrawer";
import Home from "./pages/Home";
import AllRooms from "./pages/AllRooms";
import RoomDetails from "./pages/RoomDetails";
import MyBookings from "./pages/MyBookings";
import NotFound from "./pages/NotFound";

const OwnerLayout = lazy(() => import("./pages/hotelOwner/Layout"));
const OwnerDashboard = lazy(() => import("./pages/hotelOwner/Dashboard"));
const OwnerAddRoom = lazy(() => import("./pages/hotelOwner/AddRoom"));
const OwnerListRoom = lazy(() => import("./pages/hotelOwner/ListRoom"));
const OwnerHotelProfile = lazy(() => import("./pages/hotelOwner/HotelProfile"));

const OwnerSuspenseFallback = () => (
  <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
    <div className="w-full max-w-4xl space-y-4">
      <div className="h-8 w-52 rounded-lg skeleton-shimmer" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 rounded-2xl skeleton-shimmer" />
        ))}
      </div>
      <div className="h-64 rounded-2xl skeleton-shimmer" />
    </div>
  </div>
);

const App = () => {
  const isOwnerPath = useLocation().pathname.startsWith("/owner");
  const { showHotelReg } = useSelector((state) => state.auth);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            fontSize: "13px",
            fontWeight: 500,
          },
        }}
      />
      {!isOwnerPath && <Navbar />}
      {showHotelReg && <HotelReg />}
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/rooms" element={<AllRooms />} />
          <Route path="/rooms/:id" element={<RoomDetails />} />
          <Route path="/my-bookings" element={<MyBookings />} />
          <Route
            path="/owner"
            element={
              <Suspense fallback={<OwnerSuspenseFallback />}>
                <OwnerLayout />
              </Suspense>
            }
          >
            <Route index element={<OwnerDashboard />} />
            <Route path="add-room" element={<OwnerAddRoom />} />
            <Route path="list-room" element={<OwnerListRoom />} />
            <Route path="hotel" element={<OwnerHotelProfile />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      {!isOwnerPath && <Footer />}
      {!isOwnerPath && <AiConciergeDrawer />}
    </div>
  );
};

export default App;
