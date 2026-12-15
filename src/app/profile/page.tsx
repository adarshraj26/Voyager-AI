import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/auth";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ProfileClient } from "@/components/profile/ProfileClient";
import { VoyagerRouteLoader } from "@/components/ui/VoyagerLoaders";

export const metadata = {
  title: "Traveler Profile",
};

async function AuthenticatedProfile() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login?callbackUrl=/profile");
  }
  return <ProfileClient />;
}

export default function ProfilePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10">
        <Suspense fallback={<VoyagerRouteLoader variant="passport" />}>
          <AuthenticatedProfile />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
