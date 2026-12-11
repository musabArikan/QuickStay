import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  Check,
  FileText,
  ImagePlus,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import toast from "react-hot-toast";
import { AMENITIES_LIST, ROOM_TYPES, VIEW_TYPES } from "../../assets/assets";
import { CURRENCY } from "../../api/client";
import {
  createOwnerRoom,
  fetchOwnerHotel,
  generateRoomListing,
} from "../../store/ownerSlice";

const MAX_IMAGES = 4;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const AddRoom = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { ownerHotels, actionLoadingId, listingGenLoading } = useSelector(
    (state) => state.owner
  );

  // Each item: { id, file, previewUrl }
  const [imageItems, setImageItems] = useState([]);
  const imageItemsRef = useRef([]);
  const [hotelId, setHotelId] = useState("");
  const [title, setTitle] = useState("");
  const [roomType, setRoomType] = useState("Double Bed");
  const [pricePerNight, setPricePerNight] = useState("195");
  const [maxGuests, setMaxGuests] = useState("2");
  const [sizeSqm, setSizeSqm] = useState("34");
  const [viewType, setViewType] = useState("City View");
  const [description, setDescription] = useState("");
  const [selectedAmenities, setSelectedAmenities] = useState([
    "Free WiFi",
    "Free Breakfast",
  ]);
  const [copyLang, setCopyLang] = useState("en");

  useEffect(() => {
    dispatch(fetchOwnerHotel());
  }, [dispatch]);

  const effectiveHotelId = hotelId || ownerHotels[0]?._id || "";

  const selectedHotel = useMemo(
    () =>
      ownerHotels.find((h) => String(h._id) === String(effectiveHotelId)) ||
      ownerHotels[0] ||
      null,
    [ownerHotels, effectiveHotelId]
  );

  // Keep latest imageItems in ref & revoke all object URLs on unmount
  useEffect(() => {
    imageItemsRef.current = imageItems;
  }, [imageItems]);

  useEffect(() => {
    return () => {
      imageItemsRef.current.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, []);

  const handleFilePick = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = "";
    if (picked.length === 0) return;

    const remainingSlots = MAX_IMAGES - imageItems.length;
    if (remainingSlots <= 0) {
      toast.error(`Maximum ${MAX_IMAGES} photos allowed`);
      return;
    }

    const nextEntries = [];
    for (const file of picked.slice(0, remainingSlots)) {
      if (!ALLOWED_TYPES.has(file.type)) {
        toast.error(`${file.name}: Only JPEG, PNG, or WebP images are supported`);
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        toast.error(`${file.name}: Image must be 5 MB or smaller`);
        continue;
      }
      nextEntries.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (nextEntries.length > 0) {
      setImageItems((prev) => [...prev, ...nextEntries]);
    }
  };

  const removeImage = (id) => {
    setImageItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const toggleAmenity = (amenity) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity)
        ? prev.filter((a) => a !== amenity)
        : [...prev, amenity]
    );
  };

  const handleGenerateCopy = async () => {
    if (!roomType) {
      toast.error("Select a room type first");
      return;
    }
    const res = await dispatch(
      generateRoomListing({
        roomType,
        city: selectedHotel?.city || "",
        hotelName: selectedHotel?.name || "",
        viewType,
        pricePerNight: Number(pricePerNight) || 180,
        maxGuests: Number(maxGuests) || 2,
        sizeSqm: Number(sizeSqm) || 32,
        amenities: selectedAmenities,
        language: copyLang,
      })
    );

    if (generateRoomListing.fulfilled.match(res)) {
      if (res.payload.title) setTitle(res.payload.title);
      if (res.payload.description) setDescription(res.payload.description);
      toast.success("Listing title and description generated");
    } else {
      toast.error(res.payload || "Could not generate listing copy");
    }
  };

  const isSubmitting = actionLoadingId === "create-room";

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const numericPrice = Number(pricePerNight);
    if (!roomType) {
      toast.error("Please select a room type");
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice < 1) {
      toast.error("Price per night must be at least $1");
      return;
    }
    if (imageItems.length === 0) {
      toast.error("Please upload at least one room photo");
      return;
    }

    const formData = new FormData();
    if (effectiveHotelId) formData.append("hotelId", effectiveHotelId);
    formData.append("title", title.trim());
    formData.append("description", description.trim());
    formData.append("roomType", roomType);
    formData.append("pricePerNight", String(numericPrice));
    formData.append("maxGuests", String(Number(maxGuests) || 2));
    formData.append("sizeSqm", String(Number(sizeSqm) || 32));
    formData.append("viewType", viewType);
    formData.append("amenities", JSON.stringify(selectedAmenities));

    imageItems.forEach((entry) => {
      formData.append("images", entry.file);
    });

    const res = await dispatch(createOwnerRoom(formData));
    if (createOwnerRoom.fulfilled.match(res)) {
      imageItems.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      setImageItems([]);
      toast.success("Room published to StayAI inventory");
      navigate("/owner/list-room");
    } else {
      toast.error(res.payload || "Failed to publish room");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Add New Room
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Publish a verified room listing with pricing, capacity, amenities, and
          real photography.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 shadow-xs space-y-6 max-w-4xl"
      >
        {/* Property selector (when managing multiple showcase hotels) */}
        {ownerHotels.length > 1 && (
          <div>
            <label
              htmlFor="add-room-hotel"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              Property
            </label>
            <select
              id="add-room-hotel"
              value={effectiveHotelId}
              onChange={(e) => setHotelId(e.target.value)}
              className="w-full sm:max-w-md h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:border-blue-600 outline-none"
            >
              {ownerHotels.map((h) => (
                <option key={h._id} value={h._id}>
                  {h.name} — {h.city}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Photos Upload */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Room Photos ({imageItems.length}/{MAX_IMAGES})
            </label>
            <span className="text-xs text-slate-500">
              JPEG, PNG, or WebP · Max 5 MB each
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {imageItems.map((item, idx) => (
              <div
                key={item.id}
                className="relative aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 group"
              >
                <img
                  src={item.previewUrl}
                  alt={`Room upload ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => removeImage(item.id)}
                  aria-label={`Remove photo ${idx + 1}`}
                  className="absolute top-2 right-2 p-1.5 rounded-lg bg-slate-900/80 text-white hover:bg-red-600 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                {idx === 0 && (
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-white/90 text-slate-800 text-[10px] font-bold">
                    Cover
                  </span>
                )}
              </div>
            ))}

            {imageItems.length < MAX_IMAGES && (
              <label className="aspect-[4/3] rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-blue-50/40 flex flex-col items-center justify-center gap-1.5 text-slate-500 hover:text-blue-600 transition-colors cursor-pointer">
                <ImagePlus className="w-5 h-5" />
                <span className="text-xs font-semibold">Add Photo</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  hidden
                  onChange={handleFilePick}
                />
              </label>
            )}
          </div>
        </div>

        {/* Core Specifications */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-2">
            <label
              htmlFor="add-room-type"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              Room Type
            </label>
            <select
              id="add-room-type"
              required
              value={roomType}
              onChange={(e) => setRoomType(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:border-blue-600 outline-none"
            >
              {ROOM_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="add-room-price"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              Rate ({CURRENCY}/night)
            </label>
            <input
              id="add-room-price"
              type="number"
              required
              min={1}
              max={10000}
              value={pricePerNight}
              onChange={(e) => setPricePerNight(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm font-semibold text-slate-900 focus:border-blue-600 outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="add-room-guests"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              Max Guests
            </label>
            <select
              id="add-room-guests"
              value={maxGuests}
              onChange={(e) => setMaxGuests(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:border-blue-600 outline-none"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={String(n)}>
                  {n} {n === 1 ? "Guest" : "Guests"}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="add-room-sqm"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              Size (m²)
            </label>
            <input
              id="add-room-sqm"
              type="number"
              min={10}
              max={500}
              value={sizeSqm}
              onChange={(e) => setSizeSqm(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 focus:border-blue-600 outline-none"
            />
          </div>
        </div>

        {/* View Type + Amenities */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div>
            <label
              htmlFor="add-room-view"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              View Type
            </label>
            <select
              id="add-room-view"
              value={viewType}
              onChange={(e) => setViewType(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:border-blue-600 outline-none"
            >
              {VIEW_TYPES.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Included Amenities
            </p>
            <div className="flex flex-wrap gap-2">
              {AMENITIES_LIST.map((amenity) => {
                const active = selectedAmenities.includes(amenity);
                return (
                  <button
                    key={amenity}
                    type="button"
                    onClick={() => toggleAmenity(amenity)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? "bg-blue-50 border-blue-300 text-blue-700"
                        : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                    <span>{amenity}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Title & Description + One-Click Listing Copy Generator */}
        <div className="pt-5 border-t border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Room Title &amp; Description
              </h2>
              <p className="text-xs text-slate-500">
                Write your own copy or draft it automatically from the selected
                attributes.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                {["en", "tr"].map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setCopyLang(lang)}
                    className={`px-2 py-1 rounded-md text-[11px] font-bold uppercase cursor-pointer ${
                      copyLang === lang
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-500"
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={listingGenLoading}
                onClick={handleGenerateCopy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                {listingGenLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileText className="w-3.5 h-3.5" />
                )}
                <span>
                  {listingGenLoading ? "Drafting..." : "Generate Listing Copy"}
                </span>
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="add-room-title"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              Room Title
            </label>
            <input
              id="add-room-title"
              type="text"
              required
              maxLength={90}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Bosphorus Panorama King Suite"
              className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="add-room-desc"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              Room Description
            </label>
            <textarea
              id="add-room-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Highlight bed layout, view, natural light, and guest conveniences..."
              className="w-full p-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none resize-y"
            />
          </div>
        </div>

        {/* Submit */}
        <div className="pt-2 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate("/owner/list-room")}
            className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            <span>{isSubmitting ? "Publishing Room..." : "Publish Room"}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddRoom;
