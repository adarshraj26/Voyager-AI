"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Compass, Save, ShieldCheck, Sparkles, User as UserIcon } from "lucide-react";
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { useNotification } from "@/components/ui/NotificationProvider";
import { VoyagerRouteLoader } from "@/components/ui/VoyagerLoaders";
import { ScribbleText } from "@/components/ui/EditorialScribbles";
import {
  CURRENCIES,
  FOOD_PREFERENCES,
  INTEREST_OPTIONS,
  TRANSPORT_PREFERENCES,
  TRAVEL_PACES,
  type TravelPace,
} from "@/lib/validation/trip.schema";

interface ProfileData {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  preferredCurrency: string;
  preferredLanguage: string;
  defaultPreferences: {
    interests?: string[];
    pace?: TravelPace;
    transportPreference?: string;
    foodPreference?: string;
  } | null;
}

export function ProfileClient() {
  const { notify } = useNotification();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<ProfileData | null>(null);

  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [language, setLanguage] = useState("en");
  const [interests, setInterests] = useState<string[]>(["Culture", "Food and restaurants"]);
  const [pace, setPace] = useState<TravelPace>("Balanced");
  const [transportPreference, setTransportPreference] = useState("Public transport");
  const [foodPreference, setFoodPreference] = useState("No preference");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/profile");
        const data = await res.json();
        if (!res.ok) {
          if (active) setError(data.error ?? "Unable to load profile");
          return;
        }
        if (active && data.user) {
          const u: ProfileData = data.user;
          setProfile(u);
          setName(u.name ?? "");
          setImage(u.image ?? "");
          setCurrency(u.preferredCurrency ?? "INR");
          setLanguage(u.preferredLanguage ?? "en");
          if (u.defaultPreferences) {
            setInterests(u.defaultPreferences.interests ?? ["Culture"]);
            setPace(u.defaultPreferences.pace ?? "Balanced");
            setTransportPreference(
              u.defaultPreferences.transportPreference ?? "Public transport"
            );
            setFoodPreference(u.defaultPreferences.foodPreference ?? "No preference");
          }
        }
      } catch {
        if (active) setError("Failed to fetch profile.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          image: image.trim() || null,
          preferredCurrency: currency,
          preferredLanguage: language,
          defaultPreferences: {
            interests,
            pace,
            transportPreference,
            foodPreference,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error ?? "Failed to update profile", "error");
        return;
      }
      setProfile(data.user);
      notify("Profile & default travel preferences saved", "success");
    } catch {
      notify("Network error saving profile", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <VoyagerRouteLoader variant="passport" />;
  }

  if (error || !profile) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <Alert severity="warning">{error ?? "Profile unavailable."}</Alert>
        <Button component={Link} href="/dashboard" variant="contained">
          Back to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="max-w-4xl mx-auto space-y-6">
      {/* Digital Traveler Passport Header Card */}
      <div className="relative rounded-[28px] overflow-hidden border border-[var(--m3-outline-variant)] bg-gradient-to-br from-[#003731] via-[#0B2D28] to-[#13293D] text-white p-6 sm:p-7 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <Avatar
              src={image || undefined}
              sx={{
                width: 72,
                height: 72,
                bgcolor: "#6ED8C8",
                color: "#003731",
                fontWeight: 800,
                fontSize: "1.6rem",
                border: "3px solid rgba(110, 216, 200, 0.7)",
              }}
            >
              {(name || profile.email)[0]?.toUpperCase()}
            </Avatar>
            <div className="min-w-0 space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-[#8BF5E4] text-[10px] font-bold uppercase tracking-widest">
                <Compass className="w-3 h-3" /> Digital Traveler Passport
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold truncate leading-snug">
                <span className="font-editorial-serif italic font-semibold">
                  {name || "Voyager"}
                </span>{" "}
                <ScribbleText variant="underline" font="cursive" color="text-[#8BF5E4]" strokeColor="#6ED8C8">
                  Passport
                </ScribbleText>
              </h1>
              <p className="text-xs sm:text-sm text-white/75 truncate">{profile.email}</p>
            </div>
          </div>

          <Button
            component={Link}
            href="/dashboard"
            variant="outlined"
            sx={{
              color: "#fff",
              borderColor: "rgba(255,255,255,0.4)",
              borderRadius: 9999,
            }}
          >
            My Saved Trips
          </Button>
        </div>

        {/* Live Passport Preference Stamps */}
        <div className="mt-5 pt-4 border-t border-white/15 flex flex-wrap gap-2 text-xs">
          <span className="px-3 py-1 rounded-full bg-white/10 font-semibold">
            Currency: {currency}
          </span>
          <span className="px-3 py-1 rounded-full bg-white/10 font-semibold">
            Pace: {pace}
          </span>
          <span className="px-3 py-1 rounded-full bg-white/10 font-semibold">
            Transport: {transportPreference}
          </span>
          <span className="px-3 py-1 rounded-full bg-white/10 font-semibold">
            Diet: {foodPreference}
          </span>
          <span className="px-3 py-1 rounded-full bg-[#6ED8C8]/20 text-[#8BF5E4] font-semibold inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Auto-applied to new trips
          </span>
        </div>
      </div>

      <Card className="border border-[var(--m3-outline-variant)]">
        <CardContent className="p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2 font-bold text-base">
            <UserIcon className="w-4 h-4 text-[var(--m3-primary)]" /> Identity & Locale
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextField
              fullWidth
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <TextField
              fullWidth
              label="Profile Image URL"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://..."
            />
            <TextField
              select
              fullWidth
              label="Preferred Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              {CURRENCIES.map((c) => (
                <MenuItem key={c.code} value={c.code}>
                  {c.code} — {c.name} ({c.symbol})
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              fullWidth
              label="Preferred Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <MenuItem value="en">English</MenuItem>
              <MenuItem value="es">Español</MenuItem>
              <MenuItem value="fr">Français</MenuItem>
              <MenuItem value="de">Deutsch</MenuItem>
              <MenuItem value="ja">日本語</MenuItem>
              <MenuItem value="hi">हिन्दी</MenuItem>
            </TextField>
          </div>
        </CardContent>
      </Card>

      <Card className="border border-[var(--m3-outline-variant)]">
        <CardContent className="p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[var(--m3-primary)]" />
            <div>
              <h2 className="text-base font-bold">Default Travel DNA</h2>
              <p className="text-xs text-[var(--m3-on-surface-variant)]">
                Pre-fills future trips in the Smart Trip Creation wizard.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <TextField
              select
              fullWidth
              label="Travel Pace"
              value={pace}
              onChange={(e) => setPace(e.target.value as TravelPace)}
            >
              {TRAVEL_PACES.map((p) => (
                <MenuItem key={p} value={p}>
                  {p}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              fullWidth
              label="Transport"
              value={transportPreference}
              onChange={(e) => setTransportPreference(e.target.value)}
            >
              {TRANSPORT_PREFERENCES.map((t) => (
                <MenuItem key={t} value={t}>
                  {t}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              fullWidth
              label="Dietary Preference"
              value={foodPreference}
              onChange={(e) => setFoodPreference(e.target.value)}
            >
              {FOOD_PREFERENCES.map((f) => (
                <MenuItem key={f} value={f}>
                  {f}
                </MenuItem>
              ))}
            </TextField>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
              Default Interests
            </span>
            <div className="flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map((interest) => {
                const active = interests.includes(interest);
                return (
                  <Chip
                    key={interest}
                    label={interest}
                    clickable
                    size="small"
                    color={active ? "primary" : "default"}
                    variant={active ? "filled" : "outlined"}
                    onClick={() => toggleInterest(interest)}
                  />
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={saving}
          startIcon={<Save className="w-4 h-4" />}
          sx={{ borderRadius: 9999, px: 4 }}
        >
          {saving ? "Saving..." : "Save Traveler Passport"}
        </Button>
      </div>
    </form>
  );
}
