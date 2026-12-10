import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  CreditCard,
  MapPin,
  Receipt,
  Users,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { DEFAULT_ROOM_FALLBACK_IMAGE } from "../assets/assets";
import { CURRENCY } from "../api/client";
import { cancelBooking, fetchUserBookings } from "../store/bookingsSlice";
import { useAppContext } from "../context/AppContext";
import { formatMoney, formatShortDate } from "../utils/dateUtils";
import DemoPaymentModal from "../components/DemoPaymentModal";
import ModalDialog from "../components/ModalDialog";

const STATUS_STYLES = {
  confirmed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  cancelled: "bg-slate-100 text-slate-600 border-slate-200",
};

const MyBookings = () => {
  const dispatch = useDispatch();
  const { startDemoMode } = useAppContext();

  const { user, authLoading } = useSelector((state) => state.auth);
  const { userBookings, loading, actionLoadingId } = useSelector(
    (state) => state.bookings
  );

  const [activeTab, setActiveTab] = useState("all");
  const [payingBooking, setPayingBooking] = useState(null);
  const [cancellingBooking, setCancellingBooking] = useState(null);

  useEffect(() => {
    if (user) {
      dispatch(fetchUserBookings());
    }
  }, [dispatch, user]);

  const tabCounts = useMemo(() => {
    return {
      all: userBookings.length,
      confirmed: userBookings.filter((b) => b.status === "confirmed").length,
      unpaid: userBookings.filter(
        (b) => !b.isPaid && b.status !== "cancelled"
      ).length,
      cancelled: userBookings.filter((b) => b.status === "cancelled").length,
    };
  }, [userBookings]);

  const filteredBookings = useMemo(() => {
    switch (activeTab) {
      case "confirmed":
        return userBookings.filter((b) => b.status === "confirmed");
      case "unpaid":
        return userBookings.filter(
          (b) => !b.isPaid && b.status !== "cancelled"
        );
      case "cancelled":
        return userBookings.filter((b) => b.status === "cancelled");
      case "all":
      default:
        return userBookings;
    }
  }, [userBookings, activeTab]);

  const handleConfirmCancel = async () => {
    if (!cancellingBooking) return;
    const res = await dispatch(cancelBooking(cancellingBooking._id));
    if (cancelBooking.fulfilled.match(res)) {
      toast.success("Booking cancelled. Dates have been released.");
      setCancellingBooking(null);
    } else {
      toast.error(res.payload || "Could not cancel booking");
    }
  };

  if (!authLoading && !user) {
    return (
      <main className="pt-32 pb-24 max-w-lg mx-auto px-4 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 shadow-xs">
          <Calendar className="w-10 h-10 text-blue-600 mx-auto" />
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Manage Your Reservations
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Start an isolated Demo Guest session or sign in to view, pay for, or
            cancel your stays.
          </p>
          <button
            type="button"
            onClick={startDemoMode}
            className="mt-6 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
          >
            Start Demo Guest Session
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="pt-24 pb-24 min-h-screen bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              My Bookings
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Track upcoming stays, complete instant demo payments, or cancel
              flexibly at any time.
            </p>
          </div>
          <Link
            to="/rooms"
            className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-slate-900 hover:bg-blue-600 text-white text-xs font-semibold transition-colors shrink-0"
          >
            Book Another Stay
          </Link>
        </div>

        {/* Filter Tabs */}
        <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-1 thin-scrollbar">
          {[
            { id: "all", label: "All", count: tabCounts.all },
            { id: "confirmed", label: "Upcoming / Confirmed", count: tabCounts.confirmed },
            { id: "unpaid", label: "Unpaid", count: tabCounts.unpaid },
            { id: "cancelled", label: "Cancelled", count: tabCounts.cancelled },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[11px] ${
                  activeTab === tab.id
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Bookings List */}
        <div className="mt-6 space-y-4">
          {loading ? (
            Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 bg-white p-5 grid grid-cols-1 md:grid-cols-[200px_1fr_180px] gap-5"
              >
                <div className="aspect-[16/10] rounded-xl skeleton-shimmer" />
                <div className="space-y-3">
                  <div className="h-5 w-1/2 rounded skeleton-shimmer" />
                  <div className="h-4 w-2/3 rounded skeleton-shimmer" />
                  <div className="h-4 w-1/3 rounded skeleton-shimmer" />
                </div>
                <div className="space-y-2">
                  <div className="h-6 w-24 rounded skeleton-shimmer" />
                  <div className="h-9 w-full rounded-xl skeleton-shimmer" />
                </div>
              </div>
            ))
          ) : filteredBookings.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
              <p className="text-lg font-bold text-slate-900">
                No reservations in this view
              </p>
              <p className="mt-2 text-sm text-slate-500">
                Explore available stays across Istanbul, Antalya, Bodrum, Paris,
                Rome, and Barcelona.
              </p>
              <Link
                to="/rooms"
                className="mt-5 inline-flex px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
              >
                Browse Rooms
              </Link>
            </div>
          ) : (
            filteredBookings.map((booking) => {
              const isCancelled = booking.status === "cancelled";
              const isBusy = actionLoadingId === booking._id;
              const statusStyle =
                STATUS_STYLES[booking.status] || STATUS_STYLES.pending;

              return (
                <article
                  key={booking._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col lg:flex-row gap-5 items-stretch"
                >
                  {/* Thumbnail */}
                  <Link
                    to={booking.room?._id ? `/rooms/${booking.room._id}` : "/rooms"}
                    className="w-full lg:w-52 aspect-[16/10] lg:aspect-auto lg:h-40 rounded-xl overflow-hidden bg-slate-100 shrink-0 block"
                  >
                    <img
                      src={
                        booking.room?.images?.[0] || DEFAULT_ROOM_FALLBACK_IMAGE
                      }
                      alt={booking.room?.title || "Booked room"}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = DEFAULT_ROOM_FALLBACK_IMAGE;
                      }}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  {/* Middle Info */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${statusStyle}`}
                        >
                          {booking.status}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            booking.isPaid
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {booking.isPaid ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Paid
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5" />
                              Unpaid
                            </>
                          )}
                        </span>
                        {booking.transactionId && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                            <Receipt className="w-3 h-3" />
                            {booking.transactionId}
                          </span>
                        )}
                      </div>

                      <h2 className="mt-2 text-lg font-bold text-slate-900">
                        {booking.hotel?.name || "Property"}{" "}
                        <span className="text-sm font-medium text-slate-500">
                          · {booking.room?.title || booking.room?.roomType}
                        </span>
                      </h2>

                      <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {booking.hotel?.city}
                          {booking.hotel?.address
                            ? ` — ${booking.hotel.address}`
                            : ""}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-slate-400" />
                          {booking.guests}{" "}
                          {booking.guests === 1 ? "Guest" : "Guests"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-5 pt-3 border-t border-slate-100 text-xs">
                      <div>
                        <p className="text-slate-400 font-medium">Check-In</p>
                        <p className="font-semibold text-slate-900 mt-0.5">
                          {formatShortDate(booking.checkInDate)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400 font-medium">Check-Out</p>
                        <p className="font-semibold text-slate-900 mt-0.5">
                          {formatShortDate(booking.checkOutDate)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400 font-medium">Duration</p>
                        <p className="font-semibold text-slate-900 mt-0.5">
                          {booking.nights || 1}{" "}
                          {(booking.nights || 1) === 1 ? "night" : "nights"}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400 font-medium">Payment</p>
                        <p className="font-semibold text-slate-900 mt-0.5">
                          {booking.paymentMethod || "Pay at Hotel"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Right Total & Actions */}
                  <div className="lg:w-52 lg:border-l lg:border-slate-100 lg:pl-5 flex flex-col justify-between items-start lg:items-end gap-3">
                    <div className="lg:text-right">
                      <p className="text-xs text-slate-500">Total (incl. tax)</p>
                      <p className="text-xl font-extrabold text-slate-900">
                        {formatMoney(booking.totalPrice, CURRENCY)}
                      </p>
                      {booking.taxAmount > 0 && (
                        <p className="text-[11px] text-slate-400">
                          incl. {formatMoney(booking.taxAmount, CURRENCY)} tax
                        </p>
                      )}
                    </div>

                    <div className="flex flex-row lg:flex-col gap-2 w-full">
                      {!booking.isPaid && !isCancelled && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setPayingBooking(booking)}
                          className="flex-1 lg:w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Pay Now</span>
                        </button>
                      )}

                      {!isCancelled && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setCancellingBooking(booking)}
                          className="flex-1 lg:w-full px-4 py-2 rounded-xl border border-slate-300 hover:border-red-300 hover:bg-red-50 hover:text-red-700 text-slate-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                        >
                          Cancel Booking
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>

      {/* Instant Demo Checkout Modal */}
      <DemoPaymentModal
        open={Boolean(payingBooking)}
        onClose={() => setPayingBooking(null)}
        booking={payingBooking}
      />

      {/* Cancel Confirmation Modal */}
      <ModalDialog
        open={Boolean(cancellingBooking)}
        onClose={() => setCancellingBooking(null)}
        title="Cancel This Reservation?"
        subtitle="Dates will immediately reopen on the property calendar."
        maxWidthClass="max-w-md"
      >
        {cancellingBooking && (
          <div className="space-y-4">
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  {cancellingBooking.hotel?.name} ·{" "}
                  {cancellingBooking.room?.title ||
                    cancellingBooking.room?.roomType}
                </p>
                <p className="mt-0.5">
                  {formatShortDate(cancellingBooking.checkInDate)} →{" "}
                  {formatShortDate(cancellingBooking.checkOutDate)} (
                  {formatMoney(cancellingBooking.totalPrice, CURRENCY)})
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCancellingBooking(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={actionLoadingId === cancellingBooking._id}
                onClick={handleConfirmCancel}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
              >
                {actionLoadingId === cancellingBooking._id
                  ? "Cancelling..."
                  : "Yes, Cancel Booking"}
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </main>
  );
};

export default MyBookings;
