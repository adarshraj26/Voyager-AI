import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import { getAppUrl } from "@/config/env";

const forgotSchema = z.object({
  email: z.string().email(),
});

export async function POST(req: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "DATABASE_URL is not configured." },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase().trim();
    const user = await prisma.user.findUnique({ where: { email } });

    let devResetUrl: string | undefined;
    if (user) {
      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 hour

      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          token,
          expiresAt,
        },
      });

      const resetUrl = `${getAppUrl()}/reset-password?token=${token}`;
      if (process.env.NODE_ENV !== "production") {
        devResetUrl = resetUrl;
      }
      // Production email provider integration hook goes here (e.g., Resend / Postmark / SES)
      console.info(`[auth/forgot-password] Reset link generated for ${email}`);
    }

    return NextResponse.json({
      message:
        "If an account exists with that email, password reset instructions have been generated.",
      ...(devResetUrl ? { devResetUrl } : {}),
    });
  } catch (error) {
    console.error("[auth/forgot-password] error:", error);
    return NextResponse.json(
      { error: "Failed to process password reset request." },
      { status: 500 }
    );
  }
}
