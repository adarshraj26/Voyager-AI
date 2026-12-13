"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  ArrowRight,
  Compass,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Plus,
  Sparkles,
  Sun,
  User as UserIcon,
  X,
} from "lucide-react";
import Toolbar from "@mui/material/Toolbar";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Avatar from "@mui/material/Avatar";
import MenuMui from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Drawer from "@mui/material/Drawer";
import Divider from "@mui/material/Divider";
import Tooltip from "@mui/material/Tooltip";
import { useM3Theme } from "@/theme/ThemeProvider";

function NavbarInner() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const { mode, toggleMode } = useM3Theme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const navItems = [
    { label: "Explore", href: "/explore" },
    { label: "How It Works", href: "/#how-it-works" },
    { label: "My Trips", href: "/dashboard" },
  ];

  const isActive = (href: string) => {
    if (href.startsWith("/#")) return false;
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Reserve vertical space so fixed floating pill never overlaps initial top content */}
      <div className="no-print h-[76px] sm:h-[86px]" aria-hidden="true" />

      <header className="no-print fixed top-3 sm:top-4 inset-x-0 z-50 px-3 sm:px-6 pointer-events-none">
        <div
          className="pointer-events-auto max-w-6xl mx-auto rounded-full border border-[var(--m3-outline-variant)]/75 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_14px_42px_-12px_rgba(0,60,54,0.34)] transition-all"
          style={{
            backgroundColor: "color-mix(in srgb, var(--m3-surface-low) 74%, transparent)",
          }}
        >
          <Toolbar
            disableGutters
            className="w-full px-3 sm:px-5 min-h-[56px] sm:min-h-[60px] flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-4 lg:gap-6">
              <Link href="/" className="flex items-center gap-2.5 group pl-1">
                <span className="w-9 h-9 rounded-full bg-gradient-to-br from-[var(--m3-primary)] to-[var(--m3-secondary)] text-[var(--m3-on-primary)] flex items-center justify-center shadow-md transition-transform duration-300 group-hover:scale-105 group-hover:rotate-12">
                  <Compass className="w-4.5 h-4.5" />
                </span>
                <span className="font-bold text-base sm:text-lg tracking-tight text-[var(--m3-on-surface)] whitespace-nowrap">
                  Voyager <span className="text-[var(--m3-primary)]">AI</span>
                </span>
              </Link>

              <nav
                className="hidden md:flex items-center gap-1 p-1 rounded-full border border-[var(--m3-outline-variant)]/55"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--m3-surface-container) 62%, transparent)",
                }}
                aria-label="Main navigation"
              >
                {navItems.map((item) => (
                  <Button
                    key={item.href}
                    component={Link}
                    href={item.href}
                    size="small"
                    sx={{
                      borderRadius: 9999,
                      px: 2,
                      py: 0.6,
                      fontWeight: 600,
                      color: isActive(item.href)
                        ? "var(--m3-on-primary-container)"
                        : "var(--m3-on-surface-variant)",
                      backgroundColor: isActive(item.href)
                        ? "var(--m3-primary-container)"
                        : "transparent",
                      "&:hover": {
                        backgroundColor: "var(--m3-surface-high)",
                      },
                    }}
                  >
                    {item.label}
                  </Button>
                ))}
              </nav>
            </div>

            <div className="flex items-center gap-2">
              <Tooltip title={mode === "light" ? "Switch to dark theme" : "Switch to light theme"}>
                <IconButton
                  onClick={toggleMode}
                  aria-label="Toggle color mode"
                  size="small"
                  sx={{
                    width: 36,
                    height: 36,
                    color: "var(--m3-on-surface-variant)",
                    backgroundColor: "var(--m3-surface-container)",
                    border: "1px solid var(--m3-outline-variant)",
                    "&:hover": { backgroundColor: "var(--m3-surface-high)" },
                  }}
                >
                  {mode === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                </IconButton>
              </Tooltip>

              <div className="hidden md:flex items-center gap-2">
                {status === "authenticated" && session?.user ? (
                  <>
                    <Button
                      component={Link}
                      href="/trips/new"
                      variant="contained"
                      color="primary"
                      size="small"
                      startIcon={<Plus className="w-4 h-4" />}
                      sx={{
                        borderRadius: 9999,
                        px: 2.2,
                        py: 0.75,
                        fontWeight: 700,
                        boxShadow: "0 6px 18px -6px rgba(0, 106, 96, 0.45)",
                      }}
                    >
                      New Trip
                    </Button>
                    <IconButton
                      onClick={(e) => setAnchorEl(e.currentTarget)}
                      aria-label="Open account menu"
                      size="small"
                      sx={{ p: 0.3 }}
                    >
                      <Avatar
                        src={session.user.image ?? undefined}
                        alt={session.user.name ?? "User"}
                        sx={{
                          width: 34,
                          height: 34,
                          bgcolor: "var(--m3-primary-container)",
                          color: "var(--m3-on-primary-container)",
                          fontSize: "0.875rem",
                          fontWeight: 700,
                          border: "2px solid var(--m3-primary)",
                        }}
                      >
                        {(session.user.name ?? session.user.email ?? "V")[0]?.toUpperCase()}
                      </Avatar>
                    </IconButton>
                <MenuMui
                  anchorEl={anchorEl}
                  open={Boolean(anchorEl)}
                  onClose={() => setAnchorEl(null)}
                  slotProps={{
                    paper: {
                      sx: {
                        mt: 1,
                        borderRadius: 3,
                        minWidth: 200,
                        backgroundColor: "var(--m3-surface-high)",
                      },
                    },
                  }}
                >
                  <div className="px-4 py-2">
                    <p className="text-sm font-semibold truncate">{session.user.name}</p>
                    <p className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                      {session.user.email}
                    </p>
                  </div>
                  <Divider />
                  <MenuItem
                    component={Link}
                    href="/dashboard"
                    onClick={() => setAnchorEl(null)}
                    className="gap-2"
                  >
                    <LayoutDashboard className="w-4 h-4" /> My Trips
                  </MenuItem>
                  <MenuItem
                    component={Link}
                    href="/profile"
                    onClick={() => setAnchorEl(null)}
                    className="gap-2"
                  >
                    <UserIcon className="w-4 h-4" /> Profile & Preferences
                  </MenuItem>
                  <Divider />
                  <MenuItem
                    onClick={() => {
                      setAnchorEl(null);
                      signOut({ callbackUrl: "/" });
                    }}
                    className="gap-2 text-[var(--m3-error)]"
                  >
                    <LogOut className="w-4 h-4" /> Sign Out
                  </MenuItem>
                </MenuMui>
              </>
            ) : (
              <>
                <Button component={Link} href="/login" variant="text" size="small">
                  Sign In
                </Button>
                <Button component={Link} href="/trips/new" variant="contained" size="small">
                  Get Started
                </Button>
              </>
            )}
          </div>

          <IconButton
            className="md:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open mobile menu"
            sx={{ display: { md: "none" } }}
          >
            <Menu className="w-5 h-5" />
          </IconButton>
        </div>
      </Toolbar>

      <Drawer
        anchor="right"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        slotProps={{
          paper: {
            sx: {
              width: "calc(100vw - 36px)",
              maxWidth: 320,
              m: "10px",
              height: "calc(100% - 20px)",
              borderRadius: "28px",
              backgroundColor: "color-mix(in srgb, var(--m3-surface-low) 86%, transparent)",
              backdropFilter: "blur(24px) saturate(160%)",
              border: "1px solid var(--m3-outline-variant)",
              color: "var(--m3-on-surface)",
              backgroundImage: "none",
              boxShadow: "0 24px 60px -12px rgba(0, 0, 0, 0.45)",
              overflow: "hidden",
            },
          },
        }}
      >
        <div className="h-full flex flex-col justify-between p-4 sm:p-5 overflow-y-auto">
          <div className="space-y-4">
            {/* Drawer Header */}
            <div className="flex items-center justify-between">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5"
              >
                <span className="w-9 h-9 rounded-full bg-gradient-to-br from-[var(--m3-primary)] to-[var(--m3-secondary)] text-[var(--m3-on-primary)] flex items-center justify-center shadow-sm">
                  <Compass className="w-4.5 h-4.5" />
                </span>
                <span className="font-bold text-base tracking-tight">
                  Voyager <span className="text-[var(--m3-primary)]">AI</span>
                </span>
              </Link>
              <IconButton
                size="small"
                onClick={() => setMobileOpen(false)}
                aria-label="Close mobile menu"
                sx={{
                  backgroundColor: "var(--m3-surface-container)",
                  border: "1px solid var(--m3-outline-variant)",
                }}
              >
                <X className="w-4 h-4" />
              </IconButton>
            </div>

            {/* User Profile / Welcome Card */}
            {status === "authenticated" && session?.user ? (
              <div className="p-3.5 rounded-2xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] flex items-center gap-3">
                <Avatar
                  src={session.user.image ?? undefined}
                  alt={session.user.name ?? "User"}
                  sx={{
                    width: 42,
                    height: 42,
                    bgcolor: "var(--m3-primary-container)",
                    color: "var(--m3-on-primary-container)",
                    fontWeight: 700,
                    border: "2px solid var(--m3-primary)",
                  }}
                >
                  {(session.user.name ?? session.user.email ?? "V")[0]?.toUpperCase()}
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold truncate">
                    {session.user.name || "Voyager Explorer"}
                  </p>
                  <p className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                    {session.user.email}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] space-y-2">
                <p className="text-xs font-bold text-[var(--m3-primary)] uppercase tracking-wider">
                  India AI Travel Companion
                </p>
                <p className="text-xs text-[var(--m3-on-surface-variant)]">
                  Sign in to sync itineraries, split group expenses & save offline passes.
                </p>
              </div>
            )}

            {/* Primary CTA */}
            <Button
              component={Link}
              href="/trips/new"
              onClick={() => setMobileOpen(false)}
              fullWidth
              variant="contained"
              startIcon={<Plus className="w-4 h-4" />}
              endIcon={<ArrowRight className="w-4 h-4" />}
              sx={{
                borderRadius: 9999,
                py: 1.15,
                fontWeight: 700,
                boxShadow: "0 10px 24px -8px rgba(0, 106, 96, 0.5)",
              }}
            >
              Plan New Trip
            </Button>

            {/* Navigation Cards */}
            <div className="space-y-1.5 pt-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-1">
                Navigation
              </p>
              {[
                {
                  label: "Explore India",
                  sub: "Curated cities & story blueprints",
                  href: "/explore",
                  icon: MapPin,
                },
                {
                  label: "How It Works",
                  sub: "Verified places, routes & weather",
                  href: "/#how-it-works",
                  icon: Sparkles,
                },
                {
                  label: "My Trips",
                  sub: "Saved itineraries & expenses",
                  href: "/dashboard",
                  icon: LayoutDashboard,
                },
                ...(status === "authenticated"
                  ? [
                      {
                        label: "Profile & Preferences",
                        sub: "Default currency, pace & diet",
                        href: "/profile",
                        icon: UserIcon,
                      },
                    ]
                  : []),
              ].map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                      active
                        ? "bg-[var(--m3-primary-container)]/40 border-[var(--m3-primary)]"
                        : "bg-[var(--m3-surface-container)]/75 border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          active
                            ? "bg-[var(--m3-primary)] text-[var(--m3-on-primary)]"
                            : "bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] text-[var(--m3-primary)]"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold leading-tight truncate">{item.label}</p>
                        <p className="text-[11px] text-[var(--m3-on-surface-variant)] truncate">
                          {item.sub}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)] shrink-0" />
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Bottom Dock: Theme + Auth */}
          <div className="pt-4 mt-4 border-t border-[var(--m3-outline-variant)] space-y-2.5">
            <button
              type="button"
              onClick={toggleMode}
              className="w-full p-3 rounded-2xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] flex items-center justify-between text-xs font-semibold cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                {mode === "light" ? (
                  <Moon className="w-4 h-4 text-[var(--m3-primary)]" />
                ) : (
                  <Sun className="w-4 h-4 text-[var(--m3-primary)]" />
                )}
                <span>{mode === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] text-[10px] font-bold uppercase">
                {mode}
              </span>
            </button>

            {status === "authenticated" ? (
              <Button
                fullWidth
                variant="outlined"
                color="error"
                startIcon={<LogOut className="w-4 h-4" />}
                onClick={() => {
                  setMobileOpen(false);
                  signOut({ callbackUrl: "/" });
                }}
                sx={{ borderRadius: 9999 }}
              >
                Sign Out
              </Button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  component={Link}
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  variant="outlined"
                  sx={{ borderRadius: 9999 }}
                >
                  Sign In
                </Button>
                <Button
                  component={Link}
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  variant="contained"
                  sx={{ borderRadius: 9999 }}
                >
                  Register
                </Button>
              </div>
            )}
          </div>
        </div>
      </Drawer>
        </div>
      </header>
    </>
  );
}

export function Navbar() {
  return (
    <Suspense fallback={<div className="no-print h-[76px] sm:h-[86px]" aria-hidden="true" />}>
      <NavbarInner />
    </Suspense>
  );
}
