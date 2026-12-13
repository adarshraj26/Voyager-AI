"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Compass, Lock, Mail, User } from "lucide-react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Divider from "@mui/material/Divider";
import TextField from "@mui/material/TextField";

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
    <Card className="w-full max-w-md mx-auto">
      <CardContent className="p-7 space-y-5">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center justify-center">
            <span className="w-10 h-10 rounded-2xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center">
              <Compass className="w-5 h-5" />
            </span>
          </Link>
          <h1 className="text-2xl font-bold">Create Your Account</h1>
          <p className="text-sm text-[var(--m3-on-surface-variant)]">
            Save multi-tier itineraries, track expenses, and share trips privately.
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
          <Button type="submit" fullWidth variant="contained" size="large" disabled={loading}>
            {loading ? "Creating account..." : "Create Account"}
          </Button>
        </form>

        <p className="text-center text-sm text-[var(--m3-on-surface-variant)]">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[var(--m3-primary)] hover:underline">
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
