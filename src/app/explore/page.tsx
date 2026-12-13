import React from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ExploreClient } from "@/components/landing/ExploreClient";

export const metadata = {
  title: "Explore Destinations",
};

export default function ExplorePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10">
        <ExploreClient />
      </main>
      <Footer />
    </div>
  );
}
