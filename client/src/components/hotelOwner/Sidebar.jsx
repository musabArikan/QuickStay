import { useEffect } from "react";
import { NavLink } from "react-router-dom";
import {
  BedDouble,
  Building2,
  LayoutDashboard,
  PlusSquare,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  {
    name: "Financial Overview",
    path: "/owner",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    name: "Add Room",
    path: "/owner/add-room",
    icon: PlusSquare,
    exact: false,
  },
  {
    name: "Manage Rooms",
    path: "/owner/list-room",
    icon: BedDouble,
    exact: false,
  },
  {
    name: "Hotel Profile",
    path: "/owner/hotel",
    icon: Building2,
    exact: false,
  },
];

const SidebarNavLinks = ({ onNavigate }) => (
  <nav className="flex flex-col gap-1 px-3 py-4" aria-label="Owner panel">
    {NAV_ITEMS.map((item) => {
      const Icon = item.icon;
      return (
        <NavLink
          key={item.path}
          to={item.path}
          end={item.exact}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              isActive
                ? "bg-blue-50 text-blue-700 border border-blue-100"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent"
            }`
          }
        >
          <Icon className="w-4 h-4 shrink-0" />
          <span>{item.name}</span>
        </NavLink>
      );
    })}
  </nav>
);

const OwnerSidebar = ({ mobileOpen, onClose }) => {
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, onClose]);

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white border-r border-slate-200 min-h-[calc(100vh-4rem)]">
        <div className="px-5 pt-5 pb-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Hospitality Operations
          </p>
        </div>
        <SidebarNavLinks />
        <div className="mt-auto p-4 m-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
          <p className="font-bold text-slate-900">StayAI Owner Console</p>
          <p className="mt-1">
            Bookings made in Demo Guest mode appear here immediately with live
            KPI recalculation.
          </p>
        </div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Owner menu"
        >
          <div
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
          />
          <div className="relative z-10 w-72 max-w-[85vw] bg-white h-full shadow-2xl border-r border-slate-200 flex flex-col">
            <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">
                Owner Console
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close sidebar"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <SidebarNavLinks onNavigate={onClose} />
          </div>
        </div>
      )}
    </>
  );
};

export default OwnerSidebar;
