const rateCache = new Map<string, { rate: number; fetchedAt: number }>();
const CACHE_TTL_MS = 1000 * 60 * 60; // 1 hour

export async function fetchExchangeRate(
  fromCurrency: string,
  toCurrency: string
): Promise<{ rate: number; available: boolean; source: string }> {
  const from = fromCurrency.toUpperCase();
  const to = toCurrency.toUpperCase();

  if (from === to) {
    return { rate: 1, available: true, source: "identity" };
  }

  const cacheKey = `${from}_${to}`;
  const cached = rateCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return { rate: cached.rate, available: true, source: "frankfurter-cache" };
  }

  const baseUrl =
    process.env.EXCHANGE_RATE_API_URL?.trim() || "https://api.frankfurter.app";

  try {
    const res = await fetch(
      `${baseUrl}/latest?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (res.ok) {
      const json = await res.json();
      const rate = json.rates?.[to];
      if (typeof rate === "number" && rate > 0) {
        rateCache.set(cacheKey, { rate, fetchedAt: Date.now() });
        return { rate, available: true, source: "frankfurter" };
      }
    }
  } catch (err) {
    console.warn("[exchange-rate] Fetch failed:", err);
  }

  return { rate: 1, available: false, source: "unavailable" };
}
