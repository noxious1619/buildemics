import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { runGroundedProfileExtraction } from "@/lib/ai";
import { ensureStudentProfile, requireApiSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { apiError, extractRequestSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const maxDuration = 30;
export const dynamic = "force-dynamic";

const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS_PER_WINDOW = 5;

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

    // Serverless-safe DB-backed sliding-window rate limit (5 calls per 10 mins)
    const windowStart = new Date(Date.now() - RATE_WINDOW_MS);
    const recentCount = await prisma.aiExtractionLog.count({
      where: {
        profileId: ensured.id,
        createdAt: { gte: windowStart },
      },
    });

    if (recentCount >= MAX_REQUESTS_PER_WINDOW) {
      return apiError(
        429,
        "RATE_LIMITED",
        "Extraction limit reached (5 per 10 minutes). Please edit fields manually or retry shortly."
      );
    }

    const body = await request.json().catch(() => ({}));
    const parsed = extractRequestSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(400, "VALIDATION_ERROR", "Invalid extraction request.");
    }

    const artifactIds = parsed.data.artifactIds;
    const artifacts = await prisma.uploadArtifact.findMany({
      where: {
        profileId: ensured.id,
        ...(artifactIds && artifactIds.length > 0
          ? { id: { in: artifactIds } }
          : {}),
      },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        kind: true,
        fileName: true,
        sourceUrl: true,
        rawText: true,
      },
    });

    if (artifacts.length === 0) {
      return apiError(
        400,
        "NO_ARTIFACTS_FOUND",
        "Upload a PDF resume or add a project link/summary before running AI extraction."
      );
    }

    const result = await runGroundedProfileExtraction(ensured.id, artifacts);

    return NextResponse.json({
      status: result.status,
      provider: result.provider,
      model: result.model,
      warnings: result.warnings,
      draft: result.draft,
    });
  } catch (error) {
    console.error("POST /api/profile/extract failed:", error);
    return apiError(
      500,
      "INTERNAL_ERROR",
      "Unable to extract profile details right now."
    );
  }
}
