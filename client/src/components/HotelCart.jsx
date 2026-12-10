import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Eye, Heart, MapPin, Scale, Star, Users } from "lucide-react";
import toast from "react-hot-toast";
import { DEFAULT_ROOM_FALLBACK_IMAGE } from "../assets/assets";
import { CURRENCY } from "../api/client";
import { toggleFavorite } from "../store/authSlice";
import { toggleCompareRoom } from "../store/roomsSlice";

export const RoomCardSkeleton = () => (
  <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
    <div className="aspect-[16/11] w-full skeleton-shimmer" />
    <div className="p-4 space-y-3">
      <div className="h-4 w-1/3 rounded skeleton-shimmer" />
      <div className="h-5 w-3/4 rounded skeleton-shimmer" />
      <div className="h-4 w-2/3 rounded skeleton-shimmer" />
      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
        <div className="h-6 w-20 rounded skeleton-shimmer" />
        <div className="h-9 w-24 rounded-lg skeleton-shimmer" />
      </div>
    </div>
  </div>
);

const HotelCart = ({ room, queryString = "" }) => {
  const dispatch = useDispatch();
  const { user, favorites } = useSelector((state) => state.auth);
  const { compareIds } = useSelector((state) => state.rooms);

  const isFav = favorites.includes(room._id);
  const isCompared = compareIds.includes(room._id);
  const detailUrl = queryString
    ? `/rooms/${room._id}?${queryString}`
    : `/rooms/${room._id}`;

  const handleFavorite = async () => {
    if (!user) {
      toast.error("Start Demo Mode or Sign In to save favorite rooms");
      return;
    }
    const res = await dispatch(toggleFavorite(room._id));
    if (toggleFavorite.fulfilled.match(res)) {
      toast.success(
        res.payload.isFavorite ? "Saved to favorites" : "Removed from favorites"
      );
    } else {
      toast.error(res.payload || "Could not update favorites");
    }
  };

  const handleCompare = () => {
    if (!isCompared && compareIds.length >= 3) {
      toast.error("You can compare up to 3 rooms at once");
      return;
    }
    dispatch(toggleCompareRoom(room._id));
  };

  return (
    <article className="group rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 flex flex-col">
      <div className="relative aspect-[16/11] overflow-hidden bg-slate-100">
        <Link
          to={detailUrl}
          onClick={() => window.scrollTo(0, 0)}
          className="block w-full h-full"
        >
          <img
            src={room.images?.[0] || DEFAULT_ROOM_FALLBACK_IMAGE}
            alt={room.title || room.roomType}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = DEFAULT_ROOM_FALLBACK_IMAGE;
            }}
            className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
          />
        </Link>

        {/* City & View Pill */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-white/95 text-slate-800 shadow-xs">
            {room.hotel?.city || "Featured"}
          </span>
          {room.viewType && (
            <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-900/75 text-white backdrop-blur-xs">
              {room.viewType}
            </span>
          )}
        </div>

        {/* Action buttons — siblings to Link (never nested inside Link) */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleFavorite}
            aria-label={isFav ? "Remove from favorites" : "Save to favorites"}
            title={isFav ? "Saved" : "Save room"}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors shadow-xs cursor-pointer ${
              isFav
                ? "bg-red-500 text-white"
                : "bg-white/95 text-slate-700 hover:text-red-500"
            }`}
          >
            <Heart className={`w-4 h-4 ${isFav ? "fill-current" : ""}`} />
          </button>

          <button
            type="button"
            onClick={handleCompare}
            aria-label={isCompared ? "Remove from compare" : "Compare room"}
            title={isCompared ? "Added to compare" : "Compare room"}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors shadow-xs cursor-pointer ${
              isCompared
                ? "bg-blue-600 text-white"
                : "bg-white/95 text-slate-700 hover:text-blue-600"
            }`}
          >
            <Scale className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-blue-600 truncate">
              {room.hotel?.name}
            </p>
            <Link
              to={detailUrl}
              onClick={() => window.scrollTo(0, 0)}
              className="mt-0.5 block text-base font-bold text-slate-900 hover:text-blue-600 transition-colors truncate"
            >
              {room.title || room.roomType}
            </Link>
          </div>
          <div className="inline-flex items-center gap-1 shrink-0 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span className="text-xs font-bold text-slate-800">
              {Number(room.rating || 4.7).toFixed(1)}
            </span>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-1 text-xs text-slate-500 truncate">
          <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
          <span className="truncate">
            {room.hotel?.address || room.hotel?.city}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200">
            <Users className="w-3 h-3 text-slate-400" />
            Up to {room.maxGuests || 2}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200">
            <Eye className="w-3 h-3 text-slate-400" />
            {room.roomType}
          </span>
        </div>

        <div className="mt-auto pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-3">
          <div>
            <span className="text-lg font-extrabold text-slate-900">
              {CURRENCY}
              {room.pricePerNight}
            </span>
            <span className="text-xs text-slate-500"> / night</span>
          </div>

          <Link
            to={detailUrl}
            onClick={() => window.scrollTo(0, 0)}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-blue-600 transition-colors"
          >
            View Room
          </Link>
        </div>
      </div>
    </article>
  );
};

export default HotelCart;
