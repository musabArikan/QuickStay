import { useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import BrandLogo from "./BrandLogo";
import ModalDialog from "./ModalDialog";
import { openConcierge } from "../store/aiSlice";

const POLICY_CONTENT = {
  privacy: {
    title: "Privacy Policy",
    subtitle: "How StayAI protects guest and demo session data",
    body: [
      "StayAI isolates Demo Guest and Demo Hotel Owner sessions using a per-browser session identifier. Demo bookings and demo profiles are automatically purged after 24 hours.",
      "Guest contact details are never exposed in property financial reports. Authenticated accounts via Clerk store only essential profile fields required for reservations.",
    ],
  },
  terms: {
    title: "Terms of Service",
    subtitle: "Booking, pricing transparency, and platform rules",
    body: [
      "All room rates displayed on StayAI show nightly base rates plus a transparent 12% taxes & fees breakdown before booking confirmation.",
      "Demo Card Checkout is a simulated payment environment for evaluation purposes; no real payment cards are processed or stored.",
    ],
  },
  cancellation: {
    title: "Cancellation Policy",
    subtitle: "Flexible guest cancellation with instant calendar release",
    body: [
      "Guests may cancel active reservations at any time from the My Bookings page. Once cancelled, reserved dates immediately reopen for live availability searches.",
      "Cancelled bookings are automatically excluded from property collected revenue totals in the Hotel Owner Dashboard.",
    ],
  },
  help: {
    title: "Help Center",
    subtitle: "Quick tips for exploring StayAI",
    body: [
      "Try booking any room in Istanbul, Antalya, Bodrum, Paris, Rome, or Barcelona, complete Instant Demo Payment, then click 'Owner Panel' in the top bar to see your booking and revenue KPI update live.",
      "Need tailored recommendations? Open StayAI Travel Concierge and describe your ideal trip in Turkish or English.",
    ],
  },
};

const Footer = () => {
  const dispatch = useDispatch();
  const [email, setEmail] = useState("");
  const [activePolicy, setActivePolicy] = useState(null);

  const handleSubscribe = (e) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      toast.error("Please enter a valid email address");
      return;
    }
    setEmail("");
    toast.success("Subscribed to StayAI updates");
  };

  const policy = activePolicy ? POLICY_CONTENT[activePolicy] : null;

  return (
    <footer className="bg-slate-50 border-t border-slate-200 text-slate-600">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr] gap-10">
          {/* Brand */}
          <div>
            <Link to="/" onClick={() => window.scrollTo(0, 0)}>
              <BrandLogo variant="dark" />
            </Link>
            <p className="mt-4 text-sm text-slate-600 leading-relaxed max-w-xs">
              Modern hotel booking and hospitality operations platform with
              real-time room availability and transparent pricing across Turkey
              and Europe.
            </p>
          </div>

          {/* Destinations */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Destinations
            </p>
            <ul className="mt-3.5 space-y-2.5 text-sm">
              {["Istanbul", "Antalya", "Bodrum", "Paris", "Rome", "Barcelona"].map(
                (city) => (
                  <li key={city}>
                    <Link
                      to={`/rooms?destination=${city}`}
                      onClick={() => window.scrollTo(0, 0)}
                      className="hover:text-blue-600 transition-colors"
                    >
                      {city}
                    </Link>
                  </li>
                )
              )}
            </ul>
          </div>

          {/* Platform & Support */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Platform &amp; Support
            </p>
            <ul className="mt-3.5 space-y-2.5 text-sm">
              <li>
                <Link
                  to="/rooms"
                  onClick={() => window.scrollTo(0, 0)}
                  className="hover:text-blue-600 transition-colors"
                >
                  Browse All Rooms
                </Link>
              </li>
              <li>
                <Link
                  to="/my-bookings"
                  onClick={() => window.scrollTo(0, 0)}
                  className="hover:text-blue-600 transition-colors"
                >
                  My Bookings
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => dispatch(openConcierge())}
                  className="hover:text-blue-600 transition-colors cursor-pointer"
                >
                  StayAI Travel Concierge
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActivePolicy("help")}
                  className="hover:text-blue-600 transition-colors cursor-pointer"
                >
                  Help Center
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActivePolicy("cancellation")}
                  className="hover:text-blue-600 transition-colors cursor-pointer"
                >
                  Cancellation Options
                </button>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Stay Updated
            </p>
            <p className="mt-3.5 text-sm text-slate-600 leading-relaxed">
              Seasonal direct rates and newly added partner properties.
            </p>
            <form onSubmit={handleSubscribe} className="mt-4 flex items-center">
              <label htmlFor="footer-email" className="sr-only">
                Your email
              </label>
              <input
                id="footer-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email"
                className="w-full h-10 px-3 rounded-l-xl bg-white border border-slate-300 text-sm text-slate-900 focus:border-blue-600 outline-none"
              />
              <button
                type="submit"
                aria-label="Subscribe"
                className="h-10 px-3.5 rounded-r-xl bg-slate-900 hover:bg-blue-600 text-white transition-colors shrink-0 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            © 2026 StayAI. Crafted by{" "}
            <a
              href="https://musabarikan.com.tr"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-slate-800 hover:text-blue-600 transition-colors"
            >
              musabarikan.com.tr
            </a>
            . All rights reserved.
          </p>

          <ul className="flex items-center gap-5">
            <li>
              <button
                type="button"
                onClick={() => setActivePolicy("privacy")}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                Privacy Policy
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => setActivePolicy("terms")}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                Terms
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => setActivePolicy("cancellation")}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                Cancellation Policy
              </button>
            </li>
          </ul>
        </div>
      </div>

      <ModalDialog
        open={Boolean(policy)}
        onClose={() => setActivePolicy(null)}
        title={policy?.title}
        subtitle={policy?.subtitle}
        maxWidthClass="max-w-lg"
      >
        {policy && (
          <div className="space-y-3 text-sm text-slate-600 leading-relaxed">
            {policy.body.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
        )}
      </ModalDialog>
    </footer>
  );
};

export default Footer;
