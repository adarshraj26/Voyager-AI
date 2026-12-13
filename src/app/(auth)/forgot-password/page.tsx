"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import TextField from "@mui/material/TextField";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to process request.");
      } else {
        setMessage(data.message);
        if (data.devResetUrl) setDevResetUrl(data.devResetUrl);
      }
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md">
          <CardContent className="p-7 space-y-5">
            <div className="space-y-1">
              <h1 className="text-2xl font-bold">Reset Password</h1>
              <p className="text-sm text-[var(--m3-on-surface-variant)]">
                Enter your email to generate a secure password reset link.
              </p>
            </div>
            {error && <Alert severity="error">{error}</Alert>}
            {message && <Alert severity="success">{message}</Alert>}
            {devResetUrl && (
              <Alert severity="info">
                Development reset link:{" "}
                <Link href={devResetUrl} className="underline font-semibold">
                  Open Reset Page
                </Link>
              </Alert>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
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
              <Button type="submit" fullWidth variant="contained" size="large" disabled={loading}>
                {loading ? "Sending..." : "Send Reset Link"}
              </Button>
            </form>
            <div className="text-center text-sm">
              <Link href="/login" className="text-[var(--m3-primary)] font-semibold hover:underline">
                Back to Sign In
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
