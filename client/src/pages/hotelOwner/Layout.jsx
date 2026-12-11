import { useEffect, useRef, useState } from "react";
import { Outlet } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { ArrowLeftRight, Building2 } from "lucide-react";
import OwnerNavbar from "../../components/hotelOwner/Navbar";
import OwnerSidebar from "../../components/hotelOwner/Sidebar";
import { setShowHotelReg, switchDemoRole } from "../../store/authSlice";
import { useAppContext } from "../../context/AppContext";

const Layout = () => {
  const dispatch = useDispatch();
  const { handleSwitchDemoRole, navigate } = useAppContext();
  const { authLoading, role, isDemo, user, roleSwitching } = useSelector(
    (state) => state.auth
  );

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const autoSwitchedRef = useRef(false);

  // Seamless direct navigation to /owner while in Demo Guest mode
  useEffect(() => {
    if (
      !authLoading &&
      isDemo &&
      role !== "hotelOwner" &&
      !roleSwitching &&
      !autoSwitchedRef.current
    ) {
      autoSwitchedRef.current = true;
      dispatch(switchDemoRole("hotelOwner"));
    }
  }, [authLoading, isDemo, role, roleSwitching, dispatch]);

  if (authLoading || (isDemo && role !== "hotelOwner" && roleSwitching)) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <div className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
          <div className="h-7 w-28 rounded-lg skeleton-shimmer" />
          <div className="h-9 w-36 rounded-xl skeleton-shimmer" />
        </div>
        <div className="flex flex-1">
          <div className="hidden lg:block w-64 bg-white border-r border-slate-200 p-4 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-10 rounded-xl skeleton-shimmer" />
            ))}
          </div>
          <div className="flex-1 p-6 lg:p-8 space-y-6">
            <div className="h-8 w-56 rounded-lg skeleton-shimmer" />
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-28 rounded-2xl skeleton-shimmer" />
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="h-72 rounded-2xl skeleton-shimmer" />
              <div className="h-72 rounded-2xl skeleton-shimmer" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (role !== "hotelOwner") {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
            <Building2 className="w-6 h-6" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-slate-900">
            Hotel Owner Console
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            {user && !isDemo
              ? "Register your property to unlock financial analytics, room inventory, and live reservation controls."
              : "Switch to Demo Owner mode in one click to inspect live revenue KPIs, charts, and bookings."}
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            {user && !isDemo ? (
              <button
                type="button"
                onClick={() => dispatch(setShowHotelReg(true))}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
              >
                Register Your Hotel
              </button>
            ) : (
              <button
                type="button"
                disabled={roleSwitching}
                onClick={() => handleSwitchDemoRole("hotelOwner")}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <ArrowLeftRight className="w-4 h-4" />
                <span>
                  {roleSwitching
                    ? "Switching..."
                    : "Enter Demo Owner Dashboard"}
                </span>
              </button>
            )}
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
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <OwnerNavbar onOpenSidebar={() => setMobileSidebarOpen(true)} />
      <div className="flex flex-1 min-h-[calc(100vh-4rem)]">
        <OwnerSidebar
          mobileOpen={mobileSidebarOpen}
          onClose={() => setMobileSidebarOpen(false)}
        />
        <main className="flex-1 min-w-0 overflow-y-auto thin-scrollbar p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
