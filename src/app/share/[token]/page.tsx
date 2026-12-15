import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import { isDatabaseConfigured } from "@/lib/database/prisma";
import { getSerializedTripByShareToken } from "@/services/trip.service";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { TripDashboardClient } from "@/components/trip/TripDashboardClient";
import { VoyagerRouteLoader } from "@/components/ui/VoyagerLoaders";

async function SharedTripLoader({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isDatabaseConfigured()) {
    notFound();
  }
  const shared = await getSerializedTripByShareToken(token);
  if (!shared) {
    notFound();
  }
  return (
    <TripDashboardClient
      initialTrip={shared.trip}
      readOnly
      collaborativeToken={shared.permission === "EDIT" ? token : undefined}
    />
  );
}

export default function SharedTripPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        <Suspense
          fallback={
            <VoyagerRouteLoader
              variant="workspace"
              label="Unlocking Shared Trip Room..."
              sublabel="Loading collaborative timeline, votes & split ledger"
            />
          }
        >
          <SharedTripLoader params={params} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
