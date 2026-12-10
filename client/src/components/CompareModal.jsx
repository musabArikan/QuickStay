import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Check, Minus, Star, Trash2 } from "lucide-react";
import ModalDialog from "./ModalDialog";
import { AMENITIES_LIST, DEFAULT_ROOM_FALLBACK_IMAGE } from "../assets/assets";
import { CURRENCY } from "../api/client";
import { clearCompareRooms, toggleCompareRoom } from "../store/roomsSlice";

const CompareModal = ({ open, onClose, queryString = "" }) => {
  const dispatch = useDispatch();
  const { items, showcaseItems, compareIds } = useSelector(
    (state) => state.rooms
  );

  const pool = [...items, ...showcaseItems];
  const uniqueMap = new Map(pool.map((room) => [String(room._id), room]));
  const selectedRooms = compareIds
    .map((id) => uniqueMap.get(String(id)))
    .filter(Boolean);

  const lowestPrice =
    selectedRooms.length > 0
      ? Math.min(...selectedRooms.map((r) => r.pricePerNight))
      : null;

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Compare Rooms Side by Side"
      subtitle={`Comparing ${selectedRooms.length} of up to 3 selected rooms`}
      maxWidthClass="max-w-4xl"
    >
      {selectedRooms.length < 2 ? (
        <div className="py-10 text-center">
          <p className="text-sm text-slate-600">
            Select at least 2 rooms using the compare icon on room cards to view
            a side-by-side comparison.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto thin-scrollbar">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="py-3 pr-4 text-xs font-semibold uppercase tracking-wider text-slate-500 w-36">
                    Feature
                  </th>
                  {selectedRooms.map((room) => (
                    <th key={room._id} className="py-3 px-3 align-top">
                      <div className="relative rounded-xl overflow-hidden aspect-[16/10] bg-slate-100 mb-2.5">
                        <img
                          src={room.images?.[0] || DEFAULT_ROOM_FALLBACK_IMAGE}
                          alt={room.title || room.roomType}
                          fetchPriority="low"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = DEFAULT_ROOM_FALLBACK_IMAGE;
                          }}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => dispatch(toggleCompareRoom(room._id))}
                          aria-label={`Remove ${room.title || room.roomType}`}
                          className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/90 text-slate-700 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs font-semibold text-blue-600">
                        {room.hotel?.city} · {room.hotel?.name}
                      </p>
                      <p className="text-sm font-bold text-slate-900 mt-0.5">
                        {room.title || room.roomType}
                      </p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                <tr>
                  <td className="py-3 pr-4 font-semibold text-slate-600">
                    Nightly Rate
                  </td>
                  {selectedRooms.map((room) => (
                    <td key={room._id} className="py-3 px-3">
                      <span className="text-base font-extrabold text-slate-900">
                        {CURRENCY}
                        {room.pricePerNight}
                      </span>
                      <span className="text-xs text-slate-500"> / night</span>
                      {lowestPrice === room.pricePerNight && (
                        <span className="ml-2 inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                          Best value
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-slate-600">
                    Room Type
                  </td>
                  {selectedRooms.map((room) => (
                    <td key={room._id} className="py-3 px-3 text-slate-800">
                      {room.roomType}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-slate-600">
                    Capacity
                  </td>
                  {selectedRooms.map((room) => (
                    <td key={room._id} className="py-3 px-3 text-slate-800">
                      Up to {room.maxGuests || 2} guests
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-slate-600">
                    Size
                  </td>
                  {selectedRooms.map((room) => (
                    <td key={room._id} className="py-3 px-3 text-slate-800">
                      {room.sizeSqm || 32} m²
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-slate-600">
                    View
                  </td>
                  {selectedRooms.map((room) => (
                    <td key={room._id} className="py-3 px-3 text-slate-800">
                      {room.viewType || "City View"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-slate-600">
                    Guest Rating
                  </td>
                  {selectedRooms.map((room) => (
                    <td key={room._id} className="py-3 px-3">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                        <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                        {Number(room.rating || 4.7).toFixed(1)}
                        <span className="text-xs font-normal text-slate-500">
                          ({room.reviewCount || 24})
                        </span>
                      </span>
                    </td>
                  ))}
                </tr>
                {AMENITIES_LIST.map((amenity) => (
                  <tr key={amenity}>
                    <td className="py-2.5 pr-4 text-slate-600">{amenity}</td>
                    {selectedRooms.map((room) => {
                      const has = (room.amenities || []).includes(amenity);
                      return (
                        <td key={room._id} className="py-2.5 px-3">
                          {has ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium text-xs">
                              <Check className="w-4 h-4" /> Included
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-slate-400 text-xs">
                              <Minus className="w-4 h-4" /> —
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr>
                  <td className="pt-4 pr-4" />
                  {selectedRooms.map((room) => (
                    <td key={room._id} className="pt-4 px-3">
                      <Link
                        to={
                          queryString
                            ? `/rooms/${room._id}?${queryString}`
                            : `/rooms/${room._id}`
                        }
                        onClick={onClose}
                        className="w-full inline-flex items-center justify-center py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                      >
                        View &amp; Book
                      </Link>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          <div className="flex justify-end pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                dispatch(clearCompareRooms());
                onClose();
              }}
              className="text-xs font-semibold text-slate-500 hover:text-red-600 cursor-pointer"
            >
              Clear comparison list
            </button>
          </div>
        </div>
      )}
    </ModalDialog>
  );
};

export default CompareModal;
