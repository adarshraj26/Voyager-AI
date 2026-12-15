import React, { Suspense } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LandingContent } from "@/components/landing/LandingContent";
import { VoyagerRouteLoader } from "@/components/ui/VoyagerLoaders";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
              <VoyagerRouteLoader variant="landing" />
            </div>
          }
        >
          <LandingContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
