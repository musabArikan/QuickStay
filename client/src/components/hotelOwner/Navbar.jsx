import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeft, Menu } from "lucide-react";
import BrandLogo from "../BrandLogo";
import { useAppContext } from "../../context/AppContext";

const getInitials = (name = "DO") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "DO";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

const OwnerNavbar = ({ onOpenSidebar }) => {
  const { handleSwitchDemoRole, navigate } = useAppContext();
  const { user, isDemo, roleSwitching } = useSelector((state) => state.auth);

  const handleBackToGuest = () => {
    if (isDemo) {
      handleSwitchDemoRole("user");
    } else {
      navigate("/");
    }
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link to="/" aria-label="StayAI Home" className="shrink-0">
          <BrandLogo variant="dark" />
        </Link>

        <span
          className={`hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
            isDemo
              ? "bg-blue-50 text-blue-700 border-blue-200"
              : "bg-emerald-50 text-emerald-700 border-emerald-200"
          }`}
        >
          {isDemo ? "Demo Owner" : "Hotel Owner"}
        </span>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          disabled={roleSwitching}
          onClick={handleBackToGuest}
          className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-slate-900 hover:bg-blue-600 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span className="hidden xs:inline sm:inline">
            {roleSwitching ? "Switching..." : "Switch to Guest View"}
          </span>
          <span className="sm:hidden">Guest</span>
        </button>

        <div className="hidden md:flex items-center gap-2 pl-2 border-l border-slate-200">
          <span className="w-8 h-8 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
            {getInitials(user?.username || "Demo Owner")}
          </span>
          <div className="leading-tight">
            <p className="text-xs font-bold text-slate-900 max-w-32 truncate">
              {user?.username || "Demo Owner"}
            </p>
            <p className="text-[11px] text-slate-500">Revenue Console</p>
          </div>
        </div>
      </div>
    </header>
  );
};

export default OwnerNavbar;
