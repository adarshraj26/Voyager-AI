import React from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { VoyagerRouteLoader } from "@/components/ui/VoyagerLoaders";

export default function SharedTripLoading() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        <VoyagerRouteLoader
          variant="workspace"
          label="Unlocking Shared Trip Room..."
          sublabel="Loading collaborative timeline, votes & split ledger"
        />
      </main>
      <Footer />
    </div>
  );
}
