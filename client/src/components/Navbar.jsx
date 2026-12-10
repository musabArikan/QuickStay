import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  ArrowLeftRight,
  BookOpen,
  Building2,
  Heart,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Search,
  User,
  X,
} from "lucide-react";
import BrandLogo from "./BrandLogo";
import { useAppContext } from "../context/AppContext";
import { openConcierge } from "../store/aiSlice";

const getInitials = (name = "DG") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "DG";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

const Navbar = () => {
  const dispatch = useDispatch();
  const location = useLocation();
  const {
    navigate,
    hasClerk,
    clerkSignedIn,
    handleSwitchDemoRole,
    handleSignOut,
    openClerkSignIn,
    startDemoMode,
    setShowHotelReg,
  } = useAppContext();

  const { user, role, isDemo, roleSwitching, favorites, serverWaking } =
    useSelector((state) => state.auth);

  const [isScrolled, setIsScrolled] = useState(location.pathname !== "/");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const accountRef = useRef(null);

  const isOwner = role === "hotelOwner";

  useEffect(() => {
    if (location.pathname !== "/") {
      setIsScrolled(true);
      return;
    }
    const handleScroll = () => setIsScrolled(window.scrollY > 24);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [location.pathname]);

  useEffect(() => {
    setIsMenuOpen(false);
    setIsAccountOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setIsAccountOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const navItems = [
    { label: "Home", to: "/" },
    { label: "Rooms", to: "/rooms" },
    { label: "Destinations", to: "/#featured" },
    { label: "Offers", to: "/#offers" },
    { label: "My Bookings", to: "/my-bookings" },
  ];

  const handleHashLink = (e, to) => {
    if (to.startsWith("/#")) {
      e.preventDefault();
      const id = to.slice(2);
      if (location.pathname !== "/") {
        navigate("/");
        setTimeout(() => {
          document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
        }, 120);
      } else {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      }
      setIsMenuOpen(false);
    }
  };

  const handleOwnerAction = () => {
    setIsMenuOpen(false);
    if (isOwner) {
      navigate("/owner");
      return;
    }
    if (isDemo || !user) {
      handleSwitchDemoRole("hotelOwner");
      return;
    }
    setShowHotelReg(true);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50">
      {serverWaking && (
        <div className="bg-blue-600 text-white text-xs font-medium text-center py-1.5 px-4">
          Connecting to StayAI server (cold start may take a few seconds)...
        </div>
      )}

      <nav
        className={`w-full transition-all duration-300 ${
          isScrolled
            ? "bg-white/95 backdrop-blur-md border-b border-slate-200 text-slate-900 shadow-xs"
            : "bg-slate-950/35 backdrop-blur-sm border-b border-white/10 text-white"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-18 flex items-center justify-between gap-4">
          {/* Logo */}
          <Link to="/" aria-label="StayAI Home" className="shrink-0">
            <BrandLogo variant={isScrolled ? "dark" : "light"} />
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-7">
            {navItems.map((item) =>
              item.to.startsWith("/#") ? (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={(e) => handleHashLink(e, item.to)}
                  className={`text-sm font-medium transition-colors ${
                    isScrolled
                      ? "text-slate-600 hover:text-blue-600"
                      : "text-white/90 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              ) : (
                <NavLink
                  key={item.label}
                  to={item.to}
                  end={item.to === "/"}
                  className={({ isActive }) =>
                    `text-sm font-medium transition-colors ${
                      isActive
                        ? isScrolled
                          ? "text-blue-600 font-semibold"
                          : "text-white font-semibold underline underline-offset-8 decoration-blue-400 decoration-2"
                        : isScrolled
                          ? "text-slate-600 hover:text-blue-600"
                          : "text-white/90 hover:text-white"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              )
            )}
          </div>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-2.5">
            {/* Search shortcut */}
            <button
              type="button"
              onClick={() => navigate("/rooms")}
              aria-label="Browse all rooms"
              title="Browse rooms"
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                isScrolled
                  ? "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  : "text-white/90 hover:bg-white/15"
              }`}
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Favorites shortcut */}
            <button
              type="button"
              onClick={() => navigate("/rooms?favorites=1")}
              aria-label="Saved rooms"
              title="Saved rooms"
              className={`relative p-2 rounded-lg transition-colors cursor-pointer ${
                isScrolled
                  ? "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  : "text-white/90 hover:bg-white/15"
              }`}
            >
              <Heart className="w-4 h-4" />
              {favorites.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {favorites.length}
                </span>
              )}
            </button>

            {/* AI Concierge Trigger */}
            <button
              type="button"
              onClick={() => dispatch(openConcierge())}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold border transition-colors cursor-pointer ${
                isScrolled
                  ? "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
                  : "border-white/25 bg-white/15 text-white hover:bg-white/25"
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>AI Concierge</span>
            </button>

            {/* One-Click Demo Role Switcher / Owner Panel */}
            <button
              type="button"
              disabled={roleSwitching}
              onClick={handleOwnerAction}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                isScrolled
                  ? "bg-slate-900 text-white hover:bg-slate-800"
                  : "bg-white text-slate-900 hover:bg-slate-100"
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>
                {roleSwitching
                  ? "Switching..."
                  : isOwner
                    ? "Owner Panel"
                    : isDemo || !user
                      ? "Owner Panel"
                      : "List Your Hotel"}
              </span>
            </button>

            {/* Account Dropdown */}
            {user ? (
              <div className="relative" ref={accountRef}>
                <button
                  type="button"
                  onClick={() => setIsAccountOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                    isScrolled
                      ? "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800"
                      : "border-white/25 bg-white/10 hover:bg-white/20 text-white"
                  }`}
                >
                  <span className="w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                    {getInitials(user.username)}
                  </span>
                  <span className="text-xs font-semibold hidden xl:inline">
                    {isDemo
                      ? isOwner
                        ? "Demo Owner"
                        : "Demo Guest"
                      : user.username?.split(" ")[0] || "Account"}
                  </span>
                </button>

                {isAccountOpen && (
                  <div className="absolute right-0 mt-2 w-60 rounded-xl bg-white border border-slate-200 shadow-lg py-2 text-slate-800">
                    <div className="px-4 py-2.5 border-b border-slate-100">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {user.username}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            isDemo
                              ? "bg-blue-50 text-blue-700"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {isDemo
                            ? isOwner
                              ? "Demo Owner Session"
                              : "Demo Guest Session"
                            : isOwner
                              ? "Hotel Owner"
                              : "Verified Member"}
                        </span>
                      </div>
                    </div>

                    <div className="py-1">
                      <Link
                        to="/my-bookings"
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        <BookOpen className="w-4 h-4 text-slate-400" />
                        My Bookings
                      </Link>
                      <Link
                        to="/rooms?favorites=1"
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        <Heart className="w-4 h-4 text-slate-400" />
                        Saved Rooms ({favorites.length})
                      </Link>
                      {isDemo && (
                        <button
                          type="button"
                          onClick={() =>
                            handleSwitchDemoRole(isOwner ? "user" : "hotelOwner")
                          }
                          className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-blue-700 font-medium hover:bg-blue-50 cursor-pointer text-left"
                        >
                          <Building2 className="w-4 h-4" />
                          {isOwner
                            ? "Switch to Demo Guest"
                            : "Switch to Demo Owner"}
                        </button>
                      )}
                      {hasClerk && !clerkSignedIn && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsAccountOpen(false);
                            openClerkSignIn();
                          }}
                          className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer text-left"
                        >
                          <LogIn className="w-4 h-4 text-slate-400" />
                          Sign In with Clerk
                        </button>
                      )}
                    </div>

                    <div className="border-t border-slate-100 pt-1">
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50 cursor-pointer text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={startDemoMode}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
                    isScrolled
                      ? "border-slate-300 text-slate-700 hover:bg-slate-50"
                      : "border-white/30 text-white hover:bg-white/10"
                  }`}
                >
                  <User className="w-4 h-4" />
                  Demo Mode
                </button>
                {hasClerk && (
                  <button
                    type="button"
                    onClick={openClerkSignIn}
                    className="px-3.5 py-1.5 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
                  >
                    Sign In
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Mobile Action Bar */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => dispatch(openConcierge())}
              aria-label="Open AI Concierge"
              className={`p-2 rounded-lg ${
                isScrolled
                  ? "bg-blue-50 text-blue-700"
                  : "bg-white/15 text-white"
              }`}
            >
              <MessageSquare className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className={`p-2 rounded-lg ${
                isScrolled ? "text-slate-900" : "text-white"
              }`}
            >
              {isMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {isMenuOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 shadow-xl px-5 py-5 space-y-4">
          {user && (
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <span className="w-9 h-9 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                {getInitials(user.username)}
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {user.username}
                </p>
                <p className="text-xs text-slate-500">
                  {isDemo
                    ? isOwner
                      ? "Demo Owner Mode"
                      : "Demo Guest Mode"
                    : "Signed In"}
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2">
            {navItems.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={(e) => {
                  handleHashLink(e, item.to);
                  setIsMenuOpen(false);
                }}
                className="py-2 text-sm font-medium text-slate-800 hover:text-blue-600"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/rooms?favorites=1"
              onClick={() => setIsMenuOpen(false)}
              className="py-2 text-sm font-medium text-slate-800 hover:text-blue-600 flex items-center justify-between"
            >
              <span>Saved Rooms</span>
              <span className="text-xs font-semibold bg-slate-100 px-2 py-0.5 rounded-full">
                {favorites.length}
              </span>
            </Link>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2.5">
            <button
              type="button"
              disabled={roleSwitching}
              onClick={handleOwnerAction}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-slate-900 text-white text-sm font-semibold cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" />
              {isOwner
                ? "Switch to Guest View"
                : isDemo || !user
                  ? "Open Demo Owner Panel"
                  : "List Your Hotel"}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
                dispatch(openConcierge());
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-sm font-semibold cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              Ask StayAI Concierge
            </button>

            <div className="flex gap-2">
              {hasClerk && !clerkSignedIn && (
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    openClerkSignIn();
                  }}
                  className="flex-1 py-2 px-3 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium cursor-pointer"
                >
                  Sign In
                </button>
              )}
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    handleSignOut();
                  }}
                  className="flex-1 py-2 px-3 rounded-lg border border-red-200 text-red-600 text-sm font-medium cursor-pointer"
                >
                  Sign Out
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    startDemoMode();
                  }}
                  className="flex-1 py-2 px-3 rounded-lg bg-blue-600 text-white text-sm font-semibold cursor-pointer"
                >
                  Start Demo
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
