import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePublicProfilePaths } from "@/lib/revalidate";
import { adminBadgePatchSchema, apiError } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = adminBadgePatchSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid badge update payload."
      );
    }

    const existing = await prisma.studentProfile.findUnique({
      where: { id },
      select: { id: true, slug: true },
    });

    if (!existing) {
      return apiError(404, "PROFILE_NOT_FOUND", "Student profile not found.");
    }

    const { isBuildemicsResearcher, cohortNote } = parsed.data;
    const updated = await prisma.studentProfile.update({
      where: { id: existing.id },
      data: {
        isBuildemicsResearcher,
        ...(cohortNote !== undefined
          ? { cohortNote: cohortNote?.trim() || null }
          : {}),
      },
      select: {
        id: true,
        slug: true,
        isBuildemicsResearcher: true,
        cohortNote: true,
      },
    });

    revalidatePublicProfilePaths(updated.slug);

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH /api/admin/students/[id]/badge failed:", error);
    return apiError(
      500,
      "INTERNAL_ERROR",
      "Unable to update Buildemics Researcher badge."
    );
  }
}
