const DAY_MS = 1000 * 60 * 60 * 24;
export const TAX_RATE = 0.12;

export const getTodayIso = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export const addDaysToIso = (isoStr, days) => {
  if (!isoStr) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoStr);
  if (!match) return "";
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days)
  );
  return date.toISOString().split("T")[0];
};

export const calculateNights = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;
  const start = new Date(`${checkIn.slice(0, 10)}T00:00:00Z`);
  const end = new Date(`${checkOut.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const diff = Math.round((end.getTime() - start.getTime()) / DAY_MS);
  return diff > 0 ? diff : 0;
};

export const calculatePricingBreakdown = (pricePerNight, nights) => {
  const rate = Number(pricePerNight) || 0;
  const validNights = Math.max(0, Number(nights) || 0);
  const subtotal = Number((rate * validNights).toFixed(2));
  const taxAmount = Number((subtotal * TAX_RATE).toFixed(2));
  const totalPrice = Number((subtotal + taxAmount).toFixed(2));
  return { nights: validNights, pricePerNight: rate, subtotal, taxAmount, totalPrice };
};

export const formatShortDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
};

export const formatMoney = (amount, currency = "$") => {
  const num = Number(amount) || 0;
  return `${currency}${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};
