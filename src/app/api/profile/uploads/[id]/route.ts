import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { requireApiSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  if (auth.session.role === UserRole.ADMIN) {
    return apiError(403, "ADMIN_NO_STUDENT_PROFILE", "Not applicable for admin.");
  }

  const { id } = await context.params;
  const profile = await prisma.studentProfile.findUnique({
    where: { userId: auth.session.userId },
    select: { id: true },
  });

  if (!profile) {
    return apiError(404, "PROFILE_NOT_FOUND", "Student profile not found.");
  }

  const deleted = await prisma.uploadArtifact.deleteMany({
    where: {
      id,
      profileId: profile.id,
    },
  });

  if (deleted.count === 0) {
    return apiError(404, "ARTIFACT_NOT_FOUND", "Uploaded artifact not found.");
  }

  return NextResponse.json({ ok: true, id });
}
