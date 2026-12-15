import React from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { VoyagerRouteLoader } from "@/components/ui/VoyagerLoaders";

export default function ExploreLoading() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10">
        <VoyagerRouteLoader
          variant="dashboard"
          label="Curating Indian Destinations..."
          sublabel="Loading ideal seasons, daily ₹ budgets & regional travel hubs"
        />
      </main>
      <Footer />
    </div>
  );
}
