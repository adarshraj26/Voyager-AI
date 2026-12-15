import React from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { VoyagerRouteLoader } from "@/components/ui/VoyagerLoaders";

export default function ResetPasswordLoading() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <VoyagerRouteLoader variant="auth" label="Verifying Reset Token..." />
      </main>
      <Footer />
    </div>
  );
}
