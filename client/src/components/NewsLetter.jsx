import { useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";

const NewsLetter = () => {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      toast.error("Please enter a valid email address");
      return;
    }
    setSubscribed(true);
    setEmail("");
    toast.success("Subscribed to StayAI seasonal rates and openings");
  };

  return (
    <section className="py-20 bg-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-slate-900 text-white px-6 py-12 sm:px-12 sm:py-16 text-center shadow-sm">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Receive Seasonal Member Rates
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-300 max-w-xl mx-auto leading-relaxed">
            Get notified when new boutique properties open across Istanbul, the
            Aegean coast, and European city centers.
          </p>

          {subscribed ? (
            <div className="mt-8 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600/20 border border-emerald-500/40 text-emerald-200 text-sm font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>You are subscribed. Watch your inbox for curated offers.</span>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto"
            >
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 px-4 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-slate-400 text-sm focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 outline-none"
              />
              <button
                type="submit"
                className="w-full sm:w-auto h-11 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shrink-0 cursor-pointer"
              >
                <span>Subscribe</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          <p className="mt-5 text-xs text-slate-400">
            No spam. Unsubscribe anytime in one click.
          </p>
        </div>
      </div>
    </section>
  );
};

export default NewsLetter;
