import React, { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import { auth } from "@/lib/auth/auth";
import { isDatabaseConfigured } from "@/lib/database/prisma";
import { getSerializedTripForUser } from "@/services/trip.service";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { TripDashboardClient } from "@/components/trip/TripDashboardClient";
import { VoyagerRouteLoader } from "@/components/ui/VoyagerLoaders";

async function TripDashboardLoader({ params }: { params: Promise<{ tripId: string }> }) {
  const { tripId } = await params;
  const session = await auth();
  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=/trips/${tripId}`);
  }
  if (!isDatabaseConfigured()) {
    return (
      <div className="space-y-4">
        <Alert severity="warning">
          DATABASE_URL is not configured in .env. Configure PostgreSQL to load trips.
        </Alert>
        <Button component={Link} href="/dashboard" variant="contained">
          Back to Dashboard
        </Button>
      </div>
    );
  }

  const trip = await getSerializedTripForUser(tripId, session.user.id);
  if (!trip) {
    notFound();
  }

  return <TripDashboardClient initialTrip={trip} />;
}

export default function TripDetailPage({
  params,
}: {
  params: Promise<{ tripId: string }>;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        <Suspense fallback={<VoyagerRouteLoader variant="workspace" />}>
          <TripDashboardLoader params={params} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
