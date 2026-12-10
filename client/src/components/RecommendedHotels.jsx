import { useMemo } from "react";
import { useSelector } from "react-redux";
import HotelCart from "./HotelCart";
import Title from "./Title";

const RecommendedHotels = () => {
  const { showcaseItems, items } = useSelector((state) => state.rooms);
  const { recentSearchedCities } = useSelector((state) => state.auth);
  const allRooms = showcaseItems.length > 0 ? showcaseItems : items;

  const { matchedRooms, isPersonalized } = useMemo(() => {
    if (!allRooms.length) return { matchedRooms: [], isPersonalized: false };

    const normalizedRecent = (recentSearchedCities || [])
      .map((c) => String(c).trim().toLowerCase())
      .filter(Boolean);

    if (normalizedRecent.length > 0) {
      const cityMatches = allRooms.filter((room) => {
        const city = (room.hotel?.city || "").toLowerCase();
        return normalizedRecent.some(
          (term) => city.includes(term) || term.includes(city)
        );
      });
      if (cityMatches.length > 0) {
        return { matchedRooms: cityMatches.slice(0, 4), isPersonalized: true };
      }
    }

    const topRated = [...allRooms]
      .sort((a, b) => (b.rating || 0) - (a.rating || 0))
      .slice(0, 4);
    return { matchedRooms: topRated, isPersonalized: false };
  }, [allRooms, recentSearchedCities]);

  if (matchedRooms.length === 0) return null;

  return (
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Title
          align="left"
          title={
            isPersonalized
              ? "Recommended From Your Recent Searches"
              : "Top-Rated Curated Stays"
          }
          subTitle={
            isPersonalized
              ? `Based on destinations you explored: ${recentSearchedCities.join(", ")}.`
              : "Highest guest-rated rooms across our verified Mediterranean and European properties."
          }
        />

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {matchedRooms.map((room) => (
            <HotelCart room={room} key={room._id} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default RecommendedHotels;
