import { NextResponse } from "next/server";
import { fetchExchangeRate } from "@/lib/utilities/exchange-rate.service";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from") ?? "INR";
  const to = searchParams.get("to") ?? "INR";
  const result = await fetchExchangeRate(from, to);
  return NextResponse.json(result);
}
