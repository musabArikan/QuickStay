import { Link } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";

const NotFound = () => {
  return (
    <main className="pt-32 pb-24 px-4 min-h-[75vh] flex items-center justify-center bg-slate-50">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-10 text-center shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
          <Compass className="w-6 h-6" />
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-widest text-blue-600">
          404 · Page Not Found
        </p>
        <h1 className="mt-2 text-2xl font-extrabold text-slate-900 tracking-tight">
          We couldn&apos;t find that destination
        </h1>
        <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
          The page you&apos;re looking for may have moved or no longer exists.
          Explore our verified stays instead.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/rooms"
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
          >
            Explore Rooms
          </Link>
          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
        </div>
      </div>
    </main>
  );
};

export default NotFound;
