import { NextResponse } from "next/server";
import { getIntegrationStatus } from "@/config/env";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    integrations: getIntegrationStatus(),
  });
}
