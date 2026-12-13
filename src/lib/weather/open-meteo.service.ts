import type { WeatherDayForecast, WeatherForecastResult } from "@/types/trip";

const WMO_LABELS: Record<number, string> = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Moderate drizzle",
  55: "Dense drizzle",
  61: "Slight rain",
  63: "Moderate rain",
  65: "Heavy rain",
  71: "Slight snow",
  73: "Moderate snow",
  75: "Heavy snow",
  80: "Rain showers",
  81: "Moderate showers",
  82: "Violent showers",
  95: "Thunderstorm",
};

export function decodeWmoWeatherCode(code: number): { label: string; isRainy: boolean } {
  const label = WMO_LABELS[code] ?? "Variable conditions";
  const isRainy = code >= 51;
  return { label, isRainy };
}

export async function fetchWeatherForecast(params: {
  latitude: number;
  longitude: number;
  startDate: string;
  endDate: string;
}): Promise<WeatherForecastResult> {
  const baseUrl =
    process.env.OPEN_METEO_BASE_URL?.trim() || "https://api.open-meteo.com/v1";

  try {
    const start = new Date(params.startDate);
    const now = new Date();
    const daysAhead = Math.ceil((start.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    // Open-Meteo forecast supports up to 16 days ahead cleanly
    if (daysAhead <= 14) {
      const url = `${baseUrl}/forecast?latitude=${params.latitude}&longitude=${params.longitude}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&start_date=${params.startDate.slice(
        0,
        10
      )}&end_date=${params.endDate.slice(0, 10)}`;

      const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
      if (res.ok) {
        const json = await res.json();
        const dates: string[] = json.daily?.time ?? [];
        const maxTemps: number[] = json.daily?.temperature_2m_max ?? [];
        const minTemps: number[] = json.daily?.temperature_2m_min ?? [];
        const rainProbs: Array<number | null> =
          json.daily?.precipitation_probability_max ?? [];
        const codes: number[] = json.daily?.weather_code ?? [];

        if (dates.length > 0) {
          const daily: WeatherDayForecast[] = dates.map((d, idx) => {
            const code = codes[idx] ?? 0;
            const prob = rainProbs[idx] ?? null;
            const decoded = decodeWmoWeatherCode(code);
            return {
              date: d,
              tempMaxC: Math.round((maxTemps[idx] ?? 20) * 10) / 10,
              tempMinC: Math.round((minTemps[idx] ?? 12) * 10) / 10,
              precipitationProbability: prob,
              weatherCode: code,
              conditionLabel: decoded.label,
              isRainyRisk: decoded.isRainy || (prob !== null && prob >= 45),
            };
          });

          return {
            available: true,
            source: "open-meteo",
            message: "Live forecast from Open-Meteo",
            daily,
          };
        }
      }
    }

    // For dates beyond 16 days, query previous year's exact calendar window via Open-Meteo Archive API
    const prevStart = new Date(params.startDate);
    const prevEnd = new Date(params.endDate);
    prevStart.setUTCFullYear(prevStart.getUTCFullYear() - 1);
    prevEnd.setUTCFullYear(prevEnd.getUTCFullYear() - 1);

    const archiveUrl = `https://archive-api.open-meteo.com/v1/archive?latitude=${
      params.latitude
    }&longitude=${
      params.longitude
    }&start_date=${prevStart.toISOString().slice(0, 10)}&end_date=${prevEnd
      .toISOString()
      .slice(0, 10)}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`;

    const archiveRes = await fetch(archiveUrl, { signal: AbortSignal.timeout(7000) });
    if (archiveRes.ok) {
      const json = await archiveRes.json();
      const dates: string[] = json.daily?.time ?? [];
      const maxTemps: number[] = json.daily?.temperature_2m_max ?? [];
      const minTemps: number[] = json.daily?.temperature_2m_min ?? [];
      const precipSum: number[] = json.daily?.precipitation_sum ?? [];
      const codes: number[] = json.daily?.weather_code ?? [];

      if (dates.length > 0) {
        const startMs = new Date(params.startDate).getTime();
        const daily: WeatherDayForecast[] = dates.map((_, idx) => {
          const targetDate = new Date(startMs + idx * 86400000).toISOString().slice(0, 10);
          const code = codes[idx] ?? 1;
          const rainMm = precipSum[idx] ?? 0;
          const decoded = decodeWmoWeatherCode(code);
          return {
            date: targetDate,
            tempMaxC: Math.round((maxTemps[idx] ?? 22) * 10) / 10,
            tempMinC: Math.round((minTemps[idx] ?? 14) * 10) / 10,
            precipitationProbability: null,
            weatherCode: code,
            conditionLabel: `${decoded.label} (Seasonal Ref)`,
            isRainyRisk: decoded.isRainy || rainMm >= 3,
          };
        });

        return {
          available: true,
          source: "open-meteo",
          message:
            "Trip is >14 days out; showing prior-year Open-Meteo seasonal reference for these dates.",
          daily,
        };
      }
    }
  } catch (err) {
    console.warn("[open-meteo] Weather fetch failed:", err);
  }

  return {
    available: false,
    source: "unavailable",
    message: "Weather data temporarily unavailable from Open-Meteo.",
    daily: [],
  };
}
