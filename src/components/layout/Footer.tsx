import React from "react";
import Link from "next/link";
import { ArrowRight, Compass, ExternalLink, Globe, MapPin, Sparkles } from "lucide-react";
import { ScribbleText } from "@/components/ui/EditorialScribbles";
import { TrackingPlaneBuddy } from "@/components/landing/PlayfulMotifs";
import { MotionFlightArcBanner, MotionSkyBackdrop } from "@/components/ui/MotionGraphics";

export function Footer() {
  return (
    <footer className="no-print border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)] text-[var(--m3-on-surface)] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-8 space-y-10">
        {/* Curved CTA Card */}
        <div
          className="relative rounded-[28px] overflow-hidden border border-[var(--m3-outline-variant)] text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-lg"
          style={{
            background:
              "linear-gradient(115deg, color-mix(in srgb, var(--m3-primary) 72%, #0D1117) 0%, color-mix(in srgb, var(--m3-secondary) 55%, #0D1117) 100%)",
          }}
        >
          <MotionSkyBackdrop density="subtle" />
          <MotionFlightArcBanner
            className="hidden md:block absolute right-52 top-2 w-64 opacity-50"
            strokeColor="var(--m3-primary-container)"
            nodeColor="#FFFFFF"
          />
          <div className="relative z-10 space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/85">
              <Sparkles className="w-3.5 h-3.5" /> Ready for your next escape?
            </span>
            <h2 className="text-xl sm:text-2xl font-bold leading-snug">
              Build a{" "}
              <ScribbleText variant="underline" font="cursive" color="text-white" strokeColor="var(--m3-primary-container)">
                3-tier India
              </ScribbleText>{" "}
              <span className="font-editorial-serif italic font-semibold">itinerary</span>{" "}
              with routes &amp; weather in 30 seconds.
            </h2>
          </div>
          <div className="relative z-10 flex items-center gap-3 shrink-0">
            <TrackingPlaneBuddy className="hidden sm:inline-flex" />
            <Link
              href="/trips/new"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] font-bold text-sm hover:opacity-95 transition-opacity shrink-0 shadow-md"
            >
              <span>Start Planning</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Footer Links Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-full bg-gradient-to-br from-[var(--m3-primary)] to-[var(--m3-secondary)] text-[var(--m3-on-primary)] flex items-center justify-center">
                <Compass className="w-4.5 h-4.5" />
              </span>
              <span className="font-bold text-lg">
                Voyager <span className="text-[var(--m3-primary)]">AI</span>
              </span>
            </div>
            <p className="text-sm text-[var(--m3-on-surface-variant)] max-w-md leading-relaxed">
              An India-first Material 3 travel platform combining Gemini AI planning, Places &
              Routes verification, live Open-Meteo weather, Splitwise group splits, and offline
              pocket packs.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[var(--m3-on-surface-variant)]">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]">
                <Globe className="w-3.5 h-3.5 text-[var(--m3-primary)]" /> Multi-Zone Nights
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]">
                <MapPin className="w-3.5 h-3.5 text-[var(--m3-primary)]" /> Hotel-Anchored AI
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
              Explore & Plan
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/trips/new" className="hover:text-[var(--m3-primary)] transition-colors">
                  Smart Trip Wizard
                </Link>
              </li>
              <li>
                <Link href="/explore" className="hover:text-[var(--m3-primary)] transition-colors">
                  Popular India Destinations
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-[var(--m3-primary)] transition-colors">
                  My Saved Trips
                </Link>
              </li>
              <li>
                <Link
                  href="/#how-it-works"
                  className="hover:text-[var(--m3-primary)] transition-colors"
                >
                  How Voyager AI Works
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-secondary)]">
              Account & Project
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/login" className="hover:text-[var(--m3-primary)] transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-[var(--m3-primary)] transition-colors">
                  Create Free Account
                </Link>
              </li>
              <li>
                <Link href="/profile" className="hover:text-[var(--m3-primary)] transition-colors">
                  Traveler Passport
                </Link>
              </li>
              <li>
                <a
                  href="https://github.com/adarshraj26/Voyager-AI"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-[var(--m3-primary)] transition-colors"
                >
                  <span>GitHub Repository</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-[var(--m3-outline-variant)] py-4 px-4 sm:px-6 text-center text-xs text-[var(--m3-on-surface-variant)]">
        © 2026 Voyager AI Travel Planning Platform · Built with Material 3 & Next.js.
      </div>
    </footer>
  );
}
