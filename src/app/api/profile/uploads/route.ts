import { NextResponse } from "next/server";
import { ArtifactKind, UserRole } from "@prisma/client";
import { ensureStudentProfile, requireApiSession } from "@/lib/auth";
import { MAX_PDF_BYTES, parsePdfBuffer } from "@/lib/pdf";
import { prisma } from "@/lib/prisma";
import { sanitizeUrl } from "@/lib/privacy";
import { apiError, uploadArtifactJsonSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const maxDuration = 30;
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  if (auth.session.role === UserRole.ADMIN) {
    return apiError(
      403,
      "ADMIN_NO_STUDENT_PROFILE",
      "Admin accounts do not have a student profile."
    );
  }

  try {
    const ensured = await ensureStudentProfile(auth.session.userId);
    if (!ensured) {
      return apiError(404, "PROFILE_NOT_FOUND", "Student profile not found.");
    }

    const contentType = request.headers.get("content-type") ?? "";

    // Branch A: Multipart PDF Upload
    if (contentType.includes("multipart/form-data")) {
      // Pre-check Content-Length before buffering multipart payload into memory
      const rawContentLength = request.headers.get("content-length");
      if (rawContentLength) {
        const contentLength = Number(rawContentLength);
        if (!Number.isNaN(contentLength) && contentLength > MAX_PDF_BYTES + 65_536) {
          return apiError(
            413,
            "FILE_TOO_LARGE",
            "PDF file must be 5 MB or smaller.",
            { field: "file", maxBytes: MAX_PDF_BYTES }
          );
        }
      }

      const formData = await request.formData();
      const file = formData.get("file");

      if (!(file instanceof File)) {
        return apiError(400, "VALIDATION_ERROR", "Please select a PDF file to upload.");
      }

      if (file.size > MAX_PDF_BYTES) {
        return apiError(
          413,
          "FILE_TOO_LARGE",
          "PDF file must be 5 MB or smaller.",
          { field: "file", maxBytes: MAX_PDF_BYTES }
        );
      }

      const isPdfMime = file.type === "application/pdf";
      const isPdfExt = file.name.toLowerCase().endsWith(".pdf");
      if (!isPdfMime && !isPdfExt) {
        return apiError(
          400,
          "INVALID_FILE_TYPE",
          "Only PDF files (.pdf) are supported."
        );
      }

      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);

      let parsedPdf;
      try {
        parsedPdf = await parsePdfBuffer(bytes);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        if (msg === "PDF_TOO_LARGE") {
          return apiError(
            413,
            "FILE_TOO_LARGE",
            "PDF file must be 5 MB or smaller.",
            { field: "file", maxBytes: MAX_PDF_BYTES }
          );
        }
        return apiError(
          400,
          "INVALID_FILE_TYPE",
          "Uploaded file is not a valid PDF document."
        );
      }

      // Resume replacement policy: keep at most 1 active RESUME_PDF per profile
      const created = await prisma.$transaction(
        async (tx) => {
          await tx.uploadArtifact.deleteMany({
            where: {
              profileId: ensured.id,
              kind: ArtifactKind.RESUME_PDF,
            },
          });

          return tx.uploadArtifact.create({
            data: {
              profileId: ensured.id,
              kind: ArtifactKind.RESUME_PDF,
              fileName: file.name.slice(0, 255),
              mimeType: "application/pdf",
              fileSizeBytes: file.size,
              rawText: parsedPdf.rawText,
            },
          });
        },
        { maxWait: 10_000, timeout: 15_000 }
      );

      return NextResponse.json(
        {
          artifact: {
            id: created.id,
            kind: created.kind,
            fileName: created.fileName,
            fileSizeBytes: created.fileSizeBytes,
            sourceUrl: created.sourceUrl,
            extractedCharCount: created.rawText.length,
            previewText: created.rawText.slice(0, 140),
            createdAt: created.createdAt.toISOString(),
          },
          warning: parsedPdf.warning,
        },
        { status: 201 }
      );
    }

    // Branch B: JSON Project Link or Text
    const body = await request.json().catch(() => null);
    const parsed = uploadArtifactJsonSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid project artifact payload."
      );
    }

    const { kind, sourceUrl, rawText } = parsed.data;
    const cleanSourceUrl = sourceUrl ? sanitizeUrl(sourceUrl) : null;

    if (kind === "PROJECT_LINK" && !cleanSourceUrl) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        "Please provide a valid http:// or https:// URL."
      );
    }

    const existingProjectCount = await prisma.uploadArtifact.count({
      where: {
        profileId: ensured.id,
        kind: { in: [ArtifactKind.PROJECT_LINK, ArtifactKind.PROJECT_TEXT] },
      },
    });

    if (existingProjectCount >= 10) {
      return apiError(
        400,
        "ARTIFACT_LIMIT_REACHED",
        "You can attach up to 10 project links or summaries."
      );
    }

    const created = await prisma.uploadArtifact.create({
      data: {
        profileId: ensured.id,
        kind:
          kind === "PROJECT_LINK"
            ? ArtifactKind.PROJECT_LINK
            : ArtifactKind.PROJECT_TEXT,
        sourceUrl: cleanSourceUrl,
        rawText: rawText.replace(/\u0000/g, "").trim(),
      },
    });

    return NextResponse.json(
      {
        artifact: {
          id: created.id,
          kind: created.kind,
          fileName: created.fileName,
          fileSizeBytes: created.fileSizeBytes,
          sourceUrl: created.sourceUrl,
          extractedCharCount: created.rawText.length,
          previewText: created.rawText.slice(0, 140),
          createdAt: created.createdAt.toISOString(),
        },
        warning: null,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/profile/uploads failed:", error);
    return apiError(500, "INTERNAL_ERROR", "Unable to save uploaded artifact.");
  }
}
