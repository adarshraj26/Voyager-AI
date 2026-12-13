import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth/auth.config";

const { auth } = NextAuth({
  ...authConfig,
  secret:
    process.env.AUTH_SECRET ||
    (process.env.NODE_ENV !== "production" ? "voyager-dev-secret-change-me" : undefined),
});

export const proxy = auth;

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/profile/:path*",
    "/trips/new",
    "/trips/:path*",
  ],
};
