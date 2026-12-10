import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeftRight,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import ModalDialog from "./ModalDialog";
import { CURRENCY } from "../api/client";
import { formatMoney, formatShortDate } from "../utils/dateUtils";
import { payBooking } from "../store/bookingsSlice";
import { useAppContext } from "../context/AppContext";

const DemoPaymentModal = ({
  open,
  onClose,
  booking,
  onSuccess,
  showPayLaterOption = false,
}) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { handleSwitchDemoRole } = useAppContext();
  const { isDemo } = useSelector((state) => state.auth);
  const { actionLoadingId } = useSelector((state) => state.bookings);

  const [paidBooking, setPaidBooking] = useState(null);
  const [cardHolder, setCardHolder] = useState("Demo Traveler");

  if (!booking) return null;

  const isProcessing = actionLoadingId === booking._id;
  const activeBooking = paidBooking || booking;

  const handlePayNow = async (e) => {
    e.preventDefault();
    const res = await dispatch(payBooking(booking._id));
    if (payBooking.fulfilled.match(res)) {
      setPaidBooking(res.payload);
      toast.success("Payment confirmed! Reservation is now paid.");
      if (onSuccess) onSuccess(res.payload);
    } else {
      toast.error(res.payload || "Payment failed");
    }
  };

  const handleClose = () => {
    setPaidBooking(null);
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={handleClose}
      title={paidBooking ? "Payment Confirmed" : "Instant Demo Checkout"}
      subtitle={
        paidBooking
          ? "Your stay is confirmed and reflected in the Owner Dashboard."
          : "Simulated card checkout — no real charges are made."
      }
      maxWidthClass="max-w-md"
    >
      {paidBooking ? (
        <div className="space-y-5">
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-emerald-900">
                {formatMoney(paidBooking.totalPrice, CURRENCY)} Paid Successfully
              </p>
              <p className="text-xs text-emerald-700 mt-1">
                Transaction ID:{" "}
                <span className="font-mono font-semibold">
                  {paidBooking.transactionId}
                </span>
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Property</span>
              <span className="font-semibold text-slate-900">
                {paidBooking.hotel?.name}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Room</span>
              <span className="font-medium text-slate-800">
                {paidBooking.room?.title || paidBooking.room?.roomType}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Dates</span>
              <span className="font-medium text-slate-800">
                {formatShortDate(paidBooking.checkInDate)} →{" "}
                {formatShortDate(paidBooking.checkOutDate)}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {isDemo && (
              <button
                type="button"
                onClick={async () => {
                  handleClose();
                  await handleSwitchDemoRole("hotelOwner");
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="w-4 h-4" />
                <span>View Revenue Impact in Owner Panel</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                handleClose();
                navigate("/my-bookings");
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Go to My Bookings
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handlePayNow} className="space-y-5">
          {/* Booking summary */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-slate-600 truncate">
                {activeBooking.hotel?.name} ·{" "}
                {activeBooking.room?.title || activeBooking.room?.roomType}
              </span>
            </div>
            <div className="flex justify-between text-xs text-slate-500">
              <span>
                {formatShortDate(activeBooking.checkInDate)} →{" "}
                {formatShortDate(activeBooking.checkOutDate)} (
                {activeBooking.nights || 1} nights)
              </span>
              <span>{activeBooking.guests} guests</span>
            </div>
            <div className="pt-2 mt-2 border-t border-slate-200 space-y-1">
              {activeBooking.subtotal > 0 && (
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Subtotal</span>
                  <span>{formatMoney(activeBooking.subtotal, CURRENCY)}</span>
                </div>
              )}
              {activeBooking.taxAmount > 0 && (
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Taxes &amp; Fees (12%)</span>
                  <span>{formatMoney(activeBooking.taxAmount, CURRENCY)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold text-slate-900 pt-1">
                <span>Total Due</span>
                <span>{formatMoney(activeBooking.totalPrice, CURRENCY)}</span>
              </div>
            </div>
          </div>

          {/* Demo card inputs */}
          <div className="space-y-3">
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CreditCard className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    Demo Visa •••• 4242
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Exp 12/29 · Sandbox instant approval
                  </p>
                </div>
              </div>
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
            </div>

            <div>
              <label
                htmlFor="demo-cardholder"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1"
              >
                Cardholder Name
              </label>
              <input
                id="demo-cardholder"
                type="text"
                required
                value={cardHolder}
                onChange={(e) => setCardHolder(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="submit"
              disabled={isProcessing}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>
                {isProcessing
                  ? "Processing Payment..."
                  : `Pay ${formatMoney(activeBooking.totalPrice, CURRENCY)} Now`}
              </span>
            </button>

            {showPayLaterOption && (
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  navigate("/my-bookings");
                }}
                className="w-full py-2 px-4 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium transition-colors cursor-pointer"
              >
                Pay Later at Hotel (View My Bookings)
              </button>
            )}
          </div>
        </form>
      )}
    </ModalDialog>
  );
};

export default DemoPaymentModal;
