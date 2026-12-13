import React from "react";
import Link from "next/link";
import { Compass, Globe, Mail, MapPin } from "lucide-react";

export function Footer() {
  return (
    <footer className="no-print border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)] text-[var(--m3-on-surface)] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-2xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center">
              <Compass className="w-5 h-5" />
            </span>
            <span className="font-bold text-lg">Voyager AI</span>
          </div>
          <p className="text-sm text-[var(--m3-on-surface-variant)] max-w-md leading-relaxed">
            An intelligent Material 3 travel planning platform combining Gemini AI reasoning,
            Google Places & Routes verification, live Open-Meteo weather forecasts, and smart
            multi-tier budget management.
          </p>
          <div className="flex items-center gap-3 pt-2 text-xs text-[var(--m3-on-surface-variant)]">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--m3-surface-container)]">
              <Globe className="w-3.5 h-3.5 text-[var(--m3-primary)]" /> Multi-City Routing
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--m3-surface-container)]">
              <MapPin className="w-3.5 h-3.5 text-[var(--m3-primary)]" /> Verified Places
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
            Platform
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/trips/new" className="hover:text-[var(--m3-primary)] transition-colors">
                Plan a Trip
              </Link>
            </li>
            <li>
              <Link href="/explore" className="hover:text-[var(--m3-primary)] transition-colors">
                Explore Destinations
              </Link>
            </li>
            <li>
              <Link href="/dashboard" className="hover:text-[var(--m3-primary)] transition-colors">
                My Trips Dashboard
              </Link>
            </li>
            <li>
              <Link href="/#how-it-works" className="hover:text-[var(--m3-primary)] transition-colors">
                How It Works
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
            Account & Connect
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/login" className="hover:text-[var(--m3-primary)] transition-colors">
                Sign In
              </Link>
            </li>
            <li>
              <Link href="/register" className="hover:text-[var(--m3-primary)] transition-colors">
                Create Account
              </Link>
            </li>
            <li>
              <Link href="/profile" className="hover:text-[var(--m3-primary)] transition-colors">
                Traveler Profile
              </Link>
            </li>
            <li className="pt-1 flex items-center gap-2 text-[var(--m3-on-surface-variant)]">
              <Mail className="w-4 h-4" />
              <span>support@voyager-ai.example</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[var(--m3-outline-variant)] py-5 px-4 sm:px-6 text-center text-xs text-[var(--m3-on-surface-variant)]">
        © 2026 Voyager AI Travel Planning Platform. Built with Google Material 3 principles.
      </div>
    </footer>
  );
}
