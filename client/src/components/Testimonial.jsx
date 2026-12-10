import Title from "./Title";
import StarRating from "./StarRating";
import { testimonials } from "../assets/assets";

const Testimonial = () => {
  return (
    <section
      id="experience"
      className="py-20 bg-slate-50 border-y border-slate-200/70"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Title
          title="Trusted by Modern Travelers"
          subTitle="Verified guest experiences across StayAI partner properties in Turkey and Europe."
        />

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((item) => (
            <article
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <StarRating rating={item.rating} />
                  <span className="text-xs font-medium text-slate-500">
                    {item.stay}
                  </span>
                </div>
                <p className="mt-4 text-sm text-slate-700 leading-relaxed">
                  &ldquo;{item.review}&rdquo;
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-3">
                <img
                  src={item.image}
                  alt={item.name}
                  loading="lazy"
                  className="w-10 h-10 rounded-full object-cover bg-slate-100"
                />
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {item.name}
                  </p>
                  <p className="text-xs text-slate-500">{item.location}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonial;
