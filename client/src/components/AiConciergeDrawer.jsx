import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  MapPin,
  MessageSquare,
  RotateCcw,
  Send,
  X,
} from "lucide-react";
import {
  askConcierge,
  clearConciergeHistory,
  closeConcierge,
  openConcierge,
} from "../store/aiSlice";
import { DEFAULT_ROOM_FALLBACK_IMAGE } from "../assets/assets";
import { CURRENCY } from "../api/client";
import { formatMoney } from "../utils/dateUtils";

const SAMPLE_PROMPTS = [
  "İstanbul'da 2 kişi, 260$ altı deniz manzaralı ve kahvaltılı oda",
  "Antalya family suite with pool access",
  "Rome romantic stay under $300",
  "Barcelona work-friendly room under $200",
];

const AiConciergeDrawer = () => {
  const dispatch = useDispatch();
  const { isOpen, messages, loading } = useSelector((state) => state.ai);
  const [input, setInput] = useState("");
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [isOpen]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        dispatch(closeConcierge());
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, dispatch]);

  const submitQuery = (text) => {
    const cleaned = text.trim();
    if (cleaned.length < 3 || loading) return;
    setInput("");
    dispatch(askConcierge(cleaned));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitQuery(input);
  };

  return (
    <>
      {/* Compact bottom-right trigger when drawer is closed */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => dispatch(openConcierge())}
          aria-label="Open StayAI Travel Concierge"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-lg transition-all cursor-pointer"
        >
          <MessageSquare className="w-4 h-4" />
          <span className="hidden sm:inline">StayAI Concierge</span>
        </button>
      )}

      {/* Backdrop & Slide-over Panel */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="StayAI Travel Concierge"
        >
          <div
            onClick={() => dispatch(closeConcierge())}
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
          />

          <div className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-white">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    StayAI Travel Concierge
                  </h2>
                  <p className="text-xs text-slate-500">
                    Live availability &amp; verified rates in TR / EN
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => dispatch(clearConciergeHistory())}
                    title="New conversation"
                    aria-label="Clear conversation"
                    className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => dispatch(closeConcierge())}
                  aria-label="Close concierge"
                  className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Conversation Feed */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto thin-scrollbar p-5 space-y-5 bg-slate-50/70"
            >
              {messages.length === 0 && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-white border border-slate-200 p-4 text-sm text-slate-700 leading-relaxed">
                    <p className="font-semibold text-slate-900">
                      Describe your ideal stay in Turkish or English.
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Mention your city, guest count, nightly budget, dates, or
                      preferred view. Every recommendation is verified against
                      live room availability.
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                      Try asking
                    </p>
                    <div className="flex flex-col gap-2">
                      {SAMPLE_PROMPTS.map((sample) => (
                        <button
                          key={sample}
                          type="button"
                          onClick={() => submitQuery(sample)}
                          className="text-left px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
                        >
                          {sample}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {messages.map((msg) => {
                if (msg.role === "user") {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-blue-600 text-white px-4 py-2.5 text-sm leading-relaxed">
                        {msg.text}
                      </div>
                    </div>
                  );
                }

                if (msg.role === "error") {
                  return (
                    <div
                      key={msg.id}
                      className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs text-red-700"
                    >
                      {msg.text}
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="space-y-3">
                    <div className="rounded-2xl rounded-bl-sm bg-white border border-slate-200 p-4 text-sm text-slate-800 leading-relaxed shadow-xs">
                      <p>{msg.summary}</p>
                      {msg.parsedIntent && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] text-slate-500">
                          {msg.parsedIntent.city && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 font-medium">
                              {msg.parsedIntent.city}
                            </span>
                          )}
                          {msg.parsedIntent.checkInDate &&
                            msg.parsedIntent.checkOutDate && (
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 font-medium">
                                {msg.parsedIntent.checkInDate} →{" "}
                                {msg.parsedIntent.checkOutDate} (
                                {msg.parsedIntent.nights}n)
                              </span>
                            )}
                          {msg.parsedIntent.guests && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 font-medium">
                              {msg.parsedIntent.guests} guests
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {msg.recommendations.length > 0 ? (
                      <div className="space-y-3">
                        {msg.recommendations.map((rec) => (
                          <article
                            key={rec.roomId}
                            className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs"
                          >
                            <div className="flex gap-3 p-3">
                              <img
                                src={
                                  rec.room?.images?.[0] ||
                                  DEFAULT_ROOM_FALLBACK_IMAGE
                                }
                                alt={rec.room?.title || rec.room?.roomType}
                                fetchPriority="low"
                                onError={(e) => {
                                  e.currentTarget.onerror = null;
                                  e.currentTarget.src =
                                    DEFAULT_ROOM_FALLBACK_IMAGE;
                                }}
                                className="w-24 h-24 rounded-xl object-cover shrink-0 bg-slate-100"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-semibold text-blue-600 truncate">
                                    {rec.room?.hotel?.name}
                                  </span>
                                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 shrink-0">
                                    <CheckCircle2 className="w-3 h-3" />
                                    {rec.matchScore}% fit
                                  </span>
                                </div>
                                <h3 className="text-sm font-bold text-slate-900 truncate mt-0.5">
                                  {rec.room?.title || rec.room?.roomType}
                                </h3>
                                <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                                  <MapPin className="w-3 h-3 text-slate-400" />
                                  {rec.room?.hotel?.city} · {rec.room?.viewType}
                                </p>
                                <div className="mt-2 flex items-baseline justify-between gap-2">
                                  <span className="text-sm font-extrabold text-slate-900">
                                    {CURRENCY}
                                    {rec.room?.pricePerNight}
                                    <span className="text-[11px] font-normal text-slate-500">
                                      /night
                                    </span>
                                  </span>
                                  {rec.pricing && (
                                    <span className="text-[11px] font-semibold text-slate-600">
                                      Est. {formatMoney(rec.pricing.totalPrice, CURRENCY)}{" "}
                                      ({rec.pricing.nights}n)
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="px-3 pb-3 space-y-2.5">
                              <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                                <span className="font-semibold text-slate-800">
                                  Why it fits:{" "}
                                </span>
                                {rec.whyThisRoom}
                              </p>

                              {rec.matchedHighlights?.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                  {rec.matchedHighlights.map((tag) => (
                                    <span
                                      key={tag}
                                      className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11px] font-medium"
                                    >
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                              )}

                              <Link
                                to={rec.bookingUrl}
                                onClick={() => dispatch(closeConcierge())}
                                className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-blue-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                              >
                                <span>View &amp; Book</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </Link>
                            </div>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-xl bg-white border border-slate-200 p-4 text-xs text-slate-600">
                        Try adjusting your nightly budget, guest count, or
                        destination city to see available verified stays.
                      </div>
                    )}
                  </div>
                );
              })}

              {loading && (
                <div className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center gap-2.5 text-xs text-slate-600">
                  <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                  <span>Checking live calendar availability and pricing...</span>
                </div>
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="p-4 border-t border-slate-200 bg-white"
            >
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  maxLength={400}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask in TR or EN (e.g. Istanbul sea view under $260)..."
                  className="flex-1 h-11 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none"
                />
                <button
                  type="submit"
                  disabled={loading || input.trim().length < 3}
                  aria-label="Send query"
                  className="h-11 w-11 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default AiConciergeDrawer;
