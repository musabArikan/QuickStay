import { Route, Routes, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { Toaster } from "react-hot-toast";
import { ArrowLeftRight } from "lucide-react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import HotelReg from "./components/HotelReg";
import AiConciergeDrawer from "./components/AiConciergeDrawer";
import Home from "./pages/Home";
import AllRooms from "./pages/AllRooms";
import RoomDetails from "./pages/RoomDetails";
import MyBookings from "./pages/MyBookings";
import NotFound from "./pages/NotFound";
import Layout from "./pages/hotelOwner/Layout";
import Dashboard from "./pages/hotelOwner/Dashboard";
import AddRoom from "./pages/hotelOwner/AddRoom";
import ListRoom from "./pages/hotelOwner/ListRoom";
import { useAppContext } from "./context/AppContext";

const OwnerTransitionGuard = () => {
  const { authLoading, role, isDemo, roleSwitching } = useSelector(
    (state) => state.auth
  );
  const { handleSwitchDemoRole, navigate } = useAppContext();

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-sm font-medium text-slate-500">
          Loading StayAI Owner Panel...
        </div>
      </div>
    );
  }

  if (role !== "hotelOwner") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-xs">
          <h1 className="text-xl font-bold text-slate-900">
            Hotel Owner Access Required
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Switch to the isolated Demo Owner view in one click to inspect live
            bookings and revenue KPIs.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              disabled={roleSwitching}
              onClick={() => handleSwitchDemoRole("hotelOwner")}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {roleSwitching ? "Switching..." : "Switch to Demo Owner Panel"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/")}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {isDemo && (
        <div className="bg-slate-900 text-white px-4 py-2 text-xs flex items-center justify-between gap-3">
          <span>
            <strong>Demo Owner Session</strong> — Isolated portfolio showing
            showcase bookings plus your demo bookings.
          </span>
          <button
            type="button"
            disabled={roleSwitching}
            onClick={() => handleSwitchDemoRole("user")}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white text-slate-900 hover:bg-slate-100 font-semibold shrink-0 cursor-pointer disabled:opacity-60"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Switch to Guest</span>
          </button>
        </div>
      )}
      <Layout />
    </div>
  );
};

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
          <Route path="/owner" element={<OwnerTransitionGuard />}>
            <Route index element={<Dashboard />} />
            <Route path="add-room" element={<AddRoom />} />
            <Route path="list-room" element={<ListRoom />} />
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
