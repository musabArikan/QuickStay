import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  Calendar,
  CheckCircle2,
  Heart,
  RotateCcw,
  Scale,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  AMENITIES_LIST,
  cities as defaultCities,
  ROOM_TYPES,
  VIEW_TYPES,
} from "../assets/assets";
import { CURRENCY } from "../api/client";
import {
  clearCompareRooms,
  fetchRooms,
  resetFilters,
  setFilters,
} from "../store/roomsSlice";
import HotelCart, { RoomCardSkeleton } from "../components/HotelCart";
import CompareModal from "../components/CompareModal";
import { addDaysToIso, getTodayIso } from "../utils/dateUtils";

const PRICE_PRESETS = [
  { label: "Any price", min: "", max: "" },
  { label: "Under $175", min: "0", max: "175" },
  { label: "$175 – $275", min: "175", max: "275" },
  { label: "$275 – $375", min: "275", max: "375" },
  { label: "$375+", min: "375", max: "" },
];

const SORT_OPTIONS = [
  { value: "", label: "Recommended" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "rating", label: "Top Rated" },
  { value: "newest", label: "Newest" },
];

const parseParamsToFilters = (searchParams) => ({
  destination: searchParams.get("destination") || "",
  checkIn: searchParams.get("checkIn") || "",
  checkOut: searchParams.get("checkOut") || "",
  guests: searchParams.get("guests") || "",
  minPrice: searchParams.get("minPrice") || "",
  maxPrice: searchParams.get("maxPrice") || "",
  roomTypes: searchParams.get("roomTypes")
    ? searchParams
        .get("roomTypes")
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean)
    : [],
  amenities: searchParams.get("amenities")
    ? searchParams
        .get("amenities")
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean)
    : [],
  viewType: searchParams.get("viewType") || "",
  sort: searchParams.get("sort") || "",
  page: 1,
  limit: 24,
});

const buildSearchParamsFromFilters = (filters, favoritesOnly) => {
  const params = new URLSearchParams();
  if (filters.destination?.trim()) params.set("destination", filters.destination.trim());
  if (filters.checkIn) params.set("checkIn", filters.checkIn);
  if (filters.checkOut) params.set("checkOut", filters.checkOut);
  if (filters.guests) params.set("guests", String(filters.guests));
  if (filters.minPrice !== "") params.set("minPrice", String(filters.minPrice));
  if (filters.maxPrice !== "") params.set("maxPrice", String(filters.maxPrice));
  if (filters.roomTypes?.length > 0) {
    params.set("roomTypes", filters.roomTypes.join(","));
  }
  if (filters.amenities?.length > 0) {
    params.set("amenities", filters.amenities.join(","));
  }
  if (filters.viewType) params.set("viewType", filters.viewType);
  if (filters.sort) params.set("sort", filters.sort);
  if (favoritesOnly) params.set("favorites", "1");
  return params;
};

const AllRooms = () => {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();

  const { items, pagination, cities, loading, error, compareIds } = useSelector(
    (state) => state.rooms
  );
  const { favorites } = useSelector((state) => state.auth);

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  const favoritesOnly = searchParams.get("favorites") === "1";
  const parsedFilters = useMemo(
    () => parseParamsToFilters(searchParams),
    [searchParams]
  );
  const [destInput, setDestInput] = useState(parsedFilters.destination);

  useEffect(() => {
    setDestInput(parsedFilters.destination);
  }, [parsedFilters.destination]);

  // Fetch directly from GET /api/rooms whenever URL query filters change
  useEffect(() => {
    dispatch(setFilters(parsedFilters));
    dispatch(fetchRooms(parsedFilters));
  }, [dispatch, parsedFilters]);

  const today = getTodayIso();
  const cityOptions = cities.length > 0 ? cities : defaultCities;

  const updateFilter = (patch, nextFavoritesOnly = favoritesOnly) => {
    const next = { ...parsedFilters, ...patch };
    if (next.checkIn && next.checkOut && next.checkOut <= next.checkIn) {
      next.checkOut = addDaysToIso(next.checkIn, 1);
    }
    setSearchParams(buildSearchParamsFromFilters(next, nextFavoritesOnly));
  };

  const toggleArrayValue = (key, value) => {
    const current = parsedFilters[key] || [];
    const nextArr = current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value];
    updateFilter({ [key]: nextArr });
  };

  const clearAllFilters = () => {
    setDestInput("");
    dispatch(resetFilters());
    setSearchParams({});
  };

  const displayedRooms = useMemo(() => {
    if (!favoritesOnly) return items;
    return items.filter((room) => favorites.includes(room._id));
  }, [items, favoritesOnly, favorites]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (parsedFilters.destination) count += 1;
    if (parsedFilters.checkIn && parsedFilters.checkOut) count += 1;
    if (parsedFilters.guests) count += 1;
    if (parsedFilters.minPrice !== "" || parsedFilters.maxPrice !== "") count += 1;
    count += parsedFilters.roomTypes.length;
    count += parsedFilters.amenities.length;
    if (parsedFilters.viewType) count += 1;
    if (parsedFilters.sort) count += 1;
    if (favoritesOnly) count += 1;
    return count;
  }, [parsedFilters, favoritesOnly]);

  const cardQueryString = useMemo(() => {
    const qs = new URLSearchParams();
    if (parsedFilters.checkIn && parsedFilters.checkOut) {
      qs.set("checkIn", parsedFilters.checkIn);
      qs.set("checkOut", parsedFilters.checkOut);
    }
    if (parsedFilters.guests) qs.set("guests", parsedFilters.guests);
    return qs.toString();
  }, [parsedFilters.checkIn, parsedFilters.checkOut, parsedFilters.guests]);

  const hasValidDateRange = Boolean(
    parsedFilters.checkIn &&
      parsedFilters.checkOut &&
      parsedFilters.checkOut > parsedFilters.checkIn
  );

  const handleDestSubmit = (e) => {
    e.preventDefault();
    updateFilter({ destination: destInput.trim() });
  };

  return (
    <main className="pt-24 pb-24 min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {favoritesOnly
                ? "Saved Rooms"
                : parsedFilters.destination
                  ? `Stays in ${parsedFilters.destination}`
                  : "Explore Verified Hotel Rooms"}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Live server-side filtering with real-time calendar availability
              validation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => updateFilter({}, !favoritesOnly)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                favoritesOnly
                  ? "bg-red-50 border-red-200 text-red-700"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${favoritesOnly ? "fill-current" : ""}`}
              />
              <span>Saved ({favorites.length})</span>
            </button>

            <div className="flex items-center gap-2">
              <label htmlFor="rooms-sort" className="text-xs font-semibold text-slate-500">
                Sort:
              </label>
              <select
                id="rooms-sort"
                value={parsedFilters.sort}
                onChange={(e) => updateFilter({ sort: e.target.value })}
                className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:border-blue-600 outline-none"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-800 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>
                Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
              </span>
            </button>
          </div>
        </div>

        {/* City Quick Chips */}
        <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-1 thin-scrollbar">
          <button
            type="button"
            onClick={() => updateFilter({ destination: "" })}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors shrink-0 cursor-pointer ${
              !parsedFilters.destination
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
            }`}
          >
            All Cities
          </button>
          {cityOptions.map((city) => {
            const active =
              parsedFilters.destination.toLowerCase() === city.toLowerCase();
            return (
              <button
                key={city}
                type="button"
                onClick={() => updateFilter({ destination: active ? "" : city })}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors shrink-0 cursor-pointer ${
                  active
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-slate-700 border-slate-200 hover:border-blue-400"
                }`}
              >
                {city}
              </button>
            );
          })}
        </div>

        {/* Active Date Availability Banner */}
        {hasValidDateRange && (
          <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
            <div className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Showing only verified available rooms for{" "}
                <strong>{parsedFilters.checkIn}</strong> to{" "}
                <strong>{parsedFilters.checkOut}</strong>
                {pagination.nights ? ` (${pagination.nights} nights)` : ""}.
              </span>
            </div>
            <button
              type="button"
              onClick={() => updateFilter({ checkIn: "", checkOut: "" })}
              className="font-semibold text-emerald-700 hover:underline cursor-pointer"
            >
              Clear dates
            </button>
          </div>
        )}

        {/* Main Content Grid */}
        <div className="mt-6 flex flex-col lg:flex-row items-start gap-6">
          {/* Sidebar Filters */}
          <aside
            className={`${
              mobileFiltersOpen ? "block" : "hidden lg:block"
            } w-full lg:w-76 shrink-0 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs lg:sticky lg:top-24`}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                <h2 className="text-sm font-bold text-slate-900">Filters</h2>
                {activeFilterCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700">
                    {activeFilterCount}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={clearAllFilters}
                disabled={activeFilterCount === 0}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 disabled:text-slate-300 cursor-pointer disabled:cursor-not-allowed"
              >
                <RotateCcw className="w-3 h-3" />
                Clear all
              </button>
            </div>

            <div className="mt-4 space-y-5">
              {/* Destination input */}
              <form onSubmit={handleDestSubmit}>
                <label
                  htmlFor="filter-dest"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
                >
                  Search City or Hotel
                </label>
                <div className="flex gap-1.5">
                  <input
                    id="filter-dest"
                    type="text"
                    value={destInput}
                    onChange={(e) => setDestInput(e.target.value)}
                    placeholder="Istanbul, Paris, Bosphorus..."
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs focus:border-blue-600 outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Apply city search"
                    className="h-9 px-2.5 rounded-lg bg-slate-900 text-white hover:bg-blue-600 transition-colors cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>

              {/* Dates */}
              <div className="space-y-2.5 pt-4 border-t border-slate-100">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <Calendar className="w-3.5 h-3.5 text-blue-600" />
                  Real-Time Availability Dates
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="filter-checkin"
                      className="block text-[11px] font-medium text-slate-500 mb-1"
                    >
                      Check-In
                    </label>
                    <input
                      id="filter-checkin"
                      type="date"
                      min={today}
                      value={parsedFilters.checkIn}
                      onChange={(e) => updateFilter({ checkIn: e.target.value })}
                      className="w-full h-9 px-2 rounded-lg border border-slate-200 text-xs focus:border-blue-600 outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="filter-checkout"
                      className="block text-[11px] font-medium text-slate-500 mb-1"
                    >
                      Check-Out
                    </label>
                    <input
                      id="filter-checkout"
                      type="date"
                      min={addDaysToIso(parsedFilters.checkIn || today, 1)}
                      value={parsedFilters.checkOut}
                      onChange={(e) => updateFilter({ checkOut: e.target.value })}
                      className="w-full h-9 px-2 rounded-lg border border-slate-200 text-xs focus:border-blue-600 outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Guests */}
              <div className="pt-4 border-t border-slate-100">
                <label
                  htmlFor="filter-guests"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
                >
                  Guests Capacity
                </label>
                <select
                  id="filter-guests"
                  value={parsedFilters.guests}
                  onChange={(e) => updateFilter({ guests: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:border-blue-600 outline-none"
                >
                  <option value="">Any guest count</option>
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={String(n)}>
                      {n}+ {n === 1 ? "Guest" : "Guests"}
                    </option>
                  ))}
                </select>
              </div>

              {/* Price Range */}
              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Nightly Budget ({CURRENCY})
                </p>
                <div className="space-y-1.5">
                  {PRICE_PRESETS.map((preset) => {
                    const selected =
                      parsedFilters.minPrice === preset.min &&
                      parsedFilters.maxPrice === preset.max;
                    return (
                      <label
                        key={preset.label}
                        className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer py-0.5"
                      >
                        <input
                          type="radio"
                          name="pricePreset"
                          checked={selected}
                          onChange={() =>
                            updateFilter({
                              minPrice: preset.min,
                              maxPrice: preset.max,
                            })
                          }
                          className="accent-blue-600"
                        />
                        <span>{preset.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Room Type */}
              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Room Type
                </p>
                <div className="space-y-1.5">
                  {ROOM_TYPES.map((type) => (
                    <label
                      key={type}
                      className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer py-0.5"
                    >
                      <input
                        type="checkbox"
                        checked={parsedFilters.roomTypes.includes(type)}
                        onChange={() => toggleArrayValue("roomTypes", type)}
                        className="accent-blue-600 rounded"
                      />
                      <span>{type}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* View Type */}
              <div className="pt-4 border-t border-slate-100">
                <label
                  htmlFor="filter-view"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
                >
                  View Preference
                </label>
                <select
                  id="filter-view"
                  value={parsedFilters.viewType}
                  onChange={(e) => updateFilter({ viewType: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:border-blue-600 outline-none"
                >
                  <option value="">All Views</option>
                  {VIEW_TYPES.map((view) => (
                    <option key={view} value={view}>
                      {view}
                    </option>
                  ))}
                </select>
              </div>

              {/* Amenities */}
              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Amenities
                </p>
                <div className="space-y-1.5">
                  {AMENITIES_LIST.map((amenity) => (
                    <label
                      key={amenity}
                      className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer py-0.5"
                    >
                      <input
                        type="checkbox"
                        checked={parsedFilters.amenities.includes(amenity)}
                        onChange={() => toggleArrayValue("amenities", amenity)}
                        className="accent-blue-600 rounded"
                      />
                      <span>{amenity}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* Rooms Grid */}
          <div className="flex-1 min-w-0 w-full">
            <div className="mb-4 flex items-center justify-between text-xs text-slate-600">
              <span>
                {loading
                  ? "Checking live room inventory..."
                  : `${displayedRooms.length} ${
                      displayedRooms.length === 1 ? "room" : "rooms"
                    } available`}
              </span>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  Reset filters
                </button>
              )}
            </div>

            {error && (
              <div className="mb-6 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <RoomCardSkeleton key={idx} />
                ))}
              </div>
            ) : displayedRooms.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                <p className="text-lg font-bold text-slate-900">
                  {favoritesOnly
                    ? "No saved rooms yet"
                    : "No rooms match your current filters"}
                </p>
                <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto">
                  {favoritesOnly
                    ? "Click the heart icon on any stay to bookmark it for quick access."
                    : "Try widening your budget, choosing different dates, or resetting your filter selections."}
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {displayedRooms.map((room) => (
                  <HotelCart
                    key={room._id}
                    room={room}
                    queryString={cardQueryString}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Compare Bar */}
      {compareIds.length > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-lg rounded-2xl bg-slate-900 text-white shadow-xl border border-slate-700 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm">
            <Scale className="w-4 h-4 text-blue-400 shrink-0" />
            <span className="font-semibold">
              {compareIds.length}/3 rooms selected
            </span>
            {compareIds.length < 2 && (
              <span className="text-xs text-slate-400 hidden sm:inline">
                Add 1 more to compare
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={compareIds.length < 2}
              onClick={() => setCompareOpen(true)}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 disabled:text-slate-400 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              Compare Now
            </button>
            <button
              type="button"
              onClick={() => dispatch(clearCompareRooms())}
              aria-label="Clear comparison selection"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <CompareModal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        queryString={cardQueryString}
      />
    </main>
  );
};

export default AllRooms;
