import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { isDatabaseConfigured } from "@/lib/database/prisma";
import { createTripInputSchema } from "@/lib/validation/trip.schema";
import { checkRateLimit } from "@/lib/ai/rate-limiter";
import {
  generateCompleteTripItinerary,
  MissingConfigurationError,
} from "@/lib/ai/itinerary-generator";
import { saveGeneratedTrip } from "@/services/trip.service";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized. Please sign in first." }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        code: "DATABASE_NOT_CONFIGURED",
        error: "DATABASE_URL is not configured in .env. Set up PostgreSQL to save generated trips.",
      },
      { status: 503 }
    );
  }

  const rate = checkRateLimit(`gen:${session.user.id}`, 8, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Rate limit reached. Please wait ${rate.retryAfterSeconds}s before generating another itinerary.`,
      },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
  }

  const parsed = createTripInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid trip parameters" },
      { status: 400 }
    );
  }

  const encoder = new TextEncoder();
  const userId = session.user.id;
  const input = parsed.data;

  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (payload: Record<string, unknown>) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
      };

      try {
        const bundle = await generateCompleteTripItinerary(input, (event) => {
          sendEvent({ type: "progress", ...event });
        });

        const tripId = await saveGeneratedTrip(userId, bundle);
        sendEvent({ type: "complete", tripId });
      } catch (err) {
        if (err instanceof MissingConfigurationError) {
          sendEvent({
            type: "error",
            code: err.code,
            error: err.message,
          });
        } else {
          console.error("[api/trips/generate] generation failed:", err);
          sendEvent({
            type: "error",
            code: "GENERATION_FAILED",
            error:
              err instanceof Error
                ? err.message
                : "Unexpected error while generating your AI itinerary.",
          });
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}
