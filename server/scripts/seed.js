import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../configs/db.js";
import User from "../models/User.js";
import Hotel from "../models/Hotel.js";
import Room from "../models/Room.js";
import Booking from "../models/Booking.js";
import { calculateStayPricing, getTodayUtc } from "../utils/availability.js";

const SHOWCASE_OWNER_ID = "demo_owner_showcase";

const SHOWCASE_GUESTS = [
  {
    _id: "showcase_guest_elif",
    username: "Elif Kaya",
    email: "elif.kaya@guests.stayai.demo",
    image:
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80",
    role: "user",
    isDemo: false,
    recentSearchedCities: ["Istanbul", "Paris"],
  },
  {
    _id: "showcase_guest_marco",
    username: "Marco Bellini",
    email: "marco.bellini@guests.stayai.demo",
    image:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
    role: "user",
    isDemo: false,
    recentSearchedCities: ["Rome", "Bodrum"],
  },
  {
    _id: "showcase_guest_claire",
    username: "Claire Moreau",
    email: "claire.moreau@guests.stayai.demo",
    image:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80",
    role: "user",
    isDemo: false,
    recentSearchedCities: ["Antalya", "Barcelona"],
  },
  {
    _id: "showcase_guest_daniel",
    username: "Daniel Lindholm",
    email: "daniel.lindholm@guests.stayai.demo",
    image:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80",
    role: "user",
    isDemo: false,
    recentSearchedCities: ["Istanbul", "Barcelona"],
  },
];

// Curated high-resolution Unsplash hotel & room photography
const IMG = {
  kingSuite:
    "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80",
  seaSuite:
    "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80",
  modernDouble:
    "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80",
  boutiqueWarm:
    "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=80",
  poolResort:
    "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80",
  luxuryLiving:
    "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80",
  minimalTwin:
    "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=80",
  classicSuite:
    "https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=1200&q=80",
  terraceRoom:
    "https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?auto=format&fit=crop&w=1200&q=80",
  cityLoft:
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
  villaPool:
    "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1200&q=80",
  cozySingle:
    "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80",
};

const HOTELS = [
  {
    _id: "67a100000000000000000101",
    name: "Bosphorus House Suites",
    city: "Istanbul",
    address: "Kemankes Cad. No: 42, Karakoy, Beyoglu",
    contact: "+90 212 555 0142",
    owner: SHOWCASE_OWNER_ID,
    description:
      "Waterfront boutique hotel overlooking the Bosphorus strait, steps from Galataport and historic tram lines.",
    starRating: 4.9,
    highlights: [
      "Direct Bosphorus Panorama",
      "Rooftop Turkish Breakfast",
      "Private Ferry Pier Access",
    ],
    isDemoShowcase: true,
  },
  {
    _id: "67a100000000000000000102",
    name: "Kaleici Cliffside Resort",
    city: "Antalya",
    address: "Hesapci Sok. No: 18, Kaleici, Muratpasa",
    contact: "+90 242 555 0198",
    owner: SHOWCASE_OWNER_ID,
    description:
      "Sun-drenched Mediterranean retreat perched above the turquoise bay with heated infinity pools and citrus gardens.",
    starRating: 4.8,
    highlights: [
      "Cliffside Infinity Pool",
      "Organic Mediterranean Kitchen",
      "5-Min Walk to Old Harbor",
    ],
    isDemoShowcase: true,
  },
  {
    _id: "67a100000000000000000103",
    name: "Yalikavak Marina Retreat",
    city: "Bodrum",
    address: "Cokertme Cad. No: 64, Yalikavak",
    contact: "+90 252 555 0175",
    owner: SHOWCASE_OWNER_ID,
    description:
      "Whitewashed Aegean stone residences framed by olive trees, calm sunset bays, and curated seaside dining.",
    starRating: 4.9,
    highlights: [
      "Private Sunset Deck",
      "Saltwater Pool Club",
      "Marina Shuttle Included",
    ],
    isDemoShowcase: true,
  },
  {
    _id: "67a100000000000000000104",
    name: "Maison Saint-Germain",
    city: "Paris",
    address: "24 Rue Jacob, 6e Arrondissement",
    contact: "+33 1 55 50 01 24",
    owner: SHOWCASE_OWNER_ID,
    description:
      "Refined Left Bank townhouse blending Haussmann moldings, quiet courtyard lounges, and artisan viennoiserie mornings.",
    starRating: 4.8,
    highlights: [
      "Heart of Saint-Germain-des-Pres",
      "Courtyard Garden Lounge",
      "Artisanal French Breakfast",
    ],
    isDemoShowcase: true,
  },
  {
    _id: "67a100000000000000000105",
    name: "Palazzo Navona Boutique",
    city: "Rome",
    address: "Via di Tor Millina 31, Centro Storico",
    contact: "+39 06 5550 1310",
    owner: SHOWCASE_OWNER_ID,
    description:
      "Restored 17th-century Roman palazzo featuring travertine stonework, espresso terrace views, and serene suites.",
    starRating: 4.7,
    highlights: [
      "Steps from Piazza Navona",
      "Rooftop Aperitivo Terrace",
      "Soundproof Heritage Rooms",
    ],
    isDemoShowcase: true,
  },
  {
    _id: "67a100000000000000000106",
    name: "Casa Eixample & Sea",
    city: "Barcelona",
    address: "Carrer de Mallorca 278, Eixample",
    contact: "+34 93 555 0278",
    owner: SHOWCASE_OWNER_ID,
    description:
      "Modernist Catalan boutique property offering sunlit terraces, rooftop plunge pool, and easy beach connectivity.",
    starRating: 4.8,
    highlights: [
      "Rooftop Plunge Pool",
      "Passeig de Gracia Access",
      "High-Speed Fiber Workspaces",
    ],
    isDemoShowcase: true,
  },
];

const ROOMS = [
  // Istanbul (3 rooms)
  {
    _id: "67a200000000000000000201",
    hotel: "67a100000000000000000101",
    title: "Bosphorus Panorama King Suite",
    description:
      "Corner king suite with floor-to-ceiling windows facing the Bosphorus, marble rain shower, espresso bar, and daily waterfront breakfast.",
    roomType: "Luxury Room",
    pricePerNight: 235,
    maxGuests: 2,
    sizeSqm: 48,
    viewType: "Sea View",
    amenities: ["Free WiFi", "Free Breakfast", "Room Service", "Pool Access"],
    tags: ["bosphorus-view", "romantic", "breakfast-included", "waterfront"],
    images: [IMG.seaSuite, IMG.kingSuite, IMG.luxuryLiving, IMG.terraceRoom],
    rating: 4.9,
    reviewCount: 84,
    isAvailable: true,
  },
  {
    _id: "67a200000000000000000202",
    hotel: "67a100000000000000000101",
    title: "Galata Terrace Double Room",
    description:
      "Bright double room opening onto a private juliet balcony with harbor views, acoustic glazing, and complimentary morning buffet.",
    roomType: "Double Bed",
    pricePerNight: 185,
    maxGuests: 2,
    sizeSqm: 34,
    viewType: "Sea View",
    amenities: ["Free WiFi", "Free Breakfast", "Room Service"],
    tags: ["city-break", "sea-view", "quiet", "work-friendly"],
    images: [IMG.modernDouble, IMG.boutiqueWarm, IMG.kingSuite, IMG.cityLoft],
    rating: 4.8,
    reviewCount: 62,
    isAvailable: true,
  },
  {
    _id: "67a200000000000000000203",
    hotel: "67a100000000000000000101",
    title: "Golden Horn Family Residence",
    description:
      "Two-room interconnected family residence with living lounge, dining nook, and sweeping Old City skyline views.",
    roomType: "Family Suite",
    pricePerNight: 340,
    maxGuests: 5,
    sizeSqm: 72,
    viewType: "City View",
    amenities: ["Free WiFi", "Free Breakfast", "Room Service", "Pool Access"],
    tags: ["family-friendly", "spacious", "city-skyline"],
    images: [IMG.luxuryLiving, IMG.classicSuite, IMG.minimalTwin, IMG.kingSuite],
    rating: 4.8,
    reviewCount: 41,
    isAvailable: true,
  },

  // Antalya (3 rooms)
  {
    _id: "67a200000000000000000204",
    hotel: "67a100000000000000000102",
    title: "Mediterranean Infinity Pool Suite",
    description:
      "Spacious resort suite overlooking the infinity pool and bay, complete with shaded loungers and curated pillow menu.",
    roomType: "Luxury Room",
    pricePerNight: 275,
    maxGuests: 3,
    sizeSqm: 54,
    viewType: "Pool View",
    amenities: ["Free WiFi", "Free Breakfast", "Pool Access", "Room Service"],
    tags: ["poolside", "resort", "sun-terrace"],
    images: [IMG.poolResort, IMG.seaSuite, IMG.terraceRoom, IMG.villaPool],
    rating: 4.9,
    reviewCount: 73,
    isAvailable: true,
  },
  {
    _id: "67a200000000000000000205",
    hotel: "67a100000000000000000102",
    title: "Citrus Garden Double Room",
    description:
      "Tranquil garden-facing room wrapped in orange blossoms, offering direct access to the courtyard pool and breakfast pavilion.",
    roomType: "Double Bed",
    pricePerNight: 145,
    maxGuests: 2,
    sizeSqm: 32,
    viewType: "Garden View",
    amenities: ["Free WiFi", "Free Breakfast", "Pool Access"],
    tags: ["value", "garden", "quiet", "breakfast-included"],
    images: [IMG.boutiqueWarm, IMG.terraceRoom, IMG.poolResort, IMG.cozySingle],
    rating: 4.7,
    reviewCount: 51,
    isAvailable: true,
  },
  {
    _id: "67a200000000000000000206",
    hotel: "67a100000000000000000102",
    title: "Turquoise Coast Family Villa",
    description:
      "Private two-bedroom coastal villa suite with expansive sea-view terrace, lounge area, and full resort pool privileges.",
    roomType: "Family Suite",
    pricePerNight: 390,
    maxGuests: 6,
    sizeSqm: 95,
    viewType: "Sea View",
    amenities: ["Free WiFi", "Free Breakfast", "Pool Access", "Room Service"],
    tags: ["family-friendly", "villa", "sea-view", "group-stay"],
    images: [IMG.villaPool, IMG.poolResort, IMG.luxuryLiving, IMG.seaSuite],
    rating: 4.9,
    reviewCount: 38,
    isAvailable: true,
  },

  // Bodrum (2 rooms)
  {
    _id: "67a200000000000000000207",
    hotel: "67a100000000000000000103",
    title: "Aegean Sunset Sea Suite",
    description:
      "Minimalist stone-and-oak suite featuring a panoramic sea terrace designed for golden-hour sunsets over Yalikavak Bay.",
    roomType: "Luxury Room",
    pricePerNight: 320,
    maxGuests: 2,
    sizeSqm: 52,
    viewType: "Sea View",
    amenities: ["Free WiFi", "Free Breakfast", "Pool Access", "Room Service"],
    tags: ["aegean", "sunset", "honeymoon", "sea-view"],
    images: [IMG.terraceRoom, IMG.villaPool, IMG.seaSuite, IMG.kingSuite],
    rating: 4.9,
    reviewCount: 66,
    isAvailable: true,
  },
  {
    _id: "67a200000000000000000208",
    hotel: "67a100000000000000000103",
    title: "Olive Grove Calm Studio",
    description:
      "Airy studio room tucked inside the olive garden, ideal for solo travelers or couples seeking calm mornings and pool access.",
    roomType: "Single Bed",
    pricePerNight: 130,
    maxGuests: 2,
    sizeSqm: 26,
    viewType: "Garden View",
    amenities: ["Free WiFi", "Pool Access", "Free Breakfast"],
    tags: ["budget-friendly", "calm", "garden"],
    images: [IMG.cozySingle, IMG.boutiqueWarm, IMG.villaPool, IMG.minimalTwin],
    rating: 4.6,
    reviewCount: 29,
    isAvailable: true,
  },

  // Paris (3 rooms)
  {
    _id: "67a200000000000000000209",
    hotel: "67a100000000000000000104",
    title: "Saint-Germain Skyline Suite",
    description:
      "Top-floor Parisian duplex with tall French windows, oak herringbone parquet, soaking tub, and curated morning pastries.",
    roomType: "Luxury Room",
    pricePerNight: 460,
    maxGuests: 3,
    sizeSqm: 58,
    viewType: "City View",
    amenities: ["Free WiFi", "Free Breakfast", "Room Service"],
    tags: ["luxury", "paris-rooftops", "romantic"],
    images: [IMG.classicSuite, IMG.luxuryLiving, IMG.kingSuite, IMG.cityLoft],
    rating: 4.9,
    reviewCount: 92,
    isAvailable: true,
  },
  {
    _id: "67a200000000000000000210",
    hotel: "67a100000000000000000104",
    title: "Left Bank Atelier Double",
    description:
      "Design-forward double room with custom linen drapery, dedicated writing desk, and Parisian courtyard tranquility.",
    roomType: "Double Bed",
    pricePerNight: 255,
    maxGuests: 2,
    sizeSqm: 30,
    viewType: "City View",
    amenities: ["Free WiFi", "Free Breakfast"],
    tags: ["boutique", "central", "work-friendly"],
    images: [IMG.cityLoft, IMG.modernDouble, IMG.classicSuite, IMG.cozySingle],
    rating: 4.7,
    reviewCount: 54,
    isAvailable: true,
  },
  {
    _id: "67a200000000000000000211",
    hotel: "67a100000000000000000104",
    title: "Courtyard Quiet Single",
    description:
      "Thoughtfully proportioned solo room facing the lush interior garden, tailored for business and cultural city stays.",
    roomType: "Single Bed",
    pricePerNight: 165,
    maxGuests: 1,
    sizeSqm: 22,
    viewType: "Garden View",
    amenities: ["Free WiFi", "Room Service"],
    tags: ["solo-travel", "quiet", "central"],
    images: [IMG.minimalTwin, IMG.cozySingle, IMG.cityLoft, IMG.modernDouble],
    rating: 4.6,
    reviewCount: 33,
    isAvailable: true,
  },

  // Rome (2 rooms)
  {
    _id: "67a200000000000000000212",
    hotel: "67a100000000000000000105",
    title: "Piazza Heritage Family Suite",
    description:
      "Vaulted-ceiling Roman suite with separate lounge sofa bed, marble bath, and balcony glances toward historic rooftops.",
    roomType: "Family Suite",
    pricePerNight: 365,
    maxGuests: 4,
    sizeSqm: 66,
    viewType: "City View",
    amenities: ["Free WiFi", "Free Breakfast", "Room Service"],
    tags: ["family-friendly", "historic-center", "spacious"],
    images: [IMG.classicSuite, IMG.kingSuite, IMG.luxuryLiving, IMG.boutiqueWarm],
    rating: 4.8,
    reviewCount: 47,
    isAvailable: true,
  },
  {
    _id: "67a200000000000000000213",
    hotel: "67a100000000000000000105",
    title: "Navona Classic Double",
    description:
      "Warm travertine-toned double room offering acoustic comfort, Italian coffee station, and walkable access to every landmark.",
    roomType: "Double Bed",
    pricePerNight: 210,
    maxGuests: 2,
    sizeSqm: 31,
    viewType: "City View",
    amenities: ["Free WiFi", "Free Breakfast"],
    tags: ["walkable", "city-break", "breakfast-included"],
    images: [IMG.kingSuite, IMG.modernDouble, IMG.boutiqueWarm, IMG.classicSuite],
    rating: 4.7,
    reviewCount: 58,
    isAvailable: true,
  },

  // Barcelona (3 rooms)
  {
    _id: "67a200000000000000000214",
    hotel: "67a100000000000000000106",
    title: "Barceloneta Rooftop Sea Suite",
    description:
      "Sunlit suite with crisp Mediterranean interiors, direct lift access to the rooftop plunge pool, and distant coastal horizon.",
    roomType: "Luxury Room",
    pricePerNight: 295,
    maxGuests: 3,
    sizeSqm: 50,
    viewType: "Sea View",
    amenities: ["Free WiFi", "Free Breakfast", "Pool Access", "Room Service"],
    tags: ["sea-view", "rooftop-pool", "design"],
    images: [IMG.seaSuite, IMG.poolResort, IMG.modernDouble, IMG.terraceRoom],
    rating: 4.8,
    reviewCount: 71,
    isAvailable: true,
  },
  {
    _id: "67a200000000000000000215",
    hotel: "67a100000000000000000106",
    title: "Montjuic Terrace Family Suite",
    description:
      "Expansive Catalan family suite opening to a wide sunlit terrace facing Montjuic hills, with two full sleeping zones.",
    roomType: "Family Suite",
    pricePerNight: 350,
    maxGuests: 5,
    sizeSqm: 74,
    viewType: "Mountain View",
    amenities: [
      "Free WiFi",
      "Free Breakfast",
      "Mountain View",
      "Pool Access",
    ],
    tags: ["family-friendly", "mountain-view", "terrace"],
    images: [IMG.terraceRoom, IMG.luxuryLiving, IMG.minimalTwin, IMG.poolResort],
    rating: 4.8,
    reviewCount: 39,
    isAvailable: true,
  },
  {
    _id: "67a200000000000000000216",
    hotel: "67a100000000000000000106",
    title: "Eixample Workation Loft",
    description:
      "Smartly designed urban studio with ergonomic desk, fast fiber Wi-Fi, rainfall shower, and 24-hour room service.",
    roomType: "Single Bed",
    pricePerNight: 118,
    maxGuests: 2,
    sizeSqm: 25,
    viewType: "City View",
    amenities: ["Free WiFi", "Room Service"],
    tags: ["budget-friendly", "workation", "central"],
    images: [IMG.cityLoft, IMG.cozySingle, IMG.minimalTwin, IMG.modernDouble],
    rating: 4.6,
    reviewCount: 44,
    isAvailable: true,
  },
];

const addDays = (baseDate, days) => {
  const d = new Date(baseDate.getTime());
  d.setUTCDate(d.getUTCDate() + days);
  return d;
};

const addMonths = (baseDate, monthsOffset, dayOfMonth = 12) => {
  return new Date(
    Date.UTC(
      baseDate.getUTCFullYear(),
      baseDate.getUTCMonth() + monthsOffset,
      Math.min(dayOfMonth, 26)
    )
  );
};

const buildSeedBookings = () => {
  const today = getTodayUtc();
  const roomById = new Map(ROOMS.map((r) => [r._id, r]));

  // 14 realistic bookings spread across the last 6 months (paid, pending, cancelled)
  // Carefully avoids blocking future dates on Istanbul rooms so live demo booking & AI queries have full availability
  const specs = [
    // Month -5
    {
      _id: "67a300000000000000000301",
      guest: "showcase_guest_elif",
      room: "67a200000000000000000201",
      checkIn: addMonths(today, -5, 8),
      nights: 3,
      guests: 2,
      status: "confirmed",
      isPaid: true,
      paymentMethod: "Demo Card",
      createdAt: addMonths(today, -5, 4),
    },
    {
      _id: "67a300000000000000000302",
      guest: "showcase_guest_marco",
      room: "67a200000000000000000209",
      checkIn: addMonths(today, -5, 19),
      nights: 4,
      guests: 2,
      status: "confirmed",
      isPaid: true,
      paymentMethod: "Demo Card",
      createdAt: addMonths(today, -5, 15),
    },
    // Month -4
    {
      _id: "67a300000000000000000303",
      guest: "showcase_guest_claire",
      room: "67a200000000000000000204",
      checkIn: addMonths(today, -4, 10),
      nights: 5,
      guests: 2,
      status: "confirmed",
      isPaid: true,
      paymentMethod: "Demo Card",
      createdAt: addMonths(today, -4, 6),
    },
    {
      _id: "67a300000000000000000304",
      guest: "showcase_guest_daniel",
      room: "67a200000000000000000213",
      checkIn: addMonths(today, -4, 21),
      nights: 3,
      guests: 2,
      status: "cancelled",
      isPaid: false,
      paymentMethod: "Pay at Hotel",
      createdAt: addMonths(today, -4, 17),
    },
    // Month -3
    {
      _id: "67a300000000000000000305",
      guest: "showcase_guest_elif",
      room: "67a200000000000000000207",
      checkIn: addMonths(today, -3, 7),
      nights: 4,
      guests: 2,
      status: "confirmed",
      isPaid: true,
      paymentMethod: "Demo Card",
      createdAt: addMonths(today, -3, 3),
    },
    {
      _id: "67a300000000000000000306",
      guest: "showcase_guest_marco",
      room: "67a200000000000000000215",
      checkIn: addMonths(today, -3, 18),
      nights: 4,
      guests: 4,
      status: "confirmed",
      isPaid: true,
      paymentMethod: "Demo Card",
      createdAt: addMonths(today, -3, 12),
    },
    // Month -2
    {
      _id: "67a300000000000000000307",
      guest: "showcase_guest_claire",
      room: "67a200000000000000000206",
      checkIn: addMonths(today, -2, 6),
      nights: 5,
      guests: 5,
      status: "confirmed",
      isPaid: true,
      paymentMethod: "Demo Card",
      createdAt: addMonths(today, -2, 2),
    },
    {
      _id: "67a300000000000000000308",
      guest: "showcase_guest_daniel",
      room: "67a200000000000000000210",
      checkIn: addMonths(today, -2, 19),
      nights: 3,
      guests: 2,
      status: "confirmed",
      isPaid: true,
      paymentMethod: "Demo Card",
      createdAt: addMonths(today, -2, 14),
    },
    // Month -1
    {
      _id: "67a300000000000000000309",
      guest: "showcase_guest_elif",
      room: "67a200000000000000000214",
      checkIn: addDays(today, -14),
      nights: 7,
      guests: 2,
      status: "confirmed",
      isPaid: true,
      paymentMethod: "Demo Card",
      createdAt: addMonths(today, -1, 18),
    },
    {
      _id: "67a300000000000000000310",
      guest: "showcase_guest_marco",
      room: "67a200000000000000000208",
      checkIn: addDays(today, -11),
      nights: 6,
      guests: 1,
      status: "confirmed",
      isPaid: true,
      paymentMethod: "Demo Card",
      createdAt: addMonths(today, -1, 22),
    },
    // Current 30-day operational window (drives realistic occupancyRate & current month trend)
    {
      _id: "67a300000000000000000311",
      guest: "showcase_guest_claire",
      room: "67a200000000000000000203",
      checkIn: addDays(today, -10),
      nights: 7,
      guests: 4,
      status: "confirmed",
      isPaid: true,
      paymentMethod: "Demo Card",
      createdAt: addDays(today, -12),
    },
    {
      _id: "67a300000000000000000312",
      guest: "showcase_guest_daniel",
      room: "67a200000000000000000207",
      checkIn: addDays(today, -5),
      nights: 7,
      guests: 2,
      status: "pending",
      isPaid: false,
      paymentMethod: "Pay at Hotel",
      createdAt: addDays(today, -6),
    },
    {
      _id: "67a300000000000000000313",
      guest: "showcase_guest_elif",
      room: "67a200000000000000000209",
      checkIn: addDays(today, 2),
      nights: 6,
      guests: 2,
      status: "pending",
      isPaid: false,
      paymentMethod: "Pay at Hotel",
      createdAt: addDays(today, -2),
    },
    {
      _id: "67a300000000000000000314",
      guest: "showcase_guest_marco",
      room: "67a200000000000000000216",
      checkIn: addDays(today, 4),
      nights: 4,
      guests: 1,
      status: "cancelled",
      isPaid: false,
      paymentMethod: "Pay at Hotel",
      createdAt: addDays(today, -3),
    },
  ];

  return specs.map((spec, idx) => {
    const room = roomById.get(spec.room);
    const pricing = calculateStayPricing(room.pricePerNight, spec.nights);
    const checkOut = addDays(spec.checkIn, spec.nights);

    return {
      _id: new mongoose.Types.ObjectId(spec._id),
      user: spec.guest,
      room: spec.room,
      hotel: room.hotel,
      checkInDate: spec.checkIn,
      checkOutDate: checkOut,
      nights: pricing.nights,
      subtotal: pricing.subtotal,
      taxAmount: pricing.taxAmount,
      totalPrice: pricing.totalPrice,
      guests: spec.guests,
      status: spec.status,
      paymentMethod: spec.paymentMethod,
      isPaid: spec.isPaid,
      transactionId: spec.isPaid
        ? `STAY-SEED-${String(idx + 1).padStart(4, "0")}`
        : null,
      paidAt: spec.isPaid ? spec.createdAt : null,
      cancelledAt: spec.status === "cancelled" ? spec.createdAt : null,
      demoSessionId: null,
      expiresAt: null,
      createdAt: spec.createdAt,
      updatedAt: spec.createdAt,
    };
  });
};

const runSeed = async () => {
  const isReset = process.argv.includes("--reset");
  await connectDB();

  try {
    if (isReset) {
      const showcaseHotelIds = HOTELS.map((h) => h._id);
      const showcaseRoomIds = ROOMS.map((r) => r._id);
      const showcaseBookingIds = Array.from({ length: 14 }, (_, idx) =>
        new mongoose.Types.ObjectId(
          `67a300000000000000000${301 + idx}`
        )
      );

      await Booking.deleteMany({ _id: { $in: showcaseBookingIds } });
      await Room.deleteMany({
        _id: { $in: showcaseRoomIds.map((id) => new mongoose.Types.ObjectId(id)) },
      });
      await Hotel.deleteMany({
        $or: [
          { isDemoShowcase: true },
          {
            _id: {
              $in: showcaseHotelIds.map((id) => new mongoose.Types.ObjectId(id)),
            },
          },
        ],
      });
      console.log("Reset existing StayAI showcase records.");
    }

    // 1. Upsert showcase owner & realistic showcase guests
    await User.findByIdAndUpdate(
      SHOWCASE_OWNER_ID,
      {
        $set: {
          username: "StayAI Hospitality Group",
          email: "owner@stayai.demo",
          image:
            "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=200&q=80",
          role: "hotelOwner",
          isDemo: false,
          demoSessionId: null,
          recentSearchedCities: ["Istanbul", "Antalya", "Paris"],
        },
      },
      { upsert: true, new: true }
    );

    for (const guest of SHOWCASE_GUESTS) {
      await User.findByIdAndUpdate(
        guest._id,
        { $set: guest },
        { upsert: true, new: true }
      );
    }

    // 2. Upsert 6 showcase hotels
    for (const hotel of HOTELS) {
      const { _id, ...hotelFields } = hotel;
      await Hotel.findByIdAndUpdate(
        new mongoose.Types.ObjectId(_id),
        { $set: hotelFields },
        { upsert: true, new: true }
      );
    }

    // 3. Upsert 16 showcase rooms
    for (const room of ROOMS) {
      const { _id, ...roomFields } = room;
      await Room.findByIdAndUpdate(
        new mongoose.Types.ObjectId(_id),
        { $set: roomFields },
        { upsert: true, new: true }
      );
    }

    // 4. Upsert 14 showcase bookings (preserve exact historical createdAt via collection replaceOne)
    const seedBookings = buildSeedBookings();
    for (const booking of seedBookings) {
      await Booking.collection.replaceOne({ _id: booking._id }, booking, {
        upsert: true,
      });
    }

    console.log(
      `StayAI seed complete: ${HOTELS.length} hotels, ${ROOMS.length} rooms, ${seedBookings.length} bookings across 6 cities.`
    );
  } finally {
    await mongoose.disconnect();
  }
};

runSeed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
