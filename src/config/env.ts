export interface IntegrationStatus {
  database: boolean;
  authSecret: boolean;
  googleOAuth: boolean;
  gemini: boolean;
  googleMapsServer: boolean;
  googleMapsClient: boolean;
  weather: boolean;
  exchangeRate: boolean;
  cloudinary: boolean;
}

export function getIntegrationStatus(): IntegrationStatus {
  return {
    database: Boolean(process.env.DATABASE_URL?.trim()),
    authSecret: Boolean(process.env.AUTH_SECRET?.trim()),
    googleOAuth: Boolean(
      process.env.AUTH_GOOGLE_ID?.trim() && process.env.AUTH_GOOGLE_SECRET?.trim()
    ),
    gemini: Boolean(process.env.GEMINI_API_KEY?.trim()),
    googleMapsServer: Boolean(process.env.GOOGLE_MAPS_SERVER_API_KEY?.trim()),
    googleMapsClient: Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim()),
    // Open-Meteo and Frankfurter are keyless public APIs by default
    weather: true,
    exchangeRate: true,
    cloudinary: Boolean(
      process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
        process.env.CLOUDINARY_API_KEY?.trim() &&
        process.env.CLOUDINARY_API_SECRET?.trim()
    ),
  };
}

export function getGeminiModelName(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
}

export function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL?.trim() || process.env.AUTH_URL?.trim() || "http://localhost:3000";
}
