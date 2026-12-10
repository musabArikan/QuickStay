import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  MapPin,
  MessageSquare,
  Search,
  Users,
} from "lucide-react";
import { assets, cities as defaultCities } from "../assets/assets";
import { saveRecentSearch } from "../store/authSlice";
import { openConcierge } from "../store/aiSlice";
import { addDaysToIso, getTodayIso } from "../utils/dateUtils";

const Hero = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const availableCities = useSelector((state) => state.rooms.cities);

  const cityOptions =
    availableCities.length > 0 ? availableCities : defaultCities;

  const today = getTodayIso();
  const [destination, setDestination] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState("2");

  const minCheckOut = addDaysToIso(checkIn || today, 1);

  const handleCheckInChange = (val) => {
    setCheckIn(val);
    if (checkOut && val && checkOut <= val) {
      setCheckOut(addDaysToIso(val, 1));
    }
  };

  const onSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    const trimmedDest = destination.trim();

    if (trimmedDest) params.set("destination", trimmedDest);
    if (checkIn && checkOut && checkOut > checkIn) {
      params.set("checkIn", checkIn);
      params.set("checkOut", checkOut);
    }
    if (guests) params.set("guests", guests);

    if (trimmedDest && user) {
      dispatch(saveRecentSearch(trimmedDest));
    }

    const qs = params.toString();
    navigate(qs ? `/rooms?${qs}` : "/rooms");
  };

  return (
    <section className="relative min-h-[620px] lg:min-h-[680px] py-28 md:py-32 flex items-center overflow-hidden bg-slate-900">
      {/* LCP Hero Image via ES import with explicit high priority */}
      <img
        src={assets.heroImage}
        alt="StayAI boutique waterfront resort pool at dusk"
        fetchPriority="high"
        width={1440}
        height={750}
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/50 to-slate-950/80"
      />

      <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="inline-flex items-center px-3.5 py-1 rounded-full text-xs font-semibold tracking-wide bg-white/15 text-blue-100 border border-white/20 backdrop-blur-xs">
            Istanbul · Antalya · Bodrum · Paris · Rome · Barcelona
          </span>

          <h1 className="mt-5 text-3xl sm:text-5xl lg:text-[54px] font-extrabold text-white leading-[1.12] tracking-tight">
            Find &amp; Book Verified Stays Instantly
          </h1>

          <p className="mt-4 text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
            Real-time room availability, transparent nightly pricing with taxes
            included, and instant confirmation across curated city and coastal
            hotels.
          </p>
        </div>

        {/* Full Working Search Form */}
        <form
          onSubmit={onSearch}
          className="mt-8 bg-white rounded-2xl shadow-xl border border-slate-200/80 p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_0.75fr_auto] gap-3.5 items-end max-w-5xl"
        >
          {/* Destination */}
          <div>
            <label
              htmlFor="hero-destination"
              className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              <MapPin className="w-3.5 h-3.5 text-blue-600" />
              Destination
            </label>
            <input
              id="hero-destination"
              list="stayai-destinations"
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="Where to? (e.g. Istanbul)"
              className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none transition"
            />
            <datalist id="stayai-destinations">
              {cityOptions.map((city) => (
                <option value={city} key={city} />
              ))}
            </datalist>
          </div>

          {/* Check-In */}
          <div>
            <label
              htmlFor="hero-checkin"
              className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              Check-In
            </label>
            <input
              id="hero-checkin"
              type="date"
              min={today}
              value={checkIn}
              onChange={(e) => handleCheckInChange(e.target.value)}
              className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm font-medium text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none transition"
            />
          </div>

          {/* Check-Out */}
          <div>
            <label
              htmlFor="hero-checkout"
              className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              Check-Out
            </label>
            <input
              id="hero-checkout"
              type="date"
              min={minCheckOut}
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm font-medium text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none transition"
            />
          </div>

          {/* Guests */}
          <div>
            <label
              htmlFor="hero-guests"
              className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              <Users className="w-3.5 h-3.5 text-blue-600" />
              Guests
            </label>
            <select
              id="hero-guests"
              value={guests}
              onChange={(e) => setGuests(e.target.value)}
              className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm font-medium text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none transition"
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={String(n)}>
                  {n} {n === 1 ? "Guest" : "Guests"}
                </option>
              ))}
            </select>
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="h-11 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer sm:col-span-2 lg:col-span-1"
          >
            <Search className="w-4 h-4" />
            <span>Search</span>
          </button>
        </form>

        {/* Concierge quick trigger */}
        <div className="mt-4 flex items-center">
          <button
            type="button"
            onClick={() => dispatch(openConcierge())}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-100 hover:text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-full px-4 py-2 backdrop-blur-xs transition-colors cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 text-blue-300" />
            <span>Not sure where to stay? Ask StayAI Concierge</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
};

export default Hero;
