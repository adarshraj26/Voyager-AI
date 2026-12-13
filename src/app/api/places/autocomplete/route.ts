import { NextResponse } from "next/server";
import { autocompleteDestination } from "@/lib/google-maps/places.service";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q") ?? "";
  if (query.trim().length < 2) {
    return NextResponse.json({ suggestions: [], source: "open-meteo-geocoding" });
  }

  const result = await autocompleteDestination(query);
  return NextResponse.json(result);
}
