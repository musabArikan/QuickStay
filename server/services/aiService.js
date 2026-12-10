import { GoogleGenAI } from "@google/genai";
import Room, { ROOM_VIEW_TYPES } from "../models/Room.js";
import Hotel from "../models/Hotel.js";
import {
  calculateStayPricing,
  getConflictingRoomIds,
  getTodayUtc,
  validateDateRange,
} from "../utils/availability.js";
import { computeOwnerDashboardAnalytics } from "../controllers/bookingController.js";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const KNOWN_AMENITIES = [
  "Free WiFi",
  "Free Breakfast",
  "Room Service",
  "Mountain View",
  "Pool Access",
];
const KNOWN_ROOM_TYPES = [
  "Single Bed",
  "Double Bed",
  "Luxury Room",
  "Family Suite",
];

const CITY_ALIASES = {
  istanbul: "Istanbul",
  "i̇stanbul": "Istanbul",
  antalya: "Antalya",
  bodrum: "Bodrum",
  paris: "Paris",
  rome: "Rome",
  roma: "Rome",
  barcelona: "Barcelona",
  barselona: "Barcelona",
};

const getGeminiKey = () =>
  (process.env.GEMINI_KEY || process.env.GEMINI_API_KEY || "").trim();

const getGeminiModel = () =>
  (process.env.GEMINI_MODEL || DEFAULT_MODEL).trim();

let cachedClient = null;
let cachedKey = "";

const getGeminiClient = () => {
  const apiKey = getGeminiKey();
  if (!apiKey) return null;
  if (cachedClient && cachedKey === apiKey) return cachedClient;
  cachedKey = apiKey;
  cachedClient = new GoogleGenAI({ apiKey });
  return cachedClient;
};

const extractJsonFromText = (rawText) => {
  if (!rawText || typeof rawText !== "string") return null;
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    try {
      return JSON.parse(fenced);
    } catch {
      const start = fenced.indexOf("{");
      const end = fenced.lastIndexOf("}");
      if (start >= 0 && end > start) {
        try {
          return JSON.parse(fenced.slice(start, end + 1));
        } catch {
          return null;
        }
      }
      return null;
    }
  }
};

const callGeminiStructuredJson = async ({
  systemInstruction,
  prompt,
  jsonSchema,
  temperature = 0.2,
}) => {
  const ai = getGeminiClient();
  const model = getGeminiModel();
  if (!ai) {
    return { ok: false, model, reason: "GEMINI_KEY is not configured" };
  }

  try {
    const interaction = await ai.interactions.create({
      model,
      input: prompt,
      system_instruction: systemInstruction,
      store: false,
      generation_config: { temperature },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: jsonSchema,
      },
    });

    const rawText = interaction?.output_text || null;
    const parsed = extractJsonFromText(rawText);
    if (!parsed || typeof parsed !== "object") {
      return { ok: false, model, reason: "Invalid JSON structure from model" };
    }

    return { ok: true, model, data: parsed };
  } catch (error) {
    console.warn("Gemini structured call fallback:", error.message);
    return { ok: false, model, reason: error.message };
  }
};

const detectLanguage = (text) => {
  const lower = text.toLowerCase();
  if (
    /[ğüşıöçİ]/.test(text) ||
    /\b(oda|kişi|gecelik|dolar|altı|üstü|manzaralı|kahvaltı|havuz|öner|istiyorum|için|tatil|otel)\b/i.test(
      lower
    )
  ) {
    return "tr";
  }
  return "en";
};

const normalizeCityName = (rawCity, availableCities = []) => {
  if (!rawCity || typeof rawCity !== "string") return null;
  const cleaned = rawCity
    .trim()
    .toLocaleLowerCase("tr-TR")
    .replace(/['’]?(da|de|ta|te|ya|ye|a|e)$/i, "")
    .trim();

  if (CITY_ALIASES[cleaned]) return CITY_ALIASES[cleaned];

  const lowerClean = rawCity.trim().toLowerCase();
  if (CITY_ALIASES[lowerClean]) return CITY_ALIASES[lowerClean];

  for (const city of availableCities) {
    if (
      city.toLowerCase() === lowerClean ||
      city.toLowerCase() === cleaned ||
      lowerClean.includes(city.toLowerCase())
    ) {
      return city;
    }
  }
  return null;
};

const parseIntentDeterministically = (query, availableCities = []) => {
  const language = detectLanguage(query);
  const lowerTr = query.toLocaleLowerCase("tr-TR");
  const lowerEn = query.toLowerCase();

  let city = null;
  for (const [alias, canonical] of Object.entries(CITY_ALIASES)) {
    if (lowerTr.includes(alias) || lowerEn.includes(alias)) {
      city = canonical;
      break;
    }
  }
  if (!city) {
    for (const c of availableCities) {
      if (lowerEn.includes(c.toLowerCase())) {
        city = c;
        break;
      }
    }
  }

  // Guests
  let guests = null;
  const guestsMatch =
    /(\d{1,2})\s*(?:kişi|kişilik|misafir|yetişkin|guest|guests|people|person|adults?)/i.exec(
      query
    );
  if (guestsMatch) {
    const val = parseInt(guestsMatch[1], 10);
    if (val >= 1 && val <= 12) guests = val;
  } else if (/\b(aile|family)\b/i.test(lowerTr)) {
    guests = 4;
  } else if (/\b(çift|couple|romantik|romantic)\b/i.test(lowerTr)) {
    guests = 2;
  }

  // Max price per night
  let maxPricePerNight = null;
  const pricePatterns = [
    /(?:under|below|max|up to|<=?)\s*\$?\s*(\d{2,4})/i,
    /\$\s*(\d{2,4})\s*(?:or less|under|max|altı|ve altı)?/i,
    /(\d{2,4})\s*(?:\$|usd|dolar|dollars?)\s*(?:altı|ve altı|under|max|below)?/i,
    /(\d{2,4})\s*(?:altı|ve altı|bütçe)/i,
  ];
  for (const rx of pricePatterns) {
    const match = rx.exec(query);
    if (match) {
      const val = parseInt(match[1], 10);
      if (val >= 40 && val <= 5000) {
        maxPricePerNight = val;
        break;
      }
    }
  }

  // View type
  let viewType = null;
  if (/(deniz|boğaz|bosphorus|sea view|ocean|waterfront)/i.test(lowerTr)) {
    viewType = "Sea View";
  } else if (/(dağ manzar|mountain view)/i.test(lowerTr)) {
    viewType = "Mountain View";
  } else if (/(havuz manzar|pool view)/i.test(lowerTr)) {
    viewType = "Pool View";
  } else if (/(bahçe|garden view)/i.test(lowerTr)) {
    viewType = "Garden View";
  } else if (/(şehir manzar|city view|skyline)/i.test(lowerTr)) {
    viewType = "City View";
  }

  // Amenities
  const requiredAmenities = [];
  if (/(kahvalt|breakfast)/i.test(lowerTr)) {
    requiredAmenities.push("Free Breakfast");
  }
  if (/(havuz|pool)/i.test(lowerTr)) {
    requiredAmenities.push("Pool Access");
  }
  if (/(wi-?fi|internet)/i.test(lowerTr)) {
    requiredAmenities.push("Free WiFi");
  }
  if (/(oda servis|room service)/i.test(lowerTr)) {
    requiredAmenities.push("Room Service");
  }
  if (/(dağ|mountain)/i.test(lowerTr)) {
    requiredAmenities.push("Mountain View");
  }

  // Room type
  let roomType = null;
  if (/(aile|family suite)/i.test(lowerTr)) {
    roomType = "Family Suite";
  } else if (/(lüks|luxury|süit|suite)/i.test(lowerTr)) {
    roomType = "Luxury Room";
  } else if (/(tek kişilik|single bed|solo)/i.test(lowerTr)) {
    roomType = "Single Bed";
  } else if (/(çift kişilik|double bed)/i.test(lowerTr)) {
    roomType = "Double Bed";
  }

  // Explicit ISO dates in query
  const isoDates = query.match(/\b\d{4}-\d{2}-\d{2}\b/g) || [];
  let checkInDate = isoDates[0] || null;
  let checkOutDate = isoDates[1] || null;

  return {
    language,
    city,
    checkInDate,
    checkOutDate,
    guests,
    maxPricePerNight,
    requiredAmenities,
    roomType,
    viewType,
  };
};

const INTENT_JSON_SCHEMA = {
  type: "object",
  properties: {
    language: { type: "string", enum: ["tr", "en"] },
    city: { type: ["string", "null"] },
    checkInDate: { type: ["string", "null"] },
    checkOutDate: { type: ["string", "null"] },
    guests: { type: ["integer", "null"] },
    maxPricePerNight: { type: ["number", "null"] },
    requiredAmenities: {
      type: "array",
      items: { type: "string", enum: KNOWN_AMENITIES },
    },
    roomType: {
      type: ["string", "null"],
      enum: [...KNOWN_ROOM_TYPES, null],
    },
    viewType: {
      type: ["string", "null"],
      enum: [...ROOM_VIEW_TYPES, null],
    },
  },
  required: ["language", "requiredAmenities"],
};

const RANKING_JSON_SCHEMA = {
  type: "object",
  properties: {
    summary: { type: "string" },
    recommendations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          roomId: { type: "string" },
          matchScore: { type: "integer" },
          whyThisRoom: { type: "string" },
          matchedHighlights: {
            type: "array",
            items: { type: "string" },
          },
        },
        required: ["roomId", "matchScore", "whyThisRoom", "matchedHighlights"],
      },
    },
  },
  required: ["summary", "recommendations"],
};

const OWNER_INSIGHTS_SCHEMA = {
  type: "object",
  properties: {
    headline: { type: "string" },
    insights: {
      type: "array",
      items: {
        type: "object",
        properties: {
          category: {
            type: "string",
            enum: ["pricing", "occupancy", "collections", "inventory"],
          },
          title: { type: "string" },
          metricContext: { type: "string" },
          action: { type: "string" },
        },
        required: ["category", "title", "metricContext", "action"],
      },
    },
  },
  required: ["headline", "insights"],
};

const LISTING_COPY_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    description: { type: "string" },
    suggestedTags: {
      type: "array",
      items: { type: "string" },
    },
  },
  required: ["title", "description", "suggestedTags"],
};

const formatDateIso = (date) => date.toISOString().split("T")[0];

const buildDefaultStayWindow = () => {
  const today = getTodayUtc();
  const checkIn = new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000);
  const checkOut = new Date(today.getTime() + 4 * 24 * 60 * 60 * 1000);
  return {
    checkInDate: formatDateIso(checkIn),
    checkOutDate: formatDateIso(checkOut),
    checkIn,
    checkOut,
    nights: 2,
    isEstimatedDates: true,
  };
};

const scoreCandidateDeterministically = (room, intent) => {
  let score = 68;
  if (
    intent.city &&
    room.hotel?.city?.toLowerCase() === intent.city.toLowerCase()
  ) {
    score += 12;
  }
  if (intent.viewType && room.viewType === intent.viewType) {
    score += 8;
  }
  if (intent.roomType && room.roomType === intent.roomType) {
    score += 5;
  }
  if (
    intent.maxPricePerNight &&
    room.pricePerNight <= intent.maxPricePerNight
  ) {
    const savingsRatio =
      (intent.maxPricePerNight - room.pricePerNight) / intent.maxPricePerNight;
    score += Math.min(7, Math.round(savingsRatio * 12) + 3);
  }
  const reqAm = intent.requiredAmenities || [];
  if (reqAm.length > 0) {
    const matched = reqAm.filter((a) => (room.amenities || []).includes(a));
    score += Math.round((matched.length / reqAm.length) * 6);
  }
  score += Math.round(((room.rating || 4.5) - 4.0) * 4);
  return Math.max(60, Math.min(99, score));
};

const buildDeterministicWhy = (room, intent, pricing) => {
  const isTr = intent.language === "tr";
  const parts = [];

  if (room.hotel?.city) {
    parts.push(
      isTr
        ? `${room.hotel.city} lokasyonunda ${room.hotel.name} bünyesinde`
        : `Located at ${room.hotel.name} in ${room.hotel.city}`
    );
  }
  if (room.viewType) {
    parts.push(isTr ? `${room.viewType} seçeneği` : `${room.viewType}`);
  }
  if (room.maxGuests) {
    parts.push(
      isTr
        ? `${room.maxGuests} kişiye kadar kapasite`
        : `up to ${room.maxGuests} guests`
    );
  }
  parts.push(
    isTr
      ? `gecelik $${room.pricePerNight} (${pricing.nights} gece vergi dahil toplam $${pricing.totalPrice})`
      : `$${room.pricePerNight}/night ($${pricing.totalPrice} total incl. taxes for ${pricing.nights} nights)`
  );

  return isTr
    ? `${parts.join(", ")} ile kriterlerinizle doğrudan örtüşüyor.`
    : `${parts.join(", ")} — directly matched to your verified criteria.`;
};

export const runConciergeSearch = async ({ query, demoSessionId = null }) => {
  const cleanedQuery = typeof query === "string" ? query.trim() : "";
  if (cleanedQuery.length < 3 || cleanedQuery.length > 400) {
    const err = new Error("Query must be between 3 and 400 characters");
    err.statusCode = 400;
    throw err;
  }

  const availableCities = (await Hotel.distinct("city")).sort();
  const todayIso = formatDateIso(getTodayUtc());
  const deterministicIntent = parseIntentDeterministically(
    cleanedQuery,
    availableCities
  );

  // Pre-stage: Extract structured intent via Gemini (merged safely with deterministic fallback)
  let aiUsed = false;
  let modelUsed = getGeminiModel();

  const intentCall = await callGeminiStructuredJson({
    systemInstruction:
      "You extract structured hotel search filters from Turkish or English natural language requests. Never invent cities outside the provided list if a match exists. Resolve relative dates using today's UTC date. Return null for unspecified fields.",
    prompt: JSON.stringify({
      todayUtc: todayIso,
      availableCities,
      validRoomTypes: KNOWN_ROOM_TYPES,
      validViewTypes: ROOM_VIEW_TYPES,
      validAmenities: KNOWN_AMENITIES,
      userQuery: cleanedQuery,
    }),
    jsonSchema: INTENT_JSON_SCHEMA,
    temperature: 0.1,
  });

  const mergedIntent = { ...deterministicIntent };
  if (intentCall.ok && intentCall.data) {
    aiUsed = true;
    const d = intentCall.data;
    if (d.language === "tr" || d.language === "en") {
      mergedIntent.language = d.language;
    }
    const aiCity = normalizeCityName(d.city, availableCities);
    if (aiCity) mergedIntent.city = aiCity;

    if (d.checkInDate && d.checkOutDate) {
      const check = validateDateRange(d.checkInDate, d.checkOutDate);
      if (check.valid) {
        mergedIntent.checkInDate = formatDateIso(check.checkIn);
        mergedIntent.checkOutDate = formatDateIso(check.checkOut);
      }
    }
    if (Number.isInteger(d.guests) && d.guests >= 1 && d.guests <= 12) {
      mergedIntent.guests = d.guests;
    }
    if (
      typeof d.maxPricePerNight === "number" &&
      d.maxPricePerNight >= 30 &&
      d.maxPricePerNight <= 10000
    ) {
      mergedIntent.maxPricePerNight = d.maxPricePerNight;
    }
    if (Array.isArray(d.requiredAmenities) && d.requiredAmenities.length > 0) {
      const validAm = d.requiredAmenities.filter((a) =>
        KNOWN_AMENITIES.includes(a)
      );
      mergedIntent.requiredAmenities = Array.from(
        new Set([...mergedIntent.requiredAmenities, ...validAm])
      );
    }
    if (d.roomType && KNOWN_ROOM_TYPES.includes(d.roomType)) {
      mergedIntent.roomType = d.roomType;
    }
    if (d.viewType && ROOM_VIEW_TYPES.includes(d.viewType)) {
      mergedIntent.viewType = d.viewType;
    }
  }

  // Validate stay dates (use explicit valid dates if given, else default 2-night window for availability & price estimate)
  let stayWindow;
  if (mergedIntent.checkInDate && mergedIntent.checkOutDate) {
    const validated = validateDateRange(
      mergedIntent.checkInDate,
      mergedIntent.checkOutDate
    );
    if (validated.valid) {
      stayWindow = {
        checkInDate: formatDateIso(validated.checkIn),
        checkOutDate: formatDateIso(validated.checkOut),
        checkIn: validated.checkIn,
        checkOut: validated.checkOut,
        nights: validated.nights,
        isEstimatedDates: false,
      };
    } else {
      stayWindow = buildDefaultStayWindow();
    }
  } else {
    stayWindow = buildDefaultStayWindow();
  }

  // STAGE 1: Deterministic MongoDB Filtering + Real Availability Check
  const allAvailableRooms = await Room.find({ isAvailable: true })
    .populate({
      path: "hotel",
      populate: { path: "owner", select: "username image" },
    })
    .lean();

  const conflictingIds = await getConflictingRoomIds({
    roomIds: allAvailableRooms.map((r) => String(r._id)),
    checkIn: stayWindow.checkIn,
    checkOut: stayWindow.checkOut,
    demoSessionId,
  });

  const dateVerifiedRooms = allAvailableRooms.filter(
    (room) => room.hotel && !conflictingIds.has(String(room._id))
  );

  const applyFilter = (rooms, { strictView = true, strictRoomType = true, strictAmenities = true, priceMargin = 1.0 }) => {
    return rooms.filter((room) => {
      if (
        mergedIntent.city &&
        room.hotel.city.toLowerCase() !== mergedIntent.city.toLowerCase()
      ) {
        return false;
      }
      if (
        mergedIntent.guests &&
        (room.maxGuests || 2) < mergedIntent.guests
      ) {
        return false;
      }
      if (
        mergedIntent.maxPricePerNight &&
        room.pricePerNight > mergedIntent.maxPricePerNight * priceMargin
      ) {
        return false;
      }
      if (strictView && mergedIntent.viewType && room.viewType !== mergedIntent.viewType) {
        return false;
      }
      if (
        strictRoomType &&
        mergedIntent.roomType &&
        room.roomType !== mergedIntent.roomType
      ) {
        return false;
      }
      if (strictAmenities && mergedIntent.requiredAmenities.length > 0) {
        const roomAmenities = room.amenities || [];
        const hasAll = mergedIntent.requiredAmenities.every((am) =>
          roomAmenities.includes(am)
        );
        if (!hasAll) return false;
      }
      return true;
    });
  };

  let relaxedFilter = false;
  let candidates = applyFilter(dateVerifiedRooms, {
    strictView: true,
    strictRoomType: true,
    strictAmenities: true,
    priceMargin: 1.0,
  });

  if (candidates.length === 0) {
    relaxedFilter = true;
    candidates = applyFilter(dateVerifiedRooms, {
      strictView: false,
      strictRoomType: false,
      strictAmenities: false,
      priceMargin: 1.15,
    });
  }

  if (candidates.length === 0 && mergedIntent.city) {
    candidates = dateVerifiedRooms.filter(
      (room) =>
        room.hotel.city.toLowerCase() === mergedIntent.city.toLowerCase() &&
        (!mergedIntent.guests || (room.maxGuests || 2) >= mergedIntent.guests)
    );
  }

  // No verified rooms available at all for query
  if (candidates.length === 0) {
    const isTr = mergedIntent.language === "tr";
    return {
      success: true,
      aiPowered: aiUsed,
      model: modelUsed,
      language: mergedIntent.language,
      parsedIntent: {
        ...mergedIntent,
        checkInDate: stayWindow.checkInDate,
        checkOutDate: stayWindow.checkOutDate,
        nights: stayWindow.nights,
        isEstimatedDates: stayWindow.isEstimatedDates,
      },
      relaxedFilter,
      totalCandidates: 0,
      summary: isTr
        ? "Seçtiğiniz tarihler ve kriterler için veritabanımızda müsait oda bulunamadı. Farklı tarih aralığı veya esnek bütçe ile yeniden deneyebilirsiniz."
        : "No verified available rooms matched those exact dates and criteria. Try adjusting your dates, city, or nightly budget.",
      recommendations: [],
    };
  }

  // Deterministically pre-score and cap top 10 verified rooms for Stage 2
  const enrichedCandidates = candidates
    .map((room) => {
      const pricing = calculateStayPricing(room.pricePerNight, stayWindow.nights);
      const deterministicScore = scoreCandidateDeterministically(
        room,
        mergedIntent
      );
      return { room, pricing, deterministicScore };
    })
    .sort((a, b) => b.deterministicScore - a.deterministicScore)
    .slice(0, 10);

  const verifiedMap = new Map(
    enrichedCandidates.map((entry) => [String(entry.room._id), entry])
  );

  // STAGE 2: Gemini Structured Output Ranking & Explanations (only over verified rooms)
  const compactCandidates = enrichedCandidates.map(({ room, pricing }) => ({
    roomId: String(room._id),
    title: room.title || room.roomType,
    hotelName: room.hotel.name,
    city: room.hotel.city,
    roomType: room.roomType,
    viewType: room.viewType,
    pricePerNight: room.pricePerNight,
    nights: pricing.nights,
    totalPrice: pricing.totalPrice,
    maxGuests: room.maxGuests,
    sizeSqm: room.sizeSqm,
    amenities: room.amenities,
    rating: room.rating,
    description: room.description,
  }));

  const isTr = mergedIntent.language === "tr";
  const rankingCall = await callGeminiStructuredJson({
    systemInstruction: `You are StayAI's hotel concierge. Select up to 3 best rooms STRICTLY from the provided verified_rooms list. Never invent roomIds, prices, or amenities. Respond in ${
      isTr ? "Turkish" : "English"
    } using clear, calm, practical hospitality language without buzzwords or emojis. Keep whyThisRoom concise (1-2 sentences).`,
    prompt: JSON.stringify({
      userQuery: cleanedQuery,
      parsedCriteria: mergedIntent,
      relaxedFilter,
      verified_rooms: compactCandidates,
    }),
    jsonSchema: RANKING_JSON_SCHEMA,
    temperature: 0.25,
  });

  const buildBookingUrl = (roomId) => {
    const params = new URLSearchParams();
    params.set("checkIn", stayWindow.checkInDate);
    params.set("checkOut", stayWindow.checkOutDate);
    params.set("guests", String(mergedIntent.guests || 2));
    return `/rooms/${roomId}?${params.toString()}`;
  };

  let finalRecommendations = [];
  let finalSummary = "";

  if (rankingCall.ok && rankingCall.data) {
    aiUsed = true;
    finalSummary = rankingCall.data.summary || "";
    const seen = new Set();

    for (const rec of rankingCall.data.recommendations || []) {
      const id = String(rec.roomId || "").trim();
      const verified = verifiedMap.get(id);
      if (!verified || seen.has(id)) continue;
      seen.add(id);

      const score = Number.isFinite(Number(rec.matchScore))
        ? Math.max(50, Math.min(99, Math.round(Number(rec.matchScore))))
        : verified.deterministicScore;

      finalRecommendations.push({
        roomId: id,
        matchScore: score,
        whyThisRoom:
          typeof rec.whyThisRoom === "string" && rec.whyThisRoom.trim()
            ? rec.whyThisRoom.trim()
            : buildDeterministicWhy(
                verified.room,
                mergedIntent,
                verified.pricing
              ),
        matchedHighlights: Array.isArray(rec.matchedHighlights)
          ? rec.matchedHighlights.slice(0, 4)
          : (verified.room.amenities || []).slice(0, 3),
        pricing: verified.pricing,
        bookingUrl: buildBookingUrl(id),
        room: verified.room,
      });

      if (finalRecommendations.length >= 3) break;
    }
  }

  // Deterministic fallback if Gemini was unavailable or returned no valid roomIds
  if (finalRecommendations.length === 0) {
    finalRecommendations = enrichedCandidates
      .slice(0, 3)
      .map(({ room, pricing, deterministicScore }) => {
        const id = String(room._id);
        return {
          roomId: id,
          matchScore: deterministicScore,
          whyThisRoom: buildDeterministicWhy(room, mergedIntent, pricing),
          matchedHighlights: [room.viewType, ...(room.amenities || [])]
            .filter(Boolean)
            .slice(0, 4),
          pricing,
          bookingUrl: buildBookingUrl(id),
          room,
        };
      });
  }

  if (!finalSummary) {
    finalSummary = isTr
      ? `${
          mergedIntent.city ? `${mergedIntent.city} için ` : ""
        }müsaitlik ve bütçe kontrolünden geçen en uygun ${
          finalRecommendations.length
        } oda listelendi.${
          relaxedFilter
            ? " Bazı tercihleriniz en yakın müsait alternatiflerle esnetildi."
            : ""
        }`
      : `Found ${finalRecommendations.length} verified available ${
          finalRecommendations.length === 1 ? "room" : "rooms"
        }${mergedIntent.city ? ` in ${mergedIntent.city}` : ""} matching your stay criteria.${
          relaxedFilter
            ? " Some optional filters were broadened to show the closest available matches."
            : ""
        }`;
  }

  return {
    success: true,
    aiPowered: aiUsed,
    model: modelUsed,
    language: mergedIntent.language,
    parsedIntent: {
      ...mergedIntent,
      checkInDate: stayWindow.checkInDate,
      checkOutDate: stayWindow.checkOutDate,
      nights: stayWindow.nights,
      isEstimatedDates: stayWindow.isEstimatedDates,
    },
    relaxedFilter,
    totalCandidates: candidates.length,
    summary: finalSummary,
    recommendations: finalRecommendations,
  };
};

export const generateOwnerInsights = async ({ user, language = "en" }) => {
  const lang = language === "tr" ? "tr" : "en";
  const { hotels, dashboardData } = await computeOwnerDashboardAnalytics(user);

  const metricsSummary = {
    managedHotelsCount: hotels.length,
    cities: Array.from(new Set(hotels.map((h) => h.city))),
    totalRooms: dashboardData.totalRooms,
    activeBookings: dashboardData.activeBookings,
    cancelledBookings: dashboardData.cancelledBookings,
    collectedRevenueUsd: dashboardData.collectedRevenue,
    pendingRevenueUsd: dashboardData.pendingRevenue,
    occupancyRatePct: dashboardData.occupancyRate,
    adrUsd: dashboardData.adr,
    revparUsd: dashboardData.revpar,
    revenueByRoomType: dashboardData.revenueByRoomType,
    monthlyRevenue: dashboardData.monthlyRevenue,
  };

  const aiCall = await callGeminiStructuredJson({
    systemInstruction: `You are a hospitality revenue analyst for StayAI. Analyze the provided verified hotel KPIs and return exactly 3 concrete, actionable operational insights in ${
      lang === "tr" ? "Turkish" : "English"
    }. Only cite numbers present in the metrics JSON. Avoid fluff, buzzwords, and emojis.`,
    prompt: JSON.stringify(metricsSummary),
    jsonSchema: OWNER_INSIGHTS_SCHEMA,
    temperature: 0.25,
  });

  if (
    aiCall.ok &&
    aiCall.data?.headline &&
    Array.isArray(aiCall.data?.insights) &&
    aiCall.data.insights.length > 0
  ) {
    return {
      success: true,
      aiPowered: true,
      model: aiCall.model,
      language: lang,
      headline: aiCall.data.headline,
      insights: aiCall.data.insights.slice(0, 3),
      metricsSnapshot: {
        collectedRevenue: dashboardData.collectedRevenue,
        pendingRevenue: dashboardData.pendingRevenue,
        occupancyRate: dashboardData.occupancyRate,
        adr: dashboardData.adr,
      },
    };
  }

  // Deterministic analytics fallback
  const topCategory = dashboardData.revenueByRoomType[0];
  const isTr = lang === "tr";

  const fallbackInsights = [
    {
      category: "collections",
      title: isTr ? "Bekleyen Tahsilatları Önceliklendirin" : "Accelerate Pending Collections",
      metricContext: isTr
        ? `$${dashboardData.pendingRevenue} bekleyen, $${dashboardData.collectedRevenue} tahsil edilmiş gelir.`
        : `$${dashboardData.pendingRevenue} pending vs. $${dashboardData.collectedRevenue} collected revenue.`,
      action: isTr
        ? "Otelde ödeme seçili yaklaşan rezervasyonlara check-in öncesi ön ödeme hatırlatması göndererek nakit akışını hızlandırın."
        : "Prompt upcoming Pay-at-Hotel guests with pre-arrival digital checkout to reduce no-show risk and lock in revenue.",
    },
    {
      category: "occupancy",
      title: isTr ? "30 Günlük Doluluk ve RevPAR Dengesi" : "30-Day Occupancy & RevPAR Optimization",
      metricContext: isTr
        ? `Doluluk oranı %${dashboardData.occupancyRate}, ADR $${dashboardData.adr}, RevPAR $${dashboardData.revpar}.`
        : `Occupancy at ${dashboardData.occupancyRate}%, ADR $${dashboardData.adr}, RevPAR $${dashboardData.revpar}.`,
      action: isTr
        ? "Hafta içi boş kalan gecelerde 2+ gece konaklamalara kahvaltı dahil paket sunarak ADR'yi koruyup doluluğu artırın."
        : "Introduce 2+ night weekday packages with complimentary breakfast to lift occupancy without discounting headline ADR.",
    },
    {
      category: "pricing",
      title: isTr ? "En Yüksek Gelirli Oda Segmentine Odaklanın" : "Capitalize on Top-Performing Room Category",
      metricContext: topCategory
        ? isTr
          ? `${topCategory.roomType} segmenti ${topCategory.bookings} rezervasyonla $${topCategory.totalRevenue} üretti.`
          : `${topCategory.roomType} leads with $${topCategory.totalRevenue} across ${topCategory.bookings} bookings.`
        : isTr
          ? `Toplam ${dashboardData.totalRooms} oda aktif envanterde.`
          : `${dashboardData.totalRooms} rooms currently in active inventory.`,
      action: isTr
        ? "Yüksek talep gören oda tiplerinde hafta sonu dinamik fiyatlandırma (+%8–12) uygulayarak net marjı büyütün."
        : "Apply modest weekend yield adjustments (+8–12%) on top-performing room categories during peak demand windows.",
    },
  ];

  return {
    success: true,
    aiPowered: false,
    model: getGeminiModel(),
    language: lang,
    headline: isTr
      ? `Portföyünüz $${dashboardData.collectedRevenue} tahsil edilmiş gelir, $${dashboardData.adr} ADR ve %${dashboardData.occupancyRate} doluluk ile çalışıyor.`
      : `Your portfolio currently tracks $${dashboardData.collectedRevenue} collected revenue, $${dashboardData.adr} ADR, and ${dashboardData.occupancyRate}% occupancy.`,
    insights: fallbackInsights,
    metricsSnapshot: {
      collectedRevenue: dashboardData.collectedRevenue,
      pendingRevenue: dashboardData.pendingRevenue,
      occupancyRate: dashboardData.occupancyRate,
      adr: dashboardData.adr,
    },
  };
};

export const generateRoomListingCopy = async ({
  roomType,
  city = "",
  hotelName = "",
  viewType = "City View",
  pricePerNight = 180,
  maxGuests = 2,
  sizeSqm = 32,
  amenities = [],
  language = "en",
}) => {
  const cleanRoomType =
    typeof roomType === "string" ? roomType.trim() : "";
  if (!cleanRoomType) {
    const err = new Error("roomType is required to generate listing copy");
    err.statusCode = 400;
    throw err;
  }

  const lang = language === "tr" ? "tr" : "en";
  const amenitiesList = Array.isArray(amenities)
    ? amenities.map((a) => String(a).trim()).filter(Boolean)
    : [];

  const aiCall = await callGeminiStructuredJson({
    systemInstruction: `Write a clean, grounded hotel room title and 2-3 sentence description in ${
      lang === "tr" ? "Turkish" : "English"
    }. Only mention amenities and attributes explicitly provided in the input. Keep tone calm, modern, and trustworthy — no clichés, no emojis, no exclamation marks.`,
    prompt: JSON.stringify({
      hotelName,
      city,
      roomType: cleanRoomType,
      viewType,
      pricePerNight,
      maxGuests,
      sizeSqm,
      amenities: amenitiesList,
    }),
    jsonSchema: LISTING_COPY_SCHEMA,
    temperature: 0.35,
  });

  if (aiCall.ok && aiCall.data?.title && aiCall.data?.description) {
    return {
      success: true,
      aiPowered: true,
      model: aiCall.model,
      title: aiCall.data.title.trim(),
      description: aiCall.data.description.trim(),
      suggestedTags: Array.isArray(aiCall.data.suggestedTags)
        ? aiCall.data.suggestedTags.slice(0, 5)
        : [],
    };
  }

  const isTr = lang === "tr";
  const amenityText =
    amenitiesList.length > 0 ? amenitiesList.join(", ") : isTr ? "temel konfor olanakları" : "essential guest comforts";

  return {
    success: true,
    aiPowered: false,
    model: getGeminiModel(),
    title: isTr
      ? `${city ? `${city} ` : ""}${viewType} ${cleanRoomType}`
      : `${city ? `${city} ` : ""}${viewType} ${cleanRoomType}`,
    description: isTr
      ? `${sizeSqm} m² genişliğindeki bu ${cleanRoomType}, ${maxGuests} misafire kadar konforlu konaklama ve ${viewType} sunar. ${amenityText} ile hem iş hem tatil konaklamaları için dengeli bir deneyim sağlar.`
      : `Spanning ${sizeSqm} sqm with ${viewType.toLowerCase()}, this ${cleanRoomType.toLowerCase()} comfortably hosts up to ${maxGuests} guests. Equipped with ${amenityText}, it is tailored for effortless leisure and business stays.`,
    suggestedTags: [
      viewType.toLowerCase().replace(/\s+/g, "-"),
      cleanRoomType.toLowerCase().replace(/\s+/g, "-"),
      ...(city ? [city.toLowerCase().replace(/\s+/g, "-")] : []),
    ].slice(0, 4),
  };
};
