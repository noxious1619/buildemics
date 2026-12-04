import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { ensureStudentProfile, requireApiSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePublicProfilePaths } from "@/lib/revalidate";
import { apiError, consentPatchSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  if (auth.session.role === UserRole.ADMIN) {
    return apiError(
      403,
      "ADMIN_NO_STUDENT_PROFILE",
      "Admin accounts do not have public student directory consent."
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = consentPatchSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        "publicConsent must be a boolean."
      );
    }

    await ensureStudentProfile(auth.session.userId);

    const profile = await prisma.studentProfile.findUnique({
      where: { userId: auth.session.userId },
      select: {
        id: true,
        slug: true,
        fullName: true,
        publishedAt: true,
      },
    });

    if (!profile) {
      return apiError(404, "PROFILE_NOT_FOUND", "Student profile not found.");
    }

    const { publicConsent } = parsed.data;
    if (publicConsent && profile.fullName.trim().length < 2) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        "Please fill in your Full Name before making your profile public."
      );
    }

    const updated = await prisma.studentProfile.update({
      where: { id: profile.id },
      data: {
        publicConsent,
        publishedAt: publicConsent
          ? profile.publishedAt ?? new Date()
          : profile.publishedAt,
      },
      select: {
        publicConsent: true,
        publishedAt: true,
        slug: true,
      },
    });

    revalidatePublicProfilePaths(updated.slug);

    return NextResponse.json({
      publicConsent: updated.publicConsent,
      publishedAt: updated.publishedAt ? updated.publishedAt.toISOString() : null,
      slug: updated.slug,
    });
  } catch (error) {
    console.error("PATCH /api/profile/consent failed:", error);
    return apiError(
      500,
      "INTERNAL_ERROR",
      "Unable to update consent setting right now."
    );
  }
}
