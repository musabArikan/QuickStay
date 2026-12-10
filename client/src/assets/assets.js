import logo from "./logo.svg";
import heroImage from "./heroImage.png";
import regImage from "./regImage.jpg";
import roomImg1 from "./roomImg1.png";
import roomImg2 from "./roomImg2.png";
import roomImg3 from "./roomImg3.png";
import roomImg4 from "./roomImg4.png";
import exclusiveOfferCardImg2 from "./exclusiveOfferCardImg2.png";
import exclusiveOfferCardImg3 from "./exclusiveOfferCardImg3.png";
import addIcon from "./addIcon.svg";
import dashboardIcon from "./dashboardIcon.svg";
import listIcon from "./listIcon.svg";
import uploadArea from "./uploadArea.svg";
import totalBookingIcon from "./totalBookingIcon.svg";
import totalRevenueIcon from "./totalRevenueIcon.svg";
import closeIcon from "./closeIcon.svg";
import freeWifiIcon from "./freeWifiIcon.svg";
import freeBreakfastIcon from "./freeBreakfastIcon.svg";
import roomServiceIcon from "./roomServiceIcon.svg";
import mountainIcon from "./mountainIcon.svg";
import poolIcon from "./poolIcon.svg";

export const DEFAULT_ROOM_FALLBACK_IMAGE = roomImg1;

export const assets = {
  logo,
  heroImage,
  regImage,
  roomImg1,
  roomImg2,
  roomImg3,
  roomImg4,
  addIcon,
  dashboardIcon,
  listIcon,
  uploadArea,
  totalBookingIcon,
  totalRevenueIcon,
  closeIcon,
  freeWifiIcon,
  freeBreakfastIcon,
  roomServiceIcon,
  mountainIcon,
  poolIcon,
};

export const cities = [
  "Istanbul",
  "Antalya",
  "Bodrum",
  "Paris",
  "Rome",
  "Barcelona",
];

export const ROOM_TYPES = [
  "Single Bed",
  "Double Bed",
  "Luxury Room",
  "Family Suite",
];

export const VIEW_TYPES = [
  "Sea View",
  "City View",
  "Pool View",
  "Garden View",
  "Mountain View",
];

export const AMENITIES_LIST = [
  "Free WiFi",
  "Free Breakfast",
  "Pool Access",
  "Room Service",
  "Mountain View",
];

export const facilityIcons = {
  "Free WiFi": freeWifiIcon,
  "Free Breakfast": freeBreakfastIcon,
  "Room Service": roomServiceIcon,
  "Mountain View": mountainIcon,
  "Pool Access": poolIcon,
};

export const exclusiveOffers = [
  {
    _id: "offer-mediterranean",
    title: "Mediterranean Pool Escapes",
    description:
      "Verified beachfront and cliffside suites with complimentary daily breakfast across Antalya & Bodrum.",
    tag: "Complimentary Breakfast",
    badge: "Coastal Pick",
    image:
      "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1000&q=80",
    link: "/rooms?amenities=Pool%20Access,Free%20Breakfast",
  },
  {
    _id: "offer-istanbul-bosphorus",
    title: "Bosphorus Sea-View Stays",
    description:
      "Handpicked waterfront suites in Istanbul with flexible cancellation and transparent nightly pricing.",
    tag: "Free Cancellation",
    badge: "Istanbul",
    image: exclusiveOfferCardImg2,
    link: "/rooms?destination=Istanbul&viewType=Sea%20View",
  },
  {
    _id: "offer-europe-city",
    title: "European Boutique Breaks",
    description:
      "Central design-led rooms in Paris, Rome, and Barcelona tailored for weekend escapes and remote work.",
    tag: "Instant Confirmation",
    badge: "Europe",
    image: exclusiveOfferCardImg3,
    link: "/rooms?sort=rating",
  },
];

export const testimonials = [
  {
    id: 1,
    name: "Selin Demir",
    location: "Istanbul, Turkey",
    stay: "Bosphorus House Suites",
    image:
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80",
    rating: 5,
    review:
      "Real-time availability saved us hours of back-and-forth. We saw exact taxes upfront and booked our Karakoy suite in under a minute.",
  },
  {
    id: 2,
    name: "Marco Bellini",
    location: "Milan, Italy",
    stay: "Yalikavak Marina Retreat",
    image:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
    rating: 5,
    review:
      "StayAI Concierge narrowed down Bodrum sea-view suites under our budget with verified open dates. Everything matched the listing on arrival.",
  },
  {
    id: 3,
    name: "Claire Moreau",
    location: "Lyon, France",
    stay: "Casa Eixample & Sea",
    image:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80",
    rating: 5,
    review:
      "Clean side-by-side room comparison made choosing a family suite in Barcelona effortless. Managing check-in and payment in one view is seamless.",
  },
];

export const roomCommonData = [
  {
    title: "Verified Real-Time Availability",
    description:
      "Dates are validated directly against live property calendars to prevent double bookings.",
  },
  {
    title: "StayAI Hygiene & Quality Standards",
    description:
      "Every partner property follows inspected housekeeping and linen-sanitization protocols.",
  },
  {
    title: "Transparent Total Pricing",
    description:
      "Nightly rates and 12% taxes are calculated clearly before you confirm your stay.",
  },
  {
    title: "Flexible Cancellation",
    description:
      "Cancel eligible reservations directly from My Bookings with immediate calendar release.",
  },
];
