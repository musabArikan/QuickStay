import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Building2, Loader2, Plus, Save, Star, X } from "lucide-react";
import toast from "react-hot-toast";
import { cities } from "../../assets/assets";
import { fetchOwnerHotel, updateOwnerHotel } from "../../store/ownerSlice";

const HotelProfile = () => {
  const dispatch = useDispatch();
  const { hotelProfile, ownerHotels, hotelLoading, actionLoadingId } =
    useSelector((state) => state.owner);

  const [selectedId, setSelectedId] = useState("");
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [contact, setContact] = useState("");
  const [starRating, setStarRating] = useState("4.8");
  const [description, setDescription] = useState("");
  const [highlights, setHighlights] = useState([]);
  const [newHighlight, setNewHighlight] = useState("");

  useEffect(() => {
    dispatch(fetchOwnerHotel());
  }, [dispatch]);

  const activeHotel =
    ownerHotels.find((h) => String(h._id) === String(selectedId)) ||
    hotelProfile ||
    ownerHotels[0] ||
    null;

  useEffect(() => {
    if (!activeHotel) return;
    setSelectedId(String(activeHotel._id));
    setName(activeHotel.name || "");
    setCity(activeHotel.city || "");
    setAddress(activeHotel.address || "");
    setContact(activeHotel.contact || "");
    setStarRating(String(activeHotel.starRating ?? 4.8));
    setDescription(activeHotel.description || "");
    setHighlights(
      Array.isArray(activeHotel.highlights) ? activeHotel.highlights : []
    );
  }, [activeHotel]);

  const addHighlight = () => {
    const trimmed = newHighlight.trim();
    if (!trimmed) return;
    if (highlights.includes(trimmed)) {
      setNewHighlight("");
      return;
    }
    setHighlights((prev) => [...prev, trimmed]);
    setNewHighlight("");
  };

  const removeHighlight = (item) => {
    setHighlights((prev) => prev.filter((h) => h !== item));
  };

  const isSaving = actionLoadingId === "update-hotel";

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeHotel || isSaving) return;

    const res = await dispatch(
      updateOwnerHotel({
        hotelId: activeHotel._id,
        name: name.trim(),
        city: city.trim(),
        address: address.trim(),
        contact: contact.trim(),
        starRating: Number(starRating),
        description: description.trim(),
        highlights,
      })
    );

    if (updateOwnerHotel.fulfilled.match(res)) {
      toast.success("Property profile updated");
    } else {
      toast.error(res.payload || "Could not update property profile");
    }
  };

  if (hotelLoading && !activeHotel) {
    return (
      <div className="space-y-4 max-w-3xl">
        <div className="h-8 w-48 rounded-lg skeleton-shimmer" />
        <div className="h-96 rounded-2xl skeleton-shimmer" />
      </div>
    );
  }

  if (!activeHotel) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center max-w-xl">
        <Building2 className="w-8 h-8 text-slate-400 mx-auto" />
        <h1 className="mt-3 text-lg font-bold text-slate-900">
          No Property Registered Yet
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Register your hotel first to customize property details and highlights.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Hotel Profile
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Keep property details, contact information, and guest highlights up to
          date across all room pages.
        </p>
      </div>

      {/* Portfolio property switcher if managing multiple hotels */}
      {ownerHotels.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 thin-scrollbar">
          {ownerHotels.map((h) => {
            const isSelected = String(h._id) === String(activeHotel._id);
            return (
              <button
                key={h._id}
                type="button"
                onClick={() => setSelectedId(String(h._id))}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors shrink-0 cursor-pointer ${
                  isSelected
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-slate-700 border-slate-200 hover:border-blue-400"
                }`}
              >
                {h.name} · {h.city}
              </button>
            );
          })}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 shadow-xs space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="hotel-name"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              Property Name
            </label>
            <input
              id="hotel-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 focus:border-blue-600 outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="hotel-city"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              City
            </label>
            <input
              id="hotel-city"
              list="hotel-city-options"
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 focus:border-blue-600 outline-none"
            />
            <datalist id="hotel-city-options">
              {cities.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label
              htmlFor="hotel-address"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              Address
            </label>
            <input
              id="hotel-address"
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-blue-600 outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="hotel-contact"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              Front Desk Contact
            </label>
            <input
              id="hotel-contact"
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-blue-600 outline-none"
            />
          </div>
        </div>

        <div className="sm:max-w-xs">
          <label
            htmlFor="hotel-rating"
            className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
          >
            <Star className="w-3.5 h-3.5 text-amber-500" />
            Property Star Rating (1.0 – 5.0)
          </label>
          <input
            id="hotel-rating"
            type="number"
            step="0.1"
            min="1"
            max="5"
            value={starRating}
            onChange={(e) => setStarRating(e.target.value)}
            className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-900 focus:border-blue-600 outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="hotel-desc"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
          >
            Property Overview
          </label>
          <textarea
            id="hotel-desc"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the property atmosphere, location advantages, and signature services..."
            className="w-full p-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-blue-600 outline-none resize-y"
          />
        </div>

        {/* Highlights */}
        <div>
          <label
            htmlFor="hotel-highlight-input"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2"
          >
            Property Highlights
          </label>
          <div className="flex flex-wrap gap-2 mb-3">
            {highlights.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-800 text-xs font-semibold"
              >
                <span>{item}</span>
                <button
                  type="button"
                  onClick={() => removeHighlight(item)}
                  aria-label={`Remove ${item}`}
                  className="text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>

          <div className="flex gap-2 max-w-md">
            <input
              id="hotel-highlight-input"
              type="text"
              value={newHighlight}
              onChange={(e) => setNewHighlight(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addHighlight();
                }
              }}
              placeholder="e.g. Rooftop Heated Pool"
              className="flex-1 h-9 px-3 rounded-xl border border-slate-300 text-xs text-slate-900 focus:border-blue-600 outline-none"
            />
            <button
              type="button"
              onClick={addHighlight}
              className="inline-flex items-center gap-1 px-3.5 h-9 rounded-xl bg-slate-900 hover:bg-blue-600 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{isSaving ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default HotelProfile;
