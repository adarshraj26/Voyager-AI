import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth/auth";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import type { DocumentAttachment, DocumentChecklistItem } from "@/types/trip";

const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB

const linkAttachSchema = z.object({
  documentId: z.string().min(1),
  customTitle: z.string().max(140).optional(),
  fileName: z.string().min(1).max(160),
  fileUrl: z.string().url().max(1000),
});

function getCloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

function attachToChecklist(
  checklist: DocumentChecklistItem[],
  documentId: string,
  attachment: DocumentAttachment,
  customTitle?: string
): DocumentChecklistItem[] {
  const exists = checklist.some((item) => item.id === documentId);
  if (exists) {
    return checklist.map((item) =>
      item.id === documentId
        ? {
            ...item,
            isChecked: true,
            attachments: [...(item.attachments ?? []), attachment],
          }
        : item
    );
  }

  return [
    ...checklist,
    {
      id: `doc-vault-${Date.now()}`,
      title: customTitle?.trim() || attachment.fileName,
      category: "Tickets & Vouchers",
      isChecked: true,
      attachments: [attachment],
    },
  ];
}

export async function POST(
  req: Request,
  context: { params: Promise<{ tripId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ error: "Database not configured" }, { status: 503 });
    }

    const { tripId } = await context.params;
    const trip = await prisma.trip.findFirst({
      where: { id: tripId, userId: session.user.id },
      select: { id: true, documentChecklist: true },
    });
    if (!trip) {
      return NextResponse.json({ error: "Trip not found" }, { status: 404 });
    }

    const currentChecklist = Array.isArray(trip.documentChecklist)
      ? (trip.documentChecklist as unknown as DocumentChecklistItem[])
      : [];

    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const cfg = getCloudinaryConfig();
      if (!cfg) {
        return NextResponse.json(
          {
            code: "CLOUDINARY_NOT_CONFIGURED",
            error:
              "Cloudinary credentials (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are not configured in .env. Add them for direct file uploads, or attach a confirmation URL instead.",
          },
          { status: 503 }
        );
      }

      const formData = await req.formData();
      const file = formData.get("file");
      const documentId = String(formData.get("documentId") || "new");
      const customTitle = formData.get("customTitle")
        ? String(formData.get("customTitle"))
        : undefined;

      if (!(file instanceof File)) {
        return NextResponse.json({ error: "No file provided" }, { status: 400 });
      }
      if (file.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          { error: "File exceeds 8 MB limit" },
          { status: 400 }
        );
      }

      const timestamp = Math.floor(Date.now() / 1000);
      const folder = `voyager-ai/trips/${tripId}`;
      const signaturePayload = `folder=${folder}&timestamp=${timestamp}${cfg.apiSecret}`;
      const signature = crypto
        .createHash("sha1")
        .update(signaturePayload)
        .digest("hex");

      const uploadForm = new FormData();
      uploadForm.append("file", file);
      uploadForm.append("api_key", cfg.apiKey);
      uploadForm.append("timestamp", String(timestamp));
      uploadForm.append("folder", folder);
      uploadForm.append("signature", signature);

      const cloudRes = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.cloudName)}/auto/upload`,
        {
          method: "POST",
          body: uploadForm,
        }
      );

      const cloudJson = await cloudRes.json();
      if (!cloudRes.ok || !cloudJson.secure_url) {
        return NextResponse.json(
          {
            error:
              cloudJson?.error?.message || "Cloudinary upload failed. Check your credentials.",
          },
          { status: 502 }
        );
      }

      const attachment: DocumentAttachment = {
        id: `att-${crypto.randomBytes(6).toString("hex")}`,
        fileName: file.name,
        fileUrl: cloudJson.secure_url,
        fileType: file.type || "application/octet-stream",
        uploadedAt: new Date().toISOString(),
      };

      const nextChecklist = attachToChecklist(
        currentChecklist,
        documentId,
        attachment,
        customTitle
      );

      await prisma.trip.update({
        where: { id: tripId },
        data: {
          documentChecklist: nextChecklist as unknown as Prisma.InputJsonValue,
        },
      });

      return NextResponse.json(
        { documentChecklist: nextChecklist, attachment },
        { status: 201 }
      );
    }

    // JSON external URL attachment
    const body = await req.json();
    const parsed = linkAttachSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid attachment link" },
        { status: 400 }
      );
    }

    const attachment: DocumentAttachment = {
      id: `att-${crypto.randomBytes(6).toString("hex")}`,
      fileName: parsed.data.fileName,
      fileUrl: parsed.data.fileUrl,
      fileType: "link",
      uploadedAt: new Date().toISOString(),
    };

    const nextChecklist = attachToChecklist(
      currentChecklist,
      parsed.data.documentId,
      attachment,
      parsed.data.customTitle
    );

    await prisma.trip.update({
      where: { id: tripId },
      data: {
        documentChecklist: nextChecklist as unknown as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json(
      { documentChecklist: nextChecklist, attachment },
      { status: 201 }
    );
  } catch (error) {
    console.error("[vault POST] error:", error);
    return NextResponse.json(
      { error: "Failed to save ticket/voucher" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ tripId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ error: "Database not configured" }, { status: 503 });
    }

    const { tripId } = await context.params;
    const { searchParams } = new URL(req.url);
    const documentId = searchParams.get("documentId");
    const attachmentId = searchParams.get("attachmentId");

    if (!documentId || !attachmentId) {
      return NextResponse.json({ error: "Missing attachment parameters" }, { status: 400 });
    }

    const trip = await prisma.trip.findFirst({
      where: { id: tripId, userId: session.user.id },
      select: { id: true, documentChecklist: true },
    });
    if (!trip) {
      return NextResponse.json({ error: "Trip not found" }, { status: 404 });
    }

    const currentChecklist = Array.isArray(trip.documentChecklist)
      ? (trip.documentChecklist as unknown as DocumentChecklistItem[])
      : [];

    const nextChecklist = currentChecklist.map((item) =>
      item.id === documentId
        ? {
            ...item,
            attachments: (item.attachments ?? []).filter((a) => a.id !== attachmentId),
          }
        : item
    );

    await prisma.trip.update({
      where: { id: tripId },
      data: {
        documentChecklist: nextChecklist as unknown as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json({ documentChecklist: nextChecklist });
  } catch {
    return NextResponse.json({ error: "Failed to remove attachment" }, { status: 500 });
  }
}
