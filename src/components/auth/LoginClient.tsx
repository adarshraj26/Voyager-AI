"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Compass, Lock, Mail } from "lucide-react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Divider from "@mui/material/Divider";
import TextField from "@mui/material/TextField";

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
    <Card className="w-full max-w-md mx-auto">
      <CardContent className="p-7 space-y-5">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2 justify-center">
            <span className="w-10 h-10 rounded-2xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center">
              <Compass className="w-5 h-5" />
            </span>
          </Link>
          <h1 className="text-2xl font-bold">Welcome Back</h1>
          <p className="text-sm text-[var(--m3-on-surface-variant)]">
            Sign in to access your saved itineraries, budgets, and AI travel assistant.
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
          <Button type="submit" fullWidth variant="contained" size="large" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </Button>
        </form>

        <p className="text-center text-sm text-[var(--m3-on-surface-variant)]">
          New to Voyager AI?{" "}
          <Link href="/register" className="font-semibold text-[var(--m3-primary)] hover:underline">
            Create an account
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export function LoginClient({ googleEnabled }: { googleEnabled: boolean }) {
  return (
    <Suspense fallback={<div className="text-center py-12">Loading sign-in...</div>}>
      <LoginForm googleEnabled={googleEnabled} />
    </Suspense>
  );
}
