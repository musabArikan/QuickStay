import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Title from "./Title";
import { DEFAULT_ROOM_FALLBACK_IMAGE, exclusiveOffers } from "../assets/assets";

const ExclusiveOffers = () => {
  return (
    <section id="offers" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <Title
            align="left"
            title="Curated Stay Collections"
            subTitle="Direct-rate collections with complimentary perks, clear cancellation terms, and verified availability."
          />
          <Link
            to="/rooms"
            onClick={() => window.scrollTo(0, 0)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 shrink-0"
          >
            <span>Explore all collections</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          {exclusiveOffers.map((item) => (
            <article
              key={item._id}
              className="group relative rounded-2xl overflow-hidden min-h-[290px] flex flex-col justify-between p-6 border border-slate-200 bg-slate-900"
            >
              <img
                src={item.image}
                alt={item.title}
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = DEFAULT_ROOM_FALLBACK_IMAGE;
                }}
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-slate-950/25"
              />

              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white text-slate-900">
                  {item.badge}
                </span>
                <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-600/90 text-white">
                  {item.tag}
                </span>
              </div>

              <div className="relative z-10 mt-14 text-white">
                <h3 className="text-xl font-bold leading-snug">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-200 leading-relaxed">
                  {item.description}
                </p>
                <Link
                  to={item.link}
                  onClick={() => window.scrollTo(0, 0)}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-white hover:text-blue-200 transition-colors"
                >
                  <span>View matching rooms</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ExclusiveOffers;
