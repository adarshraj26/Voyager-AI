import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/auth";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { DashboardClient } from "@/components/trip/DashboardClient";
import { VoyagerRouteLoader } from "@/components/ui/VoyagerLoaders";

export const metadata = {
  title: "My Trips Dashboard",
};

async function AuthenticatedDashboard() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login?callbackUrl=/dashboard");
  }
  return <DashboardClient />;
}

export default function DashboardPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10">
        <Suspense fallback={<VoyagerRouteLoader variant="dashboard" />}>
          <AuthenticatedDashboard />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
