import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowRight } from "lucide-react";
import HotelCart, { RoomCardSkeleton } from "./HotelCart";
import Title from "./Title";

const FeaturedDestination = () => {
  const { showcaseItems, items, loading } = useSelector((state) => state.rooms);
  const rooms = showcaseItems.length > 0 ? showcaseItems : items;

  return (
    <section
      id="featured"
      className="py-20 bg-slate-50 border-y border-slate-200/70"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <Title
            align="left"
            title="Featured Stays"
            subTitle="Verified rooms across Istanbul, Antalya, Bodrum, Paris, Rome, and Barcelona with live calendar pricing."
          />
          <Link
            to="/rooms"
            onClick={() => window.scrollTo(0, 0)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 shrink-0"
          >
            <span>View all rooms</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {loading && rooms.length === 0
            ? Array.from({ length: 4 }).map((_, idx) => (
                <RoomCardSkeleton key={idx} />
              ))
            : rooms.slice(0, 4).map((room) => (
                <HotelCart room={room} key={room._id} />
              ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedDestination;
