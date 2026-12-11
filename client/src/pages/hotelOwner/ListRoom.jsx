import { useEffect, useId, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  AlertTriangle,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import toast from "react-hot-toast";
import { DEFAULT_ROOM_FALLBACK_IMAGE, ROOM_TYPES } from "../../assets/assets";
import { CURRENCY } from "../../api/client";
import {
  deleteOwnerRoom,
  fetchOwnerRooms,
  toggleOwnerRoomAvailability,
} from "../../store/ownerSlice";
import EditRoomModal from "../../components/hotelOwner/EditRoomModal";
import ModalDialog from "../../components/ModalDialog";

const ListRoom = () => {
  const dispatch = useDispatch();
  const tableTitleId = useId();

  const { ownerRooms, roomsLoading, actionLoadingId } = useSelector(
    (state) => state.owner
  );

  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
  const [editingRoom, setEditingRoom] = useState(null);
  const [deletingRoom, setDeletingRoom] = useState(null);

  useEffect(() => {
    dispatch(fetchOwnerRooms());
  }, [dispatch]);

  const filteredRooms = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return ownerRooms.filter((room) => {
      if (typeFilter !== "all" && room.roomType !== typeFilter) return false;
      if (availabilityFilter === "available" && !room.isAvailable) return false;
      if (availabilityFilter === "paused" && room.isAvailable) return false;

      if (!q) return true;
      const title = (room.title || room.roomType || "").toLowerCase();
      const hotel = (room.hotel?.name || "").toLowerCase();
      const city = (room.hotel?.city || "").toLowerCase();
      return title.includes(q) || hotel.includes(q) || city.includes(q);
    });
  }, [ownerRooms, searchTerm, typeFilter, availabilityFilter]);

  const handleToggleAvailability = async (roomId) => {
    const res = await dispatch(toggleOwnerRoomAvailability(roomId));
    if (toggleOwnerRoomAvailability.fulfilled.match(res)) {
      toast.success(
        res.payload.isAvailable
          ? "Room marked available"
          : "Room paused from search"
      );
    } else {
      toast.error(res.payload || "Could not update room availability");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingRoom) return;
    const res = await dispatch(deleteOwnerRoom(deletingRoom._id));
    if (deleteOwnerRoom.fulfilled.match(res)) {
      toast.success("Room deleted from inventory");
      setDeletingRoom(null);
    } else {
      toast.error(res.payload || "Could not delete room");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1
            id={tableTitleId}
            className="text-2xl font-extrabold text-slate-900 tracking-tight"
          >
            Manage Rooms ({ownerRooms.length})
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Update pricing, toggle live availability, edit listing copy, or
            retire unused rooms.
          </p>
        </div>

        <Link
          to="/owner/add-room"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Room</span>
        </Link>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by title, property, or city..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:border-blue-600 outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by room type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:border-blue-600 outline-none"
          >
            <option value="all">All Room Types</option>
            {ROOM_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by availability"
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:border-blue-600 outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="available">Available</option>
            <option value="paused">Paused</option>
          </select>
        </div>
      </div>

      {/* Rooms Inventory Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {roomsLoading && ownerRooms.length === 0 ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 rounded-xl skeleton-shimmer" />
            ))}
          </div>
        ) : filteredRooms.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-base font-bold text-slate-900">
              No rooms match your filter
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try clearing your search or publish a new room to your inventory.
            </p>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby={tableTitleId}
            className="overflow-x-auto thin-scrollbar"
          >
            <table className="w-full text-left border-separate border-spacing-0 min-w-[760px]">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th
                    scope="col"
                    className="py-3 px-4 border-b border-slate-200"
                  >
                    Room
                  </th>
                  <th
                    scope="col"
                    className="py-3 px-4 border-b border-slate-200"
                  >
                    Category &amp; View
                  </th>
                  <th
                    scope="col"
                    className="py-3 px-4 border-b border-slate-200"
                  >
                    Capacity
                  </th>
                  <th
                    scope="col"
                    className="py-3 px-4 border-b border-slate-200 text-right"
                  >
                    Nightly Rate
                  </th>
                  <th
                    scope="col"
                    className="py-3 px-4 border-b border-slate-200 text-center"
                  >
                    Availability
                  </th>
                  <th
                    scope="col"
                    className="py-3 px-4 border-b border-slate-200 text-right"
                  >
                    Manage
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredRooms.map((room) => {
                  const isBusy = actionLoadingId === room._id;

                  return (
                    <tr
                      key={room._id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <th scope="row" className="py-3.5 px-4 font-normal">
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              room.images?.[0] || DEFAULT_ROOM_FALLBACK_IMAGE
                            }
                            alt={room.title || room.roomType}
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = DEFAULT_ROOM_FALLBACK_IMAGE;
                            }}
                            className="w-16 h-12 rounded-lg object-cover bg-slate-100 shrink-0 border border-slate-200"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 text-sm truncate max-w-56">
                              {room.title || room.roomType}
                            </p>
                            <p className="text-xs text-slate-500 truncate max-w-56">
                              {room.hotel?.name} · {room.hotel?.city}
                            </p>
                          </div>
                        </div>
                      </th>

                      <td className="py-3.5 px-4 text-xs">
                        <p className="font-semibold text-slate-800">
                          {room.roomType}
                        </p>
                        <p className="text-slate-500 inline-flex items-center gap-1 mt-0.5">
                          <Eye className="w-3 h-3 text-slate-400" />
                          {room.viewType || "City View"}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <Users className="w-3.5 h-3.5 text-slate-400" />
                          Up to {room.maxGuests || 2}
                        </span>
                        <p className="text-[11px] text-slate-500">
                          {room.sizeSqm || 32} m²
                        </p>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <span className="text-sm font-extrabold text-slate-900">
                          {CURRENCY}
                          {room.pricePerNight}
                        </span>
                        <span className="text-xs text-slate-500">/night</span>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={Boolean(room.isAvailable)}
                          aria-label={`Toggle availability for ${
                            room.title || room.roomType
                          }`}
                          disabled={isBusy}
                          onClick={() => handleToggleAvailability(room._id)}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer disabled:opacity-50 ${
                            room.isAvailable ? "bg-emerald-600" : "bg-slate-300"
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                              room.isAvailable
                                ? "translate-x-6"
                                : "translate-x-1"
                            }`}
                          />
                        </button>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingRoom(room)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setDeletingRoom(room)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-red-300 hover:bg-red-50 hover:text-red-700 text-slate-600 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Room Modal */}
      <EditRoomModal room={editingRoom} onClose={() => setEditingRoom(null)} />

      {/* Delete Room Confirmation Modal */}
      <ModalDialog
        open={Boolean(deletingRoom)}
        onClose={() => setDeletingRoom(null)}
        title="Delete Room Listing?"
        subtitle="Rooms with active upcoming bookings are automatically protected."
        maxWidthClass="max-w-md"
      >
        {deletingRoom && (
          <div className="space-y-4">
            <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 flex items-start gap-2.5 text-xs text-red-900">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  {deletingRoom.title || deletingRoom.roomType}
                </p>
                <p className="mt-0.5">
                  {deletingRoom.hotel?.name} · {CURRENCY}
                  {deletingRoom.pricePerNight}/night
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingRoom(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoadingId === deletingRoom._id}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
              >
                {actionLoadingId === deletingRoom._id
                  ? "Deleting..."
                  : "Delete Room"}
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
};

export default ListRoom;
