import { NextResponse } from "next/server";
import { z } from "zod";
import { computeRouteLeg, mapTransportTextToRouteMode } from "@/lib/google-maps/routes.service";

const routeRequestSchema = z.object({
  origin: z.object({ latitude: z.number(), longitude: z.number() }),
  destination: z.object({ latitude: z.number(), longitude: z.number() }),
  transportMode: z.string().default("DRIVE"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = routeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid coordinates" }, { status: 400 });
    }

    const travelMode = mapTransportTextToRouteMode(parsed.data.transportMode);
    const result = await computeRouteLeg({
      origin: parsed.data.origin,
      destination: parsed.data.destination,
      travelMode,
    });

    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Failed to calculate route" }, { status: 500 });
  }
}
