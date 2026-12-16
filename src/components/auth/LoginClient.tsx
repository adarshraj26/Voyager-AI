"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { ArrowRight, CheckCircle2, Compass, Lock, Mail, MapPin, Sparkles } from "lucide-react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import TextField from "@mui/material/TextField";
import { VoyagerRouteLoader } from "@/components/ui/VoyagerLoaders";
import { ScribbleText } from "@/components/ui/EditorialScribbles";
import { TrackingPlaneBuddy } from "@/components/landing/PlayfulMotifs";
import {
  MotionFlightArcBanner,
  MotionPageStage,
  MotionSkyBackdrop,
} from "@/components/ui/MotionGraphics";

function LoginForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";
  const authError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    authError ? "Authentication failed. Please check your credentials." : null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      if (res?.error) {
        setError("Invalid email or password. Make sure DATABASE_URL is configured and you have registered.");
      } else {
        router.push(callbackUrl);
        router.refresh();
      }
    } catch {
      setError("Unable to sign in right now.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <MotionPageStage>
    <div className="w-full max-w-5xl mx-auto rounded-[32px] overflow-hidden border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)] shadow-2xl grid grid-cols-1 lg:grid-cols-12">
      {/* Left Scenic Travel Portal Visual */}
      <div className="lg:col-span-6 relative min-h-[220px] lg:min-h-[540px] flex flex-col justify-between p-6 sm:p-8 text-white bg-[#052924] overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1000&q=80"
          alt="Goa palm coast in India"
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#031B17]/95 via-[#031B17]/55 to-[#031B17]/30" />
        <MotionSkyBackdrop density="subtle" className="z-10" />
        <MotionFlightArcBanner
          className="absolute inset-x-4 top-20 w-72 opacity-65 z-10"
          strokeColor="#8BF5E4"
          nodeColor="#FFFFFF"
        />

        <div className="relative z-10 flex items-center justify-between gap-2">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-full bg-[#6ED8C8] text-[#003731] flex items-center justify-center shadow-md">
              <Compass className="w-4.5 h-4.5" />
            </span>
            <span className="font-bold text-lg tracking-tight">Voyager AI</span>
          </Link>
          <div className="flex items-center gap-2">
            <TrackingPlaneBuddy className="hidden sm:inline-flex scale-75" />
            <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-white/15 backdrop-blur-md text-[#8BF5E4]">
              India Travel Hub
            </span>
          </div>
        </div>

        <div className="relative z-10 space-y-4 mt-8 lg:mt-0">
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#8BF5E4] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Your Smart Travel Workspace
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold leading-tight">
              Pick up every{" "}
              <ScribbleText variant="underline" font="cursive" color="text-[#8BF5E4]" strokeColor="#6ED8C8">
                itinerary,
              </ScribbleText>{" "}
              <span className="font-editorial-serif italic font-semibold">route map &amp; group split</span>{" "}
              right where you left off.
            </h2>
          </div>

          <div className="hidden sm:block p-4 rounded-2xl bg-black/45 backdrop-blur-md border border-white/15 space-y-2 text-xs">
            <div className="flex items-center justify-between text-[#8BF5E4] font-bold">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> South Goa → North Goa
              </span>
              <span>4 Days · 3 Tiers</span>
            </div>
            <div className="flex flex-wrap gap-2 text-white/90">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#6ED8C8]" /> Offline Pocket Ready
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#6ED8C8]" /> Splitwise Settlements
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Form Column */}
      <div className="lg:col-span-6 p-6 sm:p-9 flex flex-col justify-center space-y-5">
        {/* Auth Mode Switcher Pill */}
        <div className="inline-flex p-1 rounded-full bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] self-start">
          <span className="px-4 py-1.5 rounded-full text-xs font-bold bg-[var(--m3-primary)] text-[var(--m3-on-primary)]">
            Sign In
          </span>
          <Link
            href="/register"
            className="px-4 py-1.5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]"
          >
            Create Account
          </Link>
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold">Welcome Back</h1>
          <p className="text-sm text-[var(--m3-on-surface-variant)]">
            Sign in to open your saved trips, live expenses, and AI travel assistant.
          </p>
        </div>

        {error && <Alert severity="error">{error}</Alert>}

        {googleEnabled ? (
          <>
            <Button
              fullWidth
              variant="outlined"
              size="large"
              onClick={() => signIn("google", { callbackUrl })}
              sx={{ borderRadius: 9999 }}
            >
              Continue with Google
            </Button>
            <Divider>or sign in with email</Divider>
          </>
        ) : (
          <Alert severity="info" sx={{ borderRadius: 3 }}>
            Google OAuth is ready once <code>AUTH_GOOGLE_ID</code> &{" "}
            <code>AUTH_GOOGLE_SECRET</code> are set in <code>.env</code>.
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <TextField
            fullWidth
            required
            type="email"
            label="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            slotProps={{
              input: {
                startAdornment: <Mail className="w-4 h-4 mr-2 text-[var(--m3-on-surface-variant)]" />,
              },
            }}
          />
          <TextField
            fullWidth
            required
            type="password"
            label="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            slotProps={{
              input: {
                startAdornment: <Lock className="w-4 h-4 mr-2 text-[var(--m3-on-surface-variant)]" />,
              },
            }}
          />
          <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-[var(--m3-primary)] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <Button
            type="submit"
            fullWidth
            variant="contained"
            size="large"
            disabled={loading}
            endIcon={<ArrowRight className="w-4 h-4" />}
            sx={{ borderRadius: 9999 }}
          >
            {loading ? "Signing in..." : "Sign In"}
          </Button>
        </form>

        <p className="text-center text-sm text-[var(--m3-on-surface-variant)]">
          New to Voyager AI?{" "}
          <Link href="/register" className="font-semibold text-[var(--m3-primary)] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
    </MotionPageStage>
  );
}

export function LoginClient({ googleEnabled }: { googleEnabled: boolean }) {
  return (
    <Suspense
      fallback={
        <VoyagerRouteLoader variant="auth" label="Preparing Sign-In Portal..." />
      }
    >
      <LoginForm googleEnabled={googleEnabled} />
    </Suspense>
  );
}
