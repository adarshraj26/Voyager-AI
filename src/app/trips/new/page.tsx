import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/auth";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { TripWizardClient } from "@/components/trip/TripWizardClient";
import { VoyagerRouteLoader } from "@/components/ui/VoyagerLoaders";

export const metadata = {
  title: "Plan New Trip",
};

async function AuthenticatedWizard() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login?callbackUrl=/trips/new");
  }
  return <TripWizardClient />;
}

export default function NewTripPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10">
        <Suspense fallback={<VoyagerRouteLoader variant="wizard" />}>
          <AuthenticatedWizard />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
