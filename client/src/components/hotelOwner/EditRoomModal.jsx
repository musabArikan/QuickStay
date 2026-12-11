import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Check,
  FileText,
  ImagePlus,
  Loader2,
  Save,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import ModalDialog from "../ModalDialog";
import { AMENITIES_LIST, ROOM_TYPES, VIEW_TYPES } from "../../assets/assets";
import { CURRENCY } from "../../api/client";
import { generateRoomListing, updateOwnerRoom } from "../../store/ownerSlice";

const MAX_NEW_IMAGES = 4;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const EditRoomModal = ({ room, onClose }) => {
  const dispatch = useDispatch();
  const { actionLoadingId, listingGenLoading } = useSelector(
    (state) => state.owner
  );

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [roomType, setRoomType] = useState("Double Bed");
  const [pricePerNight, setPricePerNight] = useState("150");
  const [maxGuests, setMaxGuests] = useState("2");
  const [sizeSqm, setSizeSqm] = useState("32");
  const [viewType, setViewType] = useState("City View");
  const [amenities, setAmenities] = useState([]);
  const [replaceImages, setReplaceImages] = useState(false);
  const [newImages, setNewImages] = useState([]);
  const newImagesRef = useRef([]);

  useEffect(() => {
    newImagesRef.current = newImages;
  }, [newImages]);

  useEffect(() => {
    return () => {
      newImagesRef.current.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, []);

  useEffect(() => {
    if (!room) return;
    setTitle(room.title || "");
    setDescription(room.description || "");
    setRoomType(room.roomType || "Double Bed");
    setPricePerNight(String(room.pricePerNight || 150));
    setMaxGuests(String(room.maxGuests || 2));
    setSizeSqm(String(room.sizeSqm || 32));
    setViewType(room.viewType || "City View");
    setAmenities(Array.isArray(room.amenities) ? room.amenities : []);
    setReplaceImages(false);
    setNewImages((prev) => {
      prev.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      return [];
    });
  }, [room]);

  if (!room) return null;

  const isSaving = actionLoadingId === room._id;

  const toggleAmenity = (item) => {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const handleAddFiles = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;

    const remaining = MAX_NEW_IMAGES - newImages.length;
    const entries = [];
    for (const file of files.slice(0, remaining)) {
      if (!ALLOWED_TYPES.has(file.type)) {
        toast.error(`${file.name}: Only JPEG, PNG, or WebP allowed`);
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        toast.error(`${file.name}: Must be 5 MB or smaller`);
        continue;
      }
      entries.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }
    if (entries.length > 0) {
      setNewImages((prev) => [...prev, ...entries]);
    }
  };

  const removeNewImage = (id) => {
    setNewImages((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleGenerateCopy = async () => {
    const res = await dispatch(
      generateRoomListing({
        roomType,
        city: room.hotel?.city || "",
        hotelName: room.hotel?.name || "",
        viewType,
        pricePerNight: Number(pricePerNight) || 180,
        maxGuests: Number(maxGuests) || 2,
        sizeSqm: Number(sizeSqm) || 32,
        amenities,
        language: "en",
      })
    );
    if (generateRoomListing.fulfilled.match(res)) {
      if (res.payload.title) setTitle(res.payload.title);
      if (res.payload.description) setDescription(res.payload.description);
      toast.success("Listing copy drafted");
    } else {
      toast.error(res.payload || "Could not generate listing copy");
    }
  };

  const handleClose = () => {
    newImages.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    setNewImages([]);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSaving) return;

    const price = Number(pricePerNight);
    if (!Number.isFinite(price) || price < 1) {
      toast.error("Price per night must be at least $1");
      return;
    }

    const formData = new FormData();
    formData.append("title", title.trim());
    formData.append("description", description.trim());
    formData.append("roomType", roomType);
    formData.append("pricePerNight", String(price));
    formData.append("maxGuests", String(Number(maxGuests) || 2));
    formData.append("sizeSqm", String(Number(sizeSqm) || 32));
    formData.append("viewType", viewType);
    formData.append("amenities", JSON.stringify(amenities));
    formData.append("replaceImages", String(replaceImages));

    newImages.forEach((entry) => {
      formData.append("images", entry.file);
    });

    const res = await dispatch(updateOwnerRoom({ roomId: room._id, formData }));
    if (updateOwnerRoom.fulfilled.match(res)) {
      toast.success("Room updated successfully");
      handleClose();
    } else {
      toast.error(res.payload || "Failed to update room");
    }
  };

  return (
    <ModalDialog
      open={Boolean(room)}
      onClose={handleClose}
      title="Edit Room Listing"
      subtitle={`${room.hotel?.name || "Property"} · ${room.hotel?.city || ""}`}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="edit-room-title"
            className="text-xs font-semibold uppercase tracking-wider text-slate-500"
          >
            Room Title
          </label>
          <button
            type="button"
            disabled={listingGenLoading}
            onClick={handleGenerateCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {listingGenLoading ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <FileText className="w-3 h-3" />
            )}
            <span>Generate Copy</span>
          </button>
        </div>

        <input
          id="edit-room-title"
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-blue-600 outline-none"
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label
              htmlFor="edit-room-type"
              className="block text-xs font-semibold text-slate-500 mb-1"
            >
              Room Type
            </label>
            <select
              id="edit-room-type"
              value={roomType}
              onChange={(e) => setRoomType(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-medium"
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
              htmlFor="edit-room-price"
              className="block text-xs font-semibold text-slate-500 mb-1"
            >
              Price ({CURRENCY}/n)
            </label>
            <input
              id="edit-room-price"
              type="number"
              required
              min={1}
              value={pricePerNight}
              onChange={(e) => setPricePerNight(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs font-semibold"
            />
          </div>

          <div>
            <label
              htmlFor="edit-room-guests"
              className="block text-xs font-semibold text-slate-500 mb-1"
            >
              Max Guests
            </label>
            <select
              id="edit-room-guests"
              value={maxGuests}
              onChange={(e) => setMaxGuests(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-medium"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={String(n)}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="edit-room-sqm"
              className="block text-xs font-semibold text-slate-500 mb-1"
            >
              Size (m²)
            </label>
            <input
              id="edit-room-sqm"
              type="number"
              min={10}
              value={sizeSqm}
              onChange={(e) => setSizeSqm(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="edit-room-view"
              className="block text-xs font-semibold text-slate-500 mb-1"
            >
              View Type
            </label>
            <select
              id="edit-room-view"
              value={viewType}
              onChange={(e) => setViewType(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-medium"
            >
              {VIEW_TYPES.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-500 mb-1.5">
              Amenities
            </p>
            <div className="flex flex-wrap gap-1.5">
              {AMENITIES_LIST.map((am) => {
                const active = amenities.includes(am);
                return (
                  <button
                    key={am}
                    type="button"
                    onClick={() => toggleAmenity(am)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                      active
                        ? "bg-blue-50 border-blue-300 text-blue-700"
                        : "bg-white border-slate-200 text-slate-600"
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    <span>{am}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="edit-room-desc"
            className="block text-xs font-semibold text-slate-500 mb-1"
          >
            Description
          </label>
          <textarea
            id="edit-room-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full p-3 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 focus:border-blue-600 outline-none resize-y"
          />
        </div>

        {/* Optional New Photos */}
        <div className="pt-2 border-t border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">
              Upload Additional Photos (Optional)
            </span>
            {newImages.length > 0 && (
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={replaceImages}
                  onChange={(e) => setReplaceImages(e.target.checked)}
                  className="accent-blue-600"
                />
                Replace existing photos
              </label>
            )}
          </div>

          <div className="flex flex-wrap gap-2.5">
            {newImages.map((img) => (
              <div
                key={img.id}
                className="relative w-20 h-16 rounded-lg overflow-hidden border border-slate-200"
              >
                <img
                  src={img.previewUrl}
                  alt="New room photo"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => removeNewImage(img.id)}
                  aria-label="Remove uploaded photo"
                  className="absolute top-1 right-1 p-1 rounded bg-slate-900/75 text-white hover:bg-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}

            {newImages.length < MAX_NEW_IMAGES && (
              <label className="w-20 h-16 rounded-lg border-2 border-dashed border-slate-300 hover:border-blue-500 flex flex-col items-center justify-center text-slate-500 hover:text-blue-600 cursor-pointer">
                <ImagePlus className="w-4 h-4" />
                <span className="text-[10px] font-semibold mt-0.5">Add</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  hidden
                  onChange={handleAddFiles}
                />
              </label>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
          >
            {isSaving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>{isSaving ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      </form>
    </ModalDialog>
  );
};

export default EditRoomModal;
