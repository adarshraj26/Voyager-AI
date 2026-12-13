import { NextResponse } from "next/server";
import { fetchWeatherForecast } from "@/lib/weather/open-meteo.service";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));
  const startDate = searchParams.get("startDate") ?? "";
  const endDate = searchParams.get("endDate") ?? "";

  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !startDate || !endDate) {
    return NextResponse.json({ error: "Missing weather parameters" }, { status: 400 });
  }

  const forecast = await fetchWeatherForecast({
    latitude: lat,
    longitude: lng,
    startDate,
    endDate,
  });

  return NextResponse.json(forecast);
}
