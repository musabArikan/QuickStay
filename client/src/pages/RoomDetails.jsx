import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Eye,
  Heart,
  Mail,
  MapPin,
  Maximize2,
  Phone,
  Scale,
  ShieldCheck,
  Star,
  Users,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  DEFAULT_ROOM_FALLBACK_IMAGE,
  facilityIcons,
  roomCommonData,
} from "../assets/assets";
import apiClient, { CURRENCY, extractErrorMessage } from "../api/client";
import {
  clearSelectedRoom,
  fetchRoomById,
  toggleCompareRoom,
} from "../store/roomsSlice";
import { createBooking } from "../store/bookingsSlice";
import { toggleFavorite } from "../store/authSlice";
import { useAppContext } from "../context/AppContext";
import {
  addDaysToIso,
  calculateNights,
  calculatePricingBreakdown,
  formatMoney,
  formatShortDate,
  getTodayIso,
} from "../utils/dateUtils";
import StarRating from "../components/StarRating";
import ModalDialog from "../components/ModalDialog";
import DemoPaymentModal from "../components/DemoPaymentModal";

const RoomDetails = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const dispatch = useDispatch();
  const { startDemoMode } = useAppContext();

  const { selectedRoom: room, bookedRanges, detailLoading, detailError, compareIds } =
    useSelector((state) => state.rooms);
  const { user, favorites } = useSelector((state) => state.auth);
  const { actionLoadingId } = useSelector((state) => state.bookings);

  const today = getTodayIso();

  const [mainImage, setMainImage] = useState("");
  const [checkInDate, setCheckInDate] = useState(
    () => searchParams.get("checkIn") || ""
  );
  const [checkOutDate, setCheckOutDate] = useState(
    () => searchParams.get("checkOut") || ""
  );
  const [guests, setGuests] = useState(
    () => searchParams.get("guests") || "2"
  );

  const [availabilityStatus, setAvailabilityStatus] = useState("idle"); // idle | checking | available | unavailable
  const [availabilityMessage, setAvailabilityMessage] = useState("");
  const [serverPricing, setServerPricing] = useState(null);

  const [createdBooking, setCreatedBooking] = useState(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);

  const [contactOpen, setContactOpen] = useState(false);
  const [contactSubject, setContactSubject] = useState("");
  const [contactMessage, setContactMessage] = useState("");

  // Fetch room + bookedRanges whenever route :id changes
  useEffect(() => {
    dispatch(fetchRoomById(id));
    window.scrollTo(0, 0);
    return () => {
      dispatch(clearSelectedRoom());
    };
  }, [dispatch, id]);

  // Sync URL query params if navigating from Concierge / AllRooms
  useEffect(() => {
    const qIn = searchParams.get("checkIn") || "";
    const qOut = searchParams.get("checkOut") || "";
    const qGuests = searchParams.get("guests") || "";
    if (qIn) setCheckInDate(qIn);
    if (qOut) setCheckOutDate(qOut);
    if (qGuests) setGuests(qGuests);
  }, [searchParams]);

  // Set default gallery hero image when room loads
  useEffect(() => {
    if (room?.images?.length > 0) {
      setMainImage(room.images[0]);
    } else {
      setMainImage(DEFAULT_ROOM_FALLBACK_IMAGE);
    }
    setAvailabilityStatus("idle");
    setAvailabilityMessage("");
    setServerPricing(null);
  }, [room]);

  const minCheckOut = addDaysToIso(checkInDate || today, 1);
  const nights = useMemo(
    () => calculateNights(checkInDate, checkOutDate),
    [checkInDate, checkOutDate]
  );

  const livePricing = useMemo(() => {
    if (!room || nights < 1) return null;
    return serverPricing || calculatePricingBreakdown(room.pricePerNight, nights);
  }, [room, nights, serverPricing]);

  const resetAvailability = () => {
    setAvailabilityStatus("idle");
    setAvailabilityMessage("");
    setServerPricing(null);
  };

  const handleCheckInChange = (val) => {
    setCheckInDate(val);
    if (checkOutDate && val && checkOutDate <= val) {
      setCheckOutDate(addDaysToIso(val, 1));
    }
    resetAvailability();
  };

  const handleCheckOutChange = (val) => {
    setCheckOutDate(val);
    resetAvailability();
  };

  const handleGuestsChange = (val) => {
    setGuests(val);
    resetAvailability();
  };

  const handleCheckAvailability = async () => {
    if (!checkInDate || !checkOutDate) {
      toast.error("Please select check-in and check-out dates");
      return;
    }
    if (checkOutDate <= checkInDate) {
      toast.error("Check-out date must be after check-in date");
      return;
    }

    setAvailabilityStatus("checking");
    setAvailabilityMessage("");

    try {
      const { data } = await apiClient.post("/api/bookings/check-availability", {
        roomId: id,
        checkInDate,
        checkOutDate,
        guests: Number(guests),
      });

      if (data.success) {
        if (data.pricing) setServerPricing(data.pricing);
        if (data.isAvailable) {
          setAvailabilityStatus("available");
          setAvailabilityMessage("Room is available for your selected dates.");
          toast.success("Room is available!");
        } else {
          setAvailabilityStatus("unavailable");
          setAvailabilityMessage(
            data.reason || "Selected dates overlap with an existing reservation."
          );
          toast.error(data.reason || "Room is not available for those dates");
        }
      } else {
        setAvailabilityStatus("unavailable");
        setAvailabilityMessage(data.message || "Could not verify availability");
        toast.error(data.message || "Could not verify availability");
      }
    } catch (error) {
      const msg = extractErrorMessage(error, "Unable to check availability");
      setAvailabilityStatus("unavailable");
      setAvailabilityMessage(msg);
      toast.error(msg);
    }
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();

    if (availabilityStatus !== "available") {
      await handleCheckAvailability();
      return;
    }

    if (!user) {
      const ok = await startDemoMode();
      if (!ok) return;
    }

    const res = await dispatch(
      createBooking({
        roomId: id,
        checkInDate,
        checkOutDate,
        guests: Number(guests),
        paymentMethod: "Pay at Hotel",
      })
    );

    if (createBooking.fulfilled.match(res)) {
      toast.success("Reservation created! Complete demo payment or pay at hotel.");
      setCreatedBooking(res.payload.booking);
      setPaymentModalOpen(true);
      dispatch(fetchRoomById(id));
    } else {
      toast.error(res.payload || "Unable to complete booking");
      setAvailabilityStatus("idle");
    }
  };

  const handleFavorite = async () => {
    if (!user) {
      toast.error("Start Demo Mode or Sign In to save rooms");
      return;
    }
    const res = await dispatch(toggleFavorite(room._id));
    if (toggleFavorite.fulfilled.match(res)) {
      toast.success(
        res.payload.isFavorite ? "Saved to favorites" : "Removed from favorites"
      );
    }
  };

  const handleCompare = () => {
    if (!room) return;
    const isCompared = compareIds.includes(room._id);
    if (!isCompared && compareIds.length >= 3) {
      toast.error("You can compare up to 3 rooms at once");
      return;
    }
    dispatch(toggleCompareRoom(room._id));
    toast.success(
      isCompared ? "Removed from compare list" : "Added to room comparison"
    );
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    toast.success(`Inquiry sent to ${room.hotel?.name} front desk`);
    setContactSubject("");
    setContactMessage("");
    setContactOpen(false);
  };

  if (detailLoading) {
    return (
      <main className="pt-28 pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-6 w-32 rounded skeleton-shimmer mb-4" />
        <div className="h-10 w-2/3 rounded skeleton-shimmer mb-6" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="aspect-[16/11] rounded-2xl skeleton-shimmer" />
          <div className="grid grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="aspect-[16/11] rounded-xl skeleton-shimmer" />
            ))}
          </div>
        </div>
      </main>
    );
  }

  if (detailError || !room) {
    return (
      <main className="pt-32 pb-24 max-w-xl mx-auto px-4 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-10">
          <AlertCircle className="w-10 h-10 text-slate-400 mx-auto" />
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Room Not Found
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {detailError ||
              "This room may no longer be available or the link is invalid."}
          </p>
          <Link
            to="/rooms"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to All Rooms
          </Link>
        </div>
      </main>
    );
  }

  const isFav = favorites.includes(room._id);
  const isCompared = compareIds.includes(room._id);
  const isBookingSubmitting = actionLoadingId === "creating";
  const maxGuestsOptions = Array.from(
    { length: Math.max(room.maxGuests || 2, 1) },
    (_, i) => i + 1
  );

  return (
    <main className="pt-24 pb-24 bg-white min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back Breadcrumb */}
        <Link
          to="/rooms"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-blue-600 mb-5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to all rooms</span>
        </Link>

        {/* Title Header */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                {room.hotel?.city}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                {room.roomType}
              </span>
              {room.viewType && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                  {room.viewType}
                </span>
              )}
              {!room.isAvailable && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700">
                  Currently Unavailable
                </span>
              )}
            </div>

            <h1 className="mt-2.5 text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
              {room.title || room.roomType}
            </h1>

            <div className="mt-2.5 flex flex-wrap items-center gap-4 text-sm text-slate-600">
              <span className="font-semibold text-slate-900">
                {room.hotel?.name}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <StarRating rating={room.rating || 4.8} />
                <span className="font-bold text-slate-900">
                  {Number(room.rating || 4.8).toFixed(1)}
                </span>
                <span className="text-slate-500">
                  ({room.reviewCount || 24} reviews)
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-slate-500">
                <MapPin className="w-4 h-4 text-slate-400" />
                {room.hotel?.address}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleFavorite}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                isFav
                  ? "bg-red-50 border-red-200 text-red-700"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Heart className={`w-4 h-4 ${isFav ? "fill-current" : ""}`} />
              <span>{isFav ? "Saved" : "Save"}</span>
            </button>

            <button
              type="button"
              onClick={handleCompare}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                isCompared
                  ? "bg-blue-50 border-blue-200 text-blue-700"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Scale className="w-4 h-4" />
              <span>{isCompared ? "Comparing" : "Compare"}</span>
            </button>
          </div>
        </div>

        {/* Image Gallery */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="aspect-[16/11] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
            <img
              src={mainImage || DEFAULT_ROOM_FALLBACK_IMAGE}
              alt={room.title || room.roomType}
              fetchPriority="high"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = DEFAULT_ROOM_FALLBACK_IMAGE;
              }}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            {(room.images?.length > 0
              ? room.images
              : [DEFAULT_ROOM_FALLBACK_IMAGE]
            )
              .slice(0, 4)
              .map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setMainImage(imgUrl)}
                  className={`relative aspect-[16/11] rounded-xl overflow-hidden bg-slate-100 border-2 transition-all cursor-pointer ${
                    mainImage === imgUrl
                      ? "border-blue-600 ring-2 ring-blue-600/20"
                      : "border-transparent hover:border-slate-300"
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${room.title || room.roomType} photo ${idx + 1}`}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = DEFAULT_ROOM_FALLBACK_IMAGE;
                    }}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
          </div>
        </div>

        {/* Details + Sticky Booking Card */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-[1fr_390px] gap-10 items-start">
          {/* Left Column: Specifications & Highlights */}
          <div className="space-y-8">
            {/* Key Specs Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <Users className="w-4 h-4 text-blue-600" />
                <p className="mt-1.5 text-xs text-slate-500">Max Guests</p>
                <p className="text-sm font-bold text-slate-900">
                  Up to {room.maxGuests || 2}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <Maximize2 className="w-4 h-4 text-blue-600" />
                <p className="mt-1.5 text-xs text-slate-500">Room Size</p>
                <p className="text-sm font-bold text-slate-900">
                  {room.sizeSqm || 32} m²
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <Eye className="w-4 h-4 text-blue-600" />
                <p className="mt-1.5 text-xs text-slate-500">View</p>
                <p className="text-sm font-bold text-slate-900">
                  {room.viewType || "City View"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <Star className="w-4 h-4 text-amber-500" />
                <p className="mt-1.5 text-xs text-slate-500">Property Rating</p>
                <p className="text-sm font-bold text-slate-900">
                  {Number(room.hotel?.starRating || 4.8).toFixed(1)} / 5.0
                </p>
              </div>
            </div>

            {/* Real Description */}
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                About this room
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
                {room.description ||
                  `Well-appointed ${room.roomType} at ${room.hotel?.name} in ${room.hotel?.city}, featuring ${room.viewType || "city views"} and curated hospitality essentials.`}
              </p>
              {room.hotel?.description && (
                <p className="mt-3 text-sm text-slate-500 leading-relaxed">
                  {room.hotel.description}
                </p>
              )}
            </div>

            {/* Amenities */}
            <div className="pt-6 border-t border-slate-200">
              <h2 className="text-lg font-bold text-slate-900">
                Included Amenities
              </h2>
              <div className="mt-4 flex flex-wrap gap-2.5">
                {(room.amenities || []).map((item) => (
                  <div
                    key={item}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700"
                  >
                    {facilityIcons[item] && (
                      <img
                        src={facilityIcons[item]}
                        alt=""
                        className="w-4 h-4"
                      />
                    )}
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Property Highlights */}
            {room.hotel?.highlights?.length > 0 && (
              <div className="pt-6 border-t border-slate-200">
                <h2 className="text-lg font-bold text-slate-900">
                  Property Highlights
                </h2>
                <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {room.hotel.highlights.map((highlight) => (
                    <li
                      key={highlight}
                      className="flex items-center gap-2 text-sm text-slate-700"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* StayAI Standards */}
            <div className="pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {roomCommonData.map((spec) => (
                <div
                  key={spec.title}
                  className="flex items-start gap-3 rounded-xl border border-slate-200/80 p-4"
                >
                  <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {spec.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      {spec.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Host Card with working Contact Host button */}
            <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-slate-50 border p-5">
              <div className="flex items-center gap-3.5">
                {room.hotel?.owner?.image ? (
                  <img
                    src={room.hotel.owner.image}
                    alt={room.hotel.name}
                    loading="lazy"
                    className="w-12 h-12 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center">
                    {(room.hotel?.name || "S").slice(0, 1)}
                  </div>
                )}
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Hosted by {room.hotel?.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {room.hotel?.city} · Direct property support
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:border-blue-600 hover:text-blue-600 text-slate-800 text-sm font-semibold transition-colors cursor-pointer"
              >
                Contact Host
              </button>
            </div>
          </div>

          {/* Right Column: Live Availability & Pricing Breakdown Card */}
          <aside className="rounded-2xl border border-slate-200 bg-white shadow-lg p-6 lg:sticky lg:top-24">
            <div className="flex items-baseline justify-between pb-4 border-b border-slate-100">
              <div>
                <span className="text-2xl font-extrabold text-slate-900">
                  {CURRENCY}
                  {room.pricePerNight}
                </span>
                <span className="text-sm text-slate-500"> / night</span>
              </div>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                Instant Demo Checkout
              </span>
            </div>

            <form onSubmit={handleBookingSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="detail-checkin"
                    className="block text-xs font-semibold text-slate-600 mb-1"
                  >
                    Check-In
                  </label>
                  <input
                    id="detail-checkin"
                    type="date"
                    required
                    min={today}
                    value={checkInDate}
                    onChange={(e) => handleCheckInChange(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="detail-checkout"
                    className="block text-xs font-semibold text-slate-600 mb-1"
                  >
                    Check-Out
                  </label>
                  <input
                    id="detail-checkout"
                    type="date"
                    required
                    min={minCheckOut}
                    disabled={!checkInDate}
                    value={checkOutDate}
                    onChange={(e) => handleCheckOutChange(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 disabled:bg-slate-50 disabled:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="detail-guests"
                  className="block text-xs font-semibold text-slate-600 mb-1"
                >
                  Guests (Max {room.maxGuests || 2})
                </label>
                <select
                  id="detail-guests"
                  value={guests}
                  onChange={(e) => handleGuestsChange(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:border-blue-600 outline-none"
                >
                  {maxGuestsOptions.map((n) => (
                    <option key={n} value={String(n)}>
                      {n} {n === 1 ? "Guest" : "Guests"}
                    </option>
                  ))}
                </select>
              </div>

              {/* Live Price & Tax Breakdown */}
              {livePricing && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>
                      {CURRENCY}
                      {room.pricePerNight} × {livePricing.nights}{" "}
                      {livePricing.nights === 1 ? "night" : "nights"}
                    </span>
                    <span className="font-medium text-slate-900">
                      {formatMoney(livePricing.subtotal, CURRENCY)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Taxes &amp; Fees (12%)</span>
                    <span className="font-medium text-slate-900">
                      {formatMoney(livePricing.taxAmount, CURRENCY)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 flex justify-between text-base font-extrabold text-slate-900">
                    <span>Total</span>
                    <span>{formatMoney(livePricing.totalPrice, CURRENCY)}</span>
                  </div>
                </div>
              )}

              {/* Availability Status Feedback */}
              {availabilityStatus === "available" && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-start gap-2 text-xs text-emerald-800 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{availabilityMessage}</span>
                </div>
              )}

              {availabilityStatus === "unavailable" && (
                <div className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-start gap-2 text-xs text-red-700 font-medium">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{availabilityMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={
                  !room.isAvailable ||
                  availabilityStatus === "checking" ||
                  isBookingSubmitting
                }
                className={`w-full py-3 px-4 rounded-xl text-sm font-semibold text-white transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                  availabilityStatus === "available"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                {availabilityStatus === "checking"
                  ? "Checking Calendar..."
                  : isBookingSubmitting
                    ? "Creating Reservation..."
                    : availabilityStatus === "available"
                      ? "Confirm & Book Now"
                      : "Check Live Availability"}
              </button>
            </form>

            {/* Booked Ranges Transparency */}
            {bookedRanges.length > 0 && (
              <div className="mt-5 pt-4 border-t border-slate-100">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mb-2">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  Upcoming Reserved Dates (Next 60 Days)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {bookedRanges.slice(0, 6).map((range, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-medium"
                    >
                      {formatShortDate(range.checkInDate)} –{" "}
                      {formatShortDate(range.checkOutDate)}
                    </span>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  Same-day checkout/check-in handovers are available.
                </p>
              </div>
            )}
          </aside>
        </div>
      </div>

      {/* Contact Host Modal */}
      <ModalDialog
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        title={`Contact ${room.hotel?.name}`}
        subtitle={`${room.hotel?.city} Front Desk & Concierge`}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5 text-xs text-slate-700">
            <p className="flex items-center gap-2 font-medium">
              <Phone className="w-3.5 h-3.5 text-blue-600" />
              <span>{room.hotel?.contact || "+90 212 555 0100"}</span>
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-blue-600" />
              <span>
                {room.hotel?.address}, {room.hotel?.city}
              </span>
            </p>
          </div>

          <form onSubmit={handleContactSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="contact-subject"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Topic
              </label>
              <input
                id="contact-subject"
                type="text"
                required
                value={contactSubject}
                onChange={(e) => setContactSubject(e.target.value)}
                placeholder="Early check-in, airport transfer, crib request..."
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:border-blue-600 outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="contact-msg"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Message
              </label>
              <textarea
                id="contact-msg"
                required
                rows={4}
                value={contactMessage}
                onChange={(e) => setContactMessage(e.target.value)}
                placeholder="Write your message to the property team..."
                className="w-full p-3 rounded-lg border border-slate-300 text-sm focus:border-blue-600 outline-none resize-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setContactOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
              >
                <Mail className="w-4 h-4" />
                Send Message
              </button>
            </div>
          </form>
        </div>
      </ModalDialog>

      {/* Instant Demo Payment Modal after Booking Creation */}
      <DemoPaymentModal
        open={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        booking={createdBooking}
        showPayLaterOption
      />
    </main>
  );
};

export default RoomDetails;
