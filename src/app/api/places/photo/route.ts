import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const name = searchParams.get("name");
  const key = process.env.GOOGLE_MAPS_SERVER_API_KEY?.trim();

  if (!name || !key || !name.startsWith("places/")) {
    return new NextResponse(null, { status: 404 });
  }

  try {
    const mediaUrl = `https://places.googleapis.com/v1/${name}/media?maxWidthPx=800&key=${encodeURIComponent(
      key
    )}`;
    const upstream = await fetch(mediaUrl, { signal: AbortSignal.timeout(7000) });
    if (!upstream.ok || !upstream.body) {
      return new NextResponse(null, { status: 404 });
    }

    const contentType = upstream.headers.get("content-type") || "image/jpeg";
    return new NextResponse(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
