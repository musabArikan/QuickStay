import { Star } from "lucide-react";

const StarRating = ({ rating = 4.8 }) => {
  const rounded = Math.round(Number(rating) || 4);

  return (
    <div
      className="inline-flex items-center gap-0.5"
      aria-label={`Rated ${rating} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`w-4 h-4 ${
            star <= rounded
              ? "fill-amber-400 text-amber-400"
              : "fill-slate-200 text-slate-200"
          }`}
        />
      ))}
    </div>
  );
};

export default StarRating;
