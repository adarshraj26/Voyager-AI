import { CURRENCIES } from "@/lib/validation/trip.schema";

const CURRENCY_MAP = new Map<string, { symbol: string; name: string }>(
  CURRENCIES.map((c) => [c.code, { symbol: c.symbol, name: c.name }])
);

export function formatCurrency(amount: number, currencyCode = "INR"): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const locale = currencyCode === "INR" ? "en-IN" : "en-US";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
      maximumFractionDigits: 0,
    }).format(safeAmount);
  } catch {
    const fallback = CURRENCY_MAP.get(currencyCode)?.symbol ?? "₹";
    return `${fallback}${Math.round(safeAmount).toLocaleString(locale)}`;
  }
}

export function getCurrencySymbol(currencyCode = "INR"): string {
  return CURRENCY_MAP.get(currencyCode)?.symbol ?? currencyCode;
}

