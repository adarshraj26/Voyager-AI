"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { ArrowRight, CheckCircle2, Compass, Lock, Mail, MapPin, Sparkles, User } from "lucide-react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import TextField from "@mui/material/TextField";
import { ScribbleText } from "@/components/ui/EditorialScribbles";
import { TrackingPlaneBuddy } from "@/components/landing/PlayfulMotifs";
import {
  MotionFlightArcBanner,
  MotionPageStage,
  MotionSkyBackdrop,
} from "@/components/ui/MotionGraphics";

export function RegisterClient({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to register");
        return;
      }

      const loginRes = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      if (loginRes?.error) {
        router.push("/login");
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError("Network error while creating account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <MotionPageStage>
    <div className="w-full max-w-5xl mx-auto rounded-[32px] overflow-hidden border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)] shadow-2xl grid grid-cols-1 lg:grid-cols-12">
      {/* Left Scenic Portal Visual */}
      <div className="lg:col-span-6 relative min-h-[220px] lg:min-h-[560px] flex flex-col justify-between p-6 sm:p-8 text-white bg-[#1D120E] overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1000&q=80"
          alt="Jaipur palace heritage architecture"
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#091F1C]/95 via-[#091F1C]/50 to-[#091F1C]/30" />
        <MotionSkyBackdrop density="subtle" className="z-10" />
        <MotionFlightArcBanner
          className="absolute inset-x-4 top-20 w-72 opacity-65 z-10"
          strokeColor="#FFDCBA"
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
            <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-white/15 backdrop-blur-md text-[#FFDCBA]">
              Free Account
            </span>
          </div>
        </div>

        <div className="relative z-10 space-y-4 mt-8 lg:mt-0">
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#8BF5E4] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Start Planning Smarter
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold leading-tight">
              Three budget tiers,{" "}
              <ScribbleText variant="wavy" font="cursive" color="text-[#FFDCBA]" strokeColor="#6ED8C8">
                verified routes
              </ScribbleText>{" "}
              &amp; <span className="font-editorial-serif italic font-semibold">one-tap</span> group trip rooms.
            </h2>
          </div>

          <div className="hidden sm:block p-4 rounded-2xl bg-black/45 backdrop-blur-md border border-white/15 space-y-2 text-xs">
            <div className="flex items-center justify-between text-[#FFDCBA] font-bold">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> Jaipur · Udaipur · Goa
              </span>
              <span>₹ Budget Ready</span>
            </div>
            <div className="flex flex-wrap gap-2 text-white/90">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#6ED8C8]" /> Pin External Hotels
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#6ED8C8]" /> 9:16 Wrapped Posters
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Form Column */}
      <div className="lg:col-span-6 p-6 sm:p-9 flex flex-col justify-center space-y-5">
        <div className="inline-flex p-1 rounded-full bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] self-start">
          <Link
            href="/login"
            className="px-4 py-1.5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]"
          >
            Sign In
          </Link>
          <span className="px-4 py-1.5 rounded-full text-xs font-bold bg-[var(--m3-primary)] text-[var(--m3-on-primary)]">
            Create Account
          </span>
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold">Create Your Account</h1>
          <p className="text-sm text-[var(--m3-on-surface-variant)]">
            Save multi-tier itineraries, split expenses, and collaborate in Group Rooms.
          </p>
        </div>

        {error && <Alert severity="error">{error}</Alert>}

        {googleEnabled && (
          <>
            <Button
              fullWidth
              variant="outlined"
              size="large"
              onClick={() => signIn("google", { callbackUrl: "/dashboard" })}
              sx={{ borderRadius: 9999 }}
            >
              Sign up with Google
            </Button>
            <Divider>or register with email</Divider>
          </>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <TextField
            fullWidth
            required
            label="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            slotProps={{
              input: {
                startAdornment: <User className="w-4 h-4 mr-2 text-[var(--m3-on-surface-variant)]" />,
              },
            }}
          />
          <TextField
            fullWidth
            required
            type="email"
            label="Email Address"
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
            label="Password (min 8 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            slotProps={{
              input: {
                startAdornment: <Lock className="w-4 h-4 mr-2 text-[var(--m3-on-surface-variant)]" />,
              },
            }}
          />
          <Button
            type="submit"
            fullWidth
            variant="contained"
            size="large"
            disabled={loading}
            endIcon={<ArrowRight className="w-4 h-4" />}
            sx={{ borderRadius: 9999 }}
          >
            {loading ? "Creating account..." : "Create Account"}
          </Button>
        </form>

        <p className="text-center text-sm text-[var(--m3-on-surface-variant)]">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[var(--m3-primary)] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
    </MotionPageStage>
  );
}
