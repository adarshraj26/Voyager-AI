"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Plus,
  Sun,
  User as UserIcon,
  X,
} from "lucide-react";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Avatar from "@mui/material/Avatar";
import MenuMui from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Drawer from "@mui/material/Drawer";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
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
    <AppBar
      position="sticky"
      elevation={0}
      className="no-print"
      sx={{
        backgroundColor: "var(--m3-surface-low)",
        color: "var(--m3-on-surface)",
        borderBottom: "1px solid var(--m3-outline-variant)",
        backdropFilter: "blur(12px)",
      }}
    >
      <Toolbar className="max-w-7xl w-full mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="w-9 h-9 rounded-2xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center shadow-sm transition-transform group-hover:scale-105">
              <Compass className="w-5 h-5" />
            </span>
            <span className="font-bold text-lg tracking-tight text-[var(--m3-on-surface)]">
              Voyager <span className="text-[var(--m3-primary)]">AI</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {navItems.map((item) => (
              <Button
                key={item.href}
                component={Link}
                href={item.href}
                size="small"
                sx={{
                  borderRadius: 9999,
                  px: 2,
                  py: 0.8,
                  color: isActive(item.href)
                    ? "var(--m3-on-primary-container)"
                    : "var(--m3-on-surface-variant)",
                  backgroundColor: isActive(item.href)
                    ? "var(--m3-primary-container)"
                    : "transparent",
                  "&:hover": {
                    backgroundColor: "var(--m3-surface-container-high)",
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
              sx={{
                color: "var(--m3-on-surface-variant)",
                backgroundColor: "var(--m3-surface-container)",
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
                >
                  New Trip
                </Button>
                <IconButton
                  onClick={(e) => setAnchorEl(e.currentTarget)}
                  aria-label="Open account menu"
                  size="small"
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
              width: 280,
              backgroundColor: "var(--m3-surface-low)",
              color: "var(--m3-on-surface)",
            },
          },
        }}
      >
        <div className="p-4 flex items-center justify-between border-b border-[var(--m3-outline-variant)]">
          <span className="font-bold text-base">Voyager AI</span>
          <IconButton onClick={() => setMobileOpen(false)} aria-label="Close mobile menu">
            <X className="w-5 h-5" />
          </IconButton>
        </div>
        <List className="p-2">
          {navItems.map((item) => (
            <ListItemButton
              key={item.href}
              component={Link}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              sx={{ borderRadius: 3 }}
            >
              <ListItemText primary={item.label} />
            </ListItemButton>
          ))}
          <Divider className="my-2" />
          {status === "authenticated" ? (
            <>
              <ListItemButton
                component={Link}
                href="/trips/new"
                onClick={() => setMobileOpen(false)}
                sx={{ borderRadius: 3 }}
              >
                <ListItemText primary="Plan New Trip" />
              </ListItemButton>
              <ListItemButton
                component={Link}
                href="/profile"
                onClick={() => setMobileOpen(false)}
                sx={{ borderRadius: 3 }}
              >
                <ListItemText primary="Profile & Settings" />
              </ListItemButton>
              <ListItemButton
                onClick={() => {
                  setMobileOpen(false);
                  signOut({ callbackUrl: "/" });
                }}
                sx={{ borderRadius: 3, color: "var(--m3-error)" }}
              >
                <ListItemText primary="Sign Out" />
              </ListItemButton>
            </>
          ) : (
            <>
              <ListItemButton
                component={Link}
                href="/login"
                onClick={() => setMobileOpen(false)}
                sx={{ borderRadius: 3 }}
              >
                <ListItemText primary="Sign In" />
              </ListItemButton>
              <ListItemButton
                component={Link}
                href="/register"
                onClick={() => setMobileOpen(false)}
                sx={{ borderRadius: 3 }}
              >
                <ListItemText primary="Get Started" />
              </ListItemButton>
            </>
          )}
        </List>
      </Drawer>
    </AppBar>
  );
}

export function Navbar() {
  return (
    <Suspense
      fallback={
        <div className="no-print h-16 border-b border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)]" />
      }
    >
      <NavbarInner />
    </Suspense>
  );
}
